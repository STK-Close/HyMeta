// Membership payments through Stripe. HyMeta never sees card details: members pay on Stripe's own
// checkout page (card, Apple Pay, Google Pay) and manage or cancel on Stripe's own portal page.
// The only setting needed is STRIPE_SECRET_KEY. The two prices, the webhook and the portal
// settings are created in Stripe the first time they are needed.
const crypto = require("crypto");
const { query } = require("./db");
const { problem } = require("./accounts");
const { selling } = require("./plan");

const API = "https://api.stripe.com/v1";
const PLANS = {
  month: { key: "hymeta_monthly", amount: 399, interval: "month", name: "HyMeta membership, monthly" },
  year: { key: "hymeta_yearly", amount: 2499, interval: "year", name: "HyMeta membership, yearly" },
};
const EVENTS = ["checkout.session.completed", "customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted"];

function connected() { return !!process.env.STRIPE_SECRET_KEY; }
// a membership can be bought only while HyMeta sells them (lib/plan.js); everything else keeps working for anyone who has one
function enabled() { return connected() && selling(); }

function form(obj, prefix, out = new URLSearchParams()) {
  Object.entries(obj).forEach(([k, v]) => {
    const key = prefix ? `${prefix}[${k}]` : k;
    if (v && typeof v === "object") form(v, key, out); else if (v !== undefined && v !== null) out.append(key, String(v));
  });
  return out;
}
async function stripe(method, path, body, key) {
  const r = await fetch(API + path, { method, signal: AbortSignal.timeout(20000), headers: { Authorization: "Bearer " + process.env.STRIPE_SECRET_KEY, "Content-Type": "application/x-www-form-urlencoded", ...(key ? { "Idempotency-Key": key } : {}) }, body: body ? form(body).toString() : undefined });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error((data.error && data.error.message) || "Stripe answered " + r.status), { code: "stripe", status: r.status, stripeCode: data.error && data.error.code, param: data.error && data.error.param });
  return data;
}

async function priceFor(plan) {
  const p = PLANS[plan];
  const found = await stripe("GET", "/prices?active=true&lookup_keys[]=" + p.key);
  if (found.data && found.data[0]) return found.data[0].id;
  return (await stripe("POST", "/prices", { currency: "usd", unit_amount: p.amount, lookup_key: p.key, recurring: { interval: p.interval }, product_data: { name: p.name, statement_descriptor: "HYMETA" } })).id;
}
async function ensureWebhook(origin) {
  if (!/^https:\/\//.test(origin)) return; // Stripe only calls secure addresses
  const url = origin + "/api/billing";
  const have = await stripe("GET", "/webhook_endpoints?limit=100");
  if ((have.data || []).some((w) => w.url === url && w.status === "enabled")) return;
  await stripe("POST", "/webhook_endpoints", { url, enabled_events: EVENTS, description: "HyMeta membership updates" });
}

// ---- whose Stripe customer is it? ----
// Each customer HyMeta makes carries three marks: hymeta_user (the account's number), hymeta_account (the account's
// random code) and hymeta_site (which copy of the site made it: "production", "preview" or "development", from the
// host's settings and never from the database, because a copied database would carry the mark along).
// `where` below is the answer of site(req). The host gives VERCEL_ENV only while system environment variables are switched
// on for the project (VERCEL and its other variables go missing together with it). Without it, only a request that
// came through the host to the real site's own address counts as "production": the host sends that address to the
// live site and nowhere else, so a preview or a copy on a computer can never pass for it.
const REAL_SITE = "hymeta.vercel.app";
const throughHost = (req) => !!(req && req.headers && req.headers["x-vercel-id"]); // the host puts this on every request
function site(req) {
  if (process.env.VERCEL_ENV) return String(process.env.VERCEL_ENV);
  return throughHost(req) && String(req.headers.host || "").toLowerCase() === REAL_SITE ? "production" : "";
}
const marks = (c) => (c && c.metadata) || {};
const at = (id) => "/customers/" + encodeURIComponent(id);
// Stripe says there is no such customer. A customer that exists only among Stripe's pretend (test mode) ones, looked up
// with the live key, counts as gone too: it can never be charged. The other way round (a live customer, looked up with a
// test key) does not, and neither does wording we do not know.
const NONE = /^No such customer: ?'?[\w-]+'?\.?(; a similar object exists in test mode, but a live mode key was used to make this request\.?)?$/i;
const missing = (e) => !!e && e.code === "stripe" && e.stripeCode === "resource_missing" && NONE.test(e.message.trim());
// The customer, or null when Stripe no longer has it. Any other trouble is thrown.
async function look(id) {
  try { const c = await stripe("GET", at(id)); return c.deleted ? null : c; } catch (e) { if (missing(e)) return null; throw e; }
}
// A preview or test copy of the site must never remove a real member's customer, even with the live key and a copy
// of the real database. Customers from before the site mark count as the real site's.
function ours(c, where) { const s = marks(c).hymeta_site; return s ? s === where : !c.livemode || where === "production"; }
// This copy's customers under one email address. Stripe's list is up to date at once. Its search can run up to an hour behind.
async function customersOf(email, where) {
  const out = [];
  for (let after = ""; ;) {
    const page = await stripe("GET", "/customers?limit=100&email=" + encodeURIComponent(email) + (after && "&starting_after=" + after));
    const data = page.data || []; out.push(...data);
    if (!page.has_more || !data.length) return out.filter((c) => ours(c, where));
    after = data[data.length - 1].id;
  }
}
// Removes a customer, which also ends its memberships. The reply can get lost after Stripe has done the work, so any
// trouble is followed by a look, then one more try. Answers "gone", "there" or "unsure".
async function remove(id) {
  let state = "unsure";
  for (let i = 0; i < 2; i++) {
    try { await stripe("DELETE", at(id)); return "gone"; }
    catch (e) {
      if (missing(e)) return "gone";
      try { if (!(await look(id))) return "gone"; state = e.code === "stripe" ? "there" : "unsure"; } catch (e2) { state = "unsure"; }
    }
  }
  return state;
}

const isLive = (s) => s.status === "active" || s.status === "trialing";
// The renewal could not be paid: the membership is on hold, and paying switches it back on. (A first payment that
// failed is "incomplete" instead. That one never started, so it does not stop anyone from trying again.)
const onHold = (s) => ["past_due", "unpaid", "paused"].includes(s.status);
// The customer's running membership, or else the one on hold, or else null.
async function current(customer) {
  let subs; try { subs = await stripe("GET", "/subscriptions?status=all&limit=100&customer=" + encodeURIComponent(customer)); } catch (e) { if (missing(e)) return null; throw e; }
  return (subs.data || []).find(isLive) || (subs.data || []).find(onHold) || null;
}
const openPages = async (customer) => (await stripe("GET", "/checkout/sessions?status=open&limit=100&customer=" + encodeURIComponent(customer))).data || [];
// Closes a checkout page, so it can no longer be paid. True when it is closed, false when it was paid in the meantime.
async function closePage(id) {
  try { await stripe("POST", "/checkout/sessions/" + id + "/expire"); return true; }
  catch (e) { const s = await stripe("GET", "/checkout/sessions/" + id); if (s.status === "open") throw e; return s.status === "expired"; }
}

// The account's one Stripe customer. Two checkouts started at the same moment send Stripe the same key, and Stripe
// answers both with the same customer.
async function customerFor(user, where) {
  const mine = (await query("update users set stripe_ref = coalesce(stripe_ref, $2) where id = $1 returning stripe_ref, stripe_try, stripe_customer", [user.id, crypto.randomUUID()]))[0];
  if (!mine) throw problem("Sign in first.");
  if (mine.stripe_customer) return mine.stripe_customer;
  // one may exist already, if an earlier answer from Stripe never reached us
  const c = (await customersOf(user.email, where)).filter((x) => marks(x).hymeta_account === mine.stripe_ref).pop() || (await newCustomer(user, mine, where));
  const kept = (await query("update users set stripe_customer = coalesce(stripe_customer, $1) where id = $2 returning stripe_customer", [c.id, user.id]))[0];
  if (!kept) { await remove(c.id); throw problem("Sign in first."); } // the account was deleted meanwhile
  return kept.stripe_customer;
}
async function newCustomer(user, mine, where) {
  const body = { email: user.email, metadata: { hymeta_user: user.id, hymeta_account: mine.stripe_ref, hymeta_site: where || undefined } };
  for (let i = 0; ; i++) {
    try { return await stripe("POST", "/customers", body, "hymeta-customer-" + mine.stripe_ref + "-" + mine.stripe_try); }
    catch (e) {
      if (e.status === 409 && i < 10) { await new Promise((r) => setTimeout(r, 300)); continue; } // the other checkout's request is still running
      // Stripe repeats a saved failure for a day, so the next checkout needs a new key
      if (e.status && e.status !== 409 && e.status !== 429) await query("update users set stripe_try = stripe_try + 1 where id = $1 and stripe_try = $2", [user.id, mine.stripe_try]);
      throw e;
    }
  }
}
// The account points at a customer Stripe no longer has (deleting the account stopped halfway): clear it, so the
// member can subscribe again. Returns true when it did.
async function heal(user) {
  if (!user.stripe_customer || (await look(user.stripe_customer))) return false;
  await query("update users set stripe_customer = null, sub_id = null, tier = 'free', stripe_try = stripe_try + 1 where id = $1 and stripe_customer = $2", [user.id, user.stripe_customer]);
  return true;
}

// Starts a payment. Returns the address of Stripe's checkout page.
async function checkout(user, plan, origin, req) {
  if (!selling()) throw problem("Memberships are not open.");
  if (!PLANS[plan]) throw problem("Choose the monthly or the yearly plan.");
  // on the host, with its settings missing, a new customer could not be marked, and so not looked after later: do not start
  if (throughHost(req) && !process.env.VERCEL_ENV) { console.error("checkout is off: VERCEL_ENV is missing. Switch on system environment variables in the host's settings."); throw problem(CLOSED); }
  if (!(await heal(user)) && user.tier === "member") throw problem("You are already a member.");
  await ensureWebhook(origin);
  const customer = await customerFor(user, site(req));
  // one membership per customer: close any checkout page still open (in another tab, say), then look for one that is running or on hold
  let paid = false;
  for (const s of await openPages(customer)) if (!(await closePage(s.id))) paid = true;
  const has = await current(customer);
  if (has) { await apply(has, site(req)); throw problem(isLive(has) ? "You are already a member." : HOLD); }
  if (paid) throw problem(WAIT);
  const session = await stripe("POST", "/checkout/sessions", {
    mode: "subscription", customer, client_reference_id: user.id,
    line_items: { 0: { price: await priceFor(plan), quantity: 1 } },
    success_url: origin + "/?paid=1", cancel_url: origin + "/", allow_promotion_codes: true,
  });
  // two checkouts started at the same moment: both keep the same one page, and the other is closed
  const [keep, ...others] = (await openPages(customer)).sort((a, b) => b.created - a.created || (a.id < b.id ? 1 : -1));
  for (const s of others) if (!(await closePage(s.id))) { await closePage(keep.id); throw problem(WAIT); }
  return keep ? keep.url : session.url;
}
// ---- Stripe's page for managing a membership ----
// It always opens with HyMeta's own settings, never with whatever else is saved in the Stripe account: the Terms say a
// member who cancels keeps the membership until the end of the time they paid for, with no money back for unused time.
// The settings carry two marks, app and version. Raise PORTAL_VERSION whenever PORTAL changes: a new set is then made.
// Other saved settings, and the account's default, are only read, never changed.
const PORTAL_VERSION = "1";
const PORTAL = { name: "HyMeta membership", metadata: { app: "hymeta", version: PORTAL_VERSION }, business_profile: { headline: "Manage your HyMeta membership" },
  features: { subscription_cancel: { enabled: true, mode: "at_period_end", proration_behavior: "none" }, payment_method_update: { enabled: true }, invoice_history: { enabled: true } } };
// Safe to use: ours, switched on, this version, for the same mode (test or live) as the key, and not changed since.
function portalFits(c) {
  const f = c.features || {}, cancel = f.subscription_cancel || {}, mode = /_(live|test)_/.exec(process.env.STRIPE_SECRET_KEY || "");
  return c.active === true && marks(c).app === PORTAL.metadata.app && marks(c).version === PORTAL_VERSION && (!mode || c.livemode === (mode[1] === "live")) &&
    cancel.enabled === true && cancel.mode === "at_period_end" && cancel.proration_behavior === "none" && !!f.payment_method_update && f.payment_method_update.enabled === true && !!f.invoice_history && f.invoice_history.enabled === true;
}
let portalKnown = null; // { key, id }: the id (a promise, so presses at the same moment share it), remembered for this Stripe key only
let portalTries = 0;
function portalId(refused) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (refused || !portalKnown || portalKnown.key !== key) {
    const mine = { key, id: findPortal(refused) }; portalKnown = mine;
    mine.id.catch(() => { if (portalKnown === mine) portalKnown = null; });
  }
  return portalKnown.id;
}
async function findPortal(refused) {
  const spent = refused ? [refused] : [], fits = [];
  for (let after = ""; ;) {
    const page = await stripe("GET", "/billing_portal/configurations?limit=100" + (after && "&starting_after=" + after)), data = page.data || [];
    for (const c of data) if (c.id !== refused && portalFits(c)) fits.push(c.id); else if (marks(c).app === PORTAL.metadata.app && c.id !== refused) spent.push(c.id);
    if (!page.has_more || !data.length) break;
    after = data[data.length - 1].id;
  }
  if (fits.length) return fits.pop(); // the list is newest first, so every server picks the same, oldest one
  // Two servers making it at the same moment send the same key, and Stripe makes only one. The key changes once an
  // earlier set is no longer usable, after a failure, and every five minutes, because Stripe repeats its first answer
  // (a failure too) for a day, and a server that has just started cannot know about a failure somewhere else.
  const id = crypto.createHash("sha256").update(JSON.stringify([PORTAL, spent.sort(), portalTries, Math.floor(Date.now() / 300000)])).digest("hex").slice(0, 32);
  for (let i = 0; ; i++) {
    try {
      const c = await stripe("POST", "/billing_portal/configurations", PORTAL, "hymeta-portal-" + id);
      if (!portalFits(c)) throw new Error("Stripe did not keep the portal settings as asked: " + c.id);
      return c.id;
    } catch (e) {
      if (e.status === 409 && i < 10) { await new Promise((r) => setTimeout(r, 300)); continue; } // the other server's request is still running
      if (e.status !== 409 && e.status !== 429) portalTries++;
      throw e;
    }
  }
}
const forgetPortal = () => { portalKnown = null; }; // for the tests: as if the server had just started
// The address of Stripe's page where a member updates their card or cancels. When the settings cannot be made sure, the
// error goes up and the member is told that the payment service did not answer.
async function portal(user, origin) {
  if (!user.stripe_customer) throw problem("There is no membership on this account yet.");
  const open = async (configuration) => (await stripe("POST", "/billing_portal/sessions", { customer: user.stripe_customer, configuration, return_url: origin + "/#you" })).url;
  const known = await portalId();
  try {
    try { return await open(known); } catch (e) {
      // the settings we remembered were removed or switched off since: find or make them again, once
      if (missing(e) || e.code !== "stripe" || e.status >= 500 || !(e.param === "configuration" || /configuration/i.test(e.message))) throw e;
      return await open(await portalAgain(known));
    }
  } catch (e) {
    if (missing(e) && (await heal(user))) throw problem("There is no membership on this account yet.");
    throw e;
  }
}
// Several presses can find out at once that the remembered settings are gone: the first looks again, the others share its answer.
async function portalAgain(refused) {
  const now = portalKnown && portalKnown.key === process.env.STRIPE_SECRET_KEY ? await portalKnown.id.catch(() => refused) : refused;
  return now !== refused ? now : portalId(refused);
}

// A membership is on while Stripe says the subscription is active. When one ends, another may still be running.
// One on hold gives no member access, but its id is kept, so the app can offer the page where the card is changed.
async function apply(sub, where) {
  if (!isLive(sub)) sub = (await current(sub.customer)) || sub;
  const on = isLive(sub);
  const rows = await query("update users set tier = $1, sub_id = $2 where stripe_customer = $3 returning id", [on ? "member" : "free", on || onHold(sub) ? sub.id : null, sub.customer]);
  if (!rows.length && !["canceled", "incomplete_expired"].includes(sub.status)) await orphan(sub, where);
}
// A membership whose customer no account points at: usually the account was deleted while a checkout was still open in
// another tab. The customer is removed, which also ends the membership, so nobody keeps paying for an account they
// deleted. That happens only when this same copy of the site made the customer AND this database has written down that
// the account was deleted. A preview, or a database put back to an earlier day, has no such note, so it can never end a
// real membership. Trouble is thrown, so Stripe gets an error and tells us again later (for up to three days).
async function orphan(sub, where) {
  const c = await look(sub.customer), m = marks(c);
  if (!c || !m.hymeta_user) return;
  if (m.hymeta_site && where && m.hymeta_site !== where) return; // another copy of the site looks after this one
  if (!m.hymeta_account) return console.error("membership with no account, made before customers were marked: left alone", c.id);
  if ((await query("update users set stripe_customer = $1 where stripe_ref = $2 and stripe_customer is null returning id", [c.id, m.hymeta_account])).length) return apply(sub, where);
  if ((await query("select 1 from users where stripe_ref = $1", [m.hymeta_account])).length) return;
  const closed = (await query("select 1 from closed where ref = $1", [m.hymeta_account])).length > 0;
  if (!closed || !m.hymeta_site || !where) throw new Error("membership with no account, and no proof it is safe to end: " + c.id);
  if ((await remove(c.id)) !== "gone") throw new Error("could not end the membership of a deleted account: " + c.id);
}
// Before an account is deleted: remove the member's customer from Stripe, and any other customer of the same account.
// Stripe's documentation says deleting a customer "also immediately cancels any active subscriptions on the customer".
// (HyMeta's key may change customers but only read subscriptions, so this is the way to end a membership.) A customer
// Stripe no longer has counts as done. Anything else stops the deletion, so nobody is left paying for an account that
// is gone, and the message says only what we know to be true. Returns true when any membership has been ended.
const WAIT = "A payment you started is still going through. Please look again in a moment.";
const HOLD = "Your last payment did not go through. You can update your card and pay under You, Membership, Manage membership.";
const CLOSED = "Memberships cannot be started right now. You have not been charged. Please try again later, or email hello@luminaarthouse.com.";
const AGAIN = " Please try again in a moment, or email hello@luminaarthouse.com.";
const KEEP = "Nothing was deleted." + AGAIN;
const UNSURE = "Your account is still here, but any membership on it may have ended." + AGAIN;
const HALF = "We could not finish deleting your account. Any membership on it has ended." + AGAIN;
async function forget(user, req) {
  if (!user || !(user.stripe_customer || user.stripe_ref)) return false;
  const stop = (message) => Object.assign(new Error(message), { code: "kept" });
  const ids = [];
  try {
    if (!connected()) throw new Error("no Stripe key");
    // a fresh start for any later checkout, and a check that the database answers before anything is removed
    await query("update users set stripe_try = stripe_try + 1 where id = $1", [user.id]);
    const c = user.stripe_customer && (await look(user.stripe_customer));
    if (c && !ours(c, site(req))) throw new Error("the customer belongs to another copy of the site");
    if (c) ids.push(c.id);
    for (const x of await customersOf(user.email, site(req))) {
      const m = marks(x), same = (user.stripe_ref && m.hymeta_account === user.stripe_ref) || m.hymeta_user === String(user.id);
      if (same && !ids.includes(x.id)) ids.push(x.id);
    }
  } catch (e) { console.error("account not deleted", e && e.message); throw stop(KEEP); }
  for (let i = 0; i < ids.length; i++) {
    const state = await remove(ids[i]);
    if (state !== "gone") throw stop(i || state === "unsure" ? UNSURE : KEEP);
  }
  return true;
}
// Stripe tells us something changed. We never trust what the message says: we ask Stripe for the
// event by its id with our own key, so a made-up message cannot grant anyone a membership.
async function handleEvent(body, req) {
  if (!body || typeof body.id !== "string" || !/^evt_[A-Za-z0-9_]+$/.test(body.id)) throw problem("Not a Stripe event.");
  let ev; try { ev = await stripe("GET", "/events/" + body.id); } catch (e) { throw problem("Unknown event."); }
  const obj = ev.data && ev.data.object;
  if (!obj) return;
  if (ev.type === "checkout.session.completed" && obj.mode === "subscription" && obj.subscription) {
    await apply(await stripe("GET", "/subscriptions/" + obj.subscription), site(req));
  } else if (/^customer\.subscription\./.test(ev.type) && obj.id) {
    await apply(await stripe("GET", "/subscriptions/" + obj.id), site(req));
  }
}
// Asked for by the member's own browser when they come back from paying, in case Stripe's message is slow.
async function sync(user, req) {
  if (!user.stripe_customer) return;
  const has = await current(user.stripe_customer);
  if (has) await apply(has, site(req)); else await query("update users set tier = 'free', sub_id = null where id = $1", [user.id]);
}
module.exports = { connected, portalFits, enabled, checkout, portal, forgetPortal, handleEvent, sync, forget, HALF, PLANS };
