// Membership payments through Stripe. HyMeta never sees card details: members pay on Stripe's own
// checkout page (card, Apple Pay, Google Pay) and manage or cancel on Stripe's own portal page.
// The only setting needed is STRIPE_SECRET_KEY. The two prices, the webhook and the portal
// settings are created in Stripe the first time they are needed.
const { query } = require("./db");
const { problem } = require("./accounts");
const mail = require("./mail");

const API = "https://api.stripe.com/v1";
const PLANS = {
  month: { key: "hymeta_monthly", amount: 399, interval: "month", name: "HyMeta membership, monthly", price: "$3.99", every: "every month" },
  year: { key: "hymeta_yearly", amount: 2499, interval: "year", name: "HyMeta membership, yearly", price: "$24.99", every: "every year" },
};
const CONTACT = "hello@luminaarthouse.com";
// The renewal terms, in the same words the join sheet shows beside the pay button.
const renewLine = (plan) => `Renews automatically at ${PLANS[plan].price} ${PLANS[plan].every} until you cancel. Cancel any time under You, Membership. You keep access until the end of the time you paid for.`;
// A payment for an account that was already gone is given back only when it was made this recently.
const REFUND_WINDOW_MINUTES = 30;
const justStarted = (sub) => !!sub.created && Date.now() / 1000 - sub.created < REFUND_WINDOW_MINUTES * 60;
// Cancelling and refunding on its own happens on the live site only. A preview copy that shares the live
// database and the live Stripe key must never do it: see docs/launch-checklist.md.
function autoRefund() { return process.env.VERCEL_ENV === "production" || process.env.HYMETA_AUTO_REFUND === "1"; }
// A subscription that is still being billed. Membership itself is on only while one is active or trialing.
const LIVE = ["active", "trialing", "past_due"];
const EVENTS = ["checkout.session.completed", "customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted"];

function enabled() { return !!process.env.STRIPE_SECRET_KEY; }

function form(obj, prefix, out = new URLSearchParams()) {
  Object.entries(obj).forEach(([k, v]) => {
    const key = prefix ? `${prefix}[${k}]` : k;
    if (v && typeof v === "object") form(v, key, out); else if (v !== undefined && v !== null) out.append(key, String(v));
  });
  return out;
}
// `once` is a name for the request: Stripe carries out two requests with the same name only once.
async function stripe(method, path, body, once) {
  const r = await fetch(API + path, { method, headers: { Authorization: "Bearer " + process.env.STRIPE_SECRET_KEY, "Content-Type": "application/x-www-form-urlencoded", ...(once ? { "Idempotency-Key": once } : {}) }, body: body ? form(body).toString() : undefined });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error((data.error && data.error.message) || "Stripe answered " + r.status), { code: "stripe", status: r.status, reason: data.error && data.error.code });
  return data;
}
// A mark that belongs to this database alone, written on every membership it starts. It is how HyMeta
// later tells its own memberships from anything else in the same Stripe account: something else sold
// there, or another copy of the site with its own accounts. It names no person.
async function dbMark() {
  await query("insert into settings (key, value) values ('billing-mark', $1) on conflict (key) do nothing", [require("crypto").randomBytes(16).toString("hex")]);
  return (await query("select value from settings where key = 'billing-mark'"))[0].value;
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
// One Stripe customer per account. Two checkouts started at once (two tabs, two devices) may each make one,
// but only the first is saved and both use the saved one, so whichever page is paid belongs to the account.
async function customerFor(user) {
  const saved = async () => ((await query("select stripe_customer from users where id = $1", [user.id]))[0] || {}).stripe_customer;
  const have = await saved();
  if (have) return have;
  const c = await stripe("POST", "/customers", { email: user.email, metadata: { hymeta_user: user.id } });
  await query("update users set stripe_customer = $1 where id = $2 and stripe_customer is null", [c.id, user.id]);
  return (await saved()) || c.id;
}

// Starts a payment. Returns the address of Stripe's checkout page.
async function checkout(user, plan, origin) {
  if (!PLANS[plan]) throw problem("Choose the monthly or the yearly plan.");
  if (user.tier === "member") throw problem("You're already a member.");
  // A membership still running on the account (even one whose last payment failed) is never paid for twice.
  const saved = ((await query("select stripe_customer from users where id = $1", [user.id]))[0] || {}).stripe_customer;
  if (saved && (await everything("/subscriptions?status=all&customer=" + encodeURIComponent(saved))).some((s) => LIVE.includes(s.status))) throw problem("You're already a member.");
  await ensureWebhook(origin);
  const fields = {
    mode: "subscription", customer: await customerFor(user), client_reference_id: user.id,
    line_items: { 0: { price: await priceFor(plan), quantity: 1 } },
    success_url: origin + "/?paid=1", cancel_url: origin + "/", allow_promotion_codes: true,
    subscription_data: { metadata: { hymeta_db: await dbMark() } },
    // the member ticks a box agreeing to the terms, with the renewal terms written beside it
    consent_collection: { terms_of_service: "required" },
    custom_text: { terms_of_service_acceptance: { message: renewLine(plan) + " I agree to the [terms of use](" + origin + "/terms.html)." } },
  };
  let session;
  try { session = await stripe("POST", "/checkout/sessions", fields); } catch (e) {
    // Stripe refuses the box until the terms page address is saved in its public business details.
    // Never quietly pay without the box: stop, say so plainly, and log it so testing catches it.
    if (e.code === "stripe" && /terms of service/i.test(e.message)) {
      console.error("billing setup: Stripe needs the terms of use address in its public business details", e.message);
      throw Object.assign(new Error("Payments are not ready yet: the terms of use still need to be linked in the payment settings. Nothing was charged. Please try again later."), { code: "setup" });
    }
    throw e;
  }
  return session.url;
}
// Everything in one of Stripe's lists, which arrive a page at a time.
async function everything(path) {
  const all = [];
  for (let page = 0, after = ""; page < 20; page++) {
    const got = await stripe("GET", path + "&limit=100" + (after ? "&starting_after=" + encodeURIComponent(after) : ""));
    all.push(...(got.data || []));
    if (!got.has_more || !got.data || !got.data.length) break;
    after = got.data[got.data.length - 1].id;
  }
  return all;
}
// Ends every membership payment on the account straight away, for an account being deleted.
// Throws if Stripe cannot be reached or refuses, so the account is never deleted while billing goes on.
// A checkout page stays payable for a day after it is opened, so every open one is closed first.
// Then every subscription is cancelled, which also catches a page paid in the moment before it closed.
// Before anything is cancelled a note is left for each subscription, so even a message from Stripe that
// arrives at once knows what to do (noAccount below): "retry" for one paid minutes ago that never became a
// membership, whose payment is given back, and "done" for a membership that was had, which is not refunded.
// If Stripe then refuses, the notes are taken back, because the account stays. A note is only acted on once
// the account is really gone (noAccount checks), so a message that arrives before the delete is finished
// changes nothing. Returns the "retry" subscriptions, whose payment refundAfterDelete gives back once the
// account has been deleted.
async function stopBilling(user) {
  const rows = await query("select stripe_customer, sub_id from users where id = $1", [user.id]);
  const row = rows[0] || {};
  if (!row.stripe_customer && !row.sub_id) return [];
  if (!enabled()) throw Object.assign(new Error("Payments are not reachable"), { code: "stopbilling" });
  const notes = [], toRefund = [];
  try {
    const ids = new Set(row.sub_id ? [row.sub_id] : []), unused = new Set();
    if (row.stripe_customer) {
      const customer = encodeURIComponent(row.stripe_customer);
      for (const page of await everything("/checkout/sessions?status=open&customer=" + customer)) {
        try { await stripe("POST", "/checkout/sessions/" + encodeURIComponent(page.id) + "/expire"); }
        catch (e) {
          // Stripe's wording is never read: the page is asked for again, and its status decides
          const now = await stripe("GET", "/checkout/sessions/" + encodeURIComponent(page.id)).catch(() => null);
          if (!now || now.status === "open") throw e;
          // paid or closed in this very moment: if paid, the subscription is cancelled below and marked for a refund
          const sub = now.status === "complete" && now.subscription && (now.subscription.id || now.subscription);
          if (sub) { ids.add(sub); unused.add(sub); }
        }
      }
      (await everything("/subscriptions?status=all&customer=" + customer)).forEach((s) => { if (s.status === "canceled" || s.status === "incomplete_expired") { ids.delete(s.id); unused.delete(s.id); } else { ids.add(s.id); if (s.id !== row.sub_id && justStarted(s)) unused.add(s.id); } });
    }
    for (const id of ids) {
      const value = unused.has(id) ? "retry" : "done";
      if (value === "retry") toRefund.push(id);
      if ((await query("insert into settings (key, value) values ($1, $2) on conflict (key) do nothing returning key", ["noaccount-" + id, value])).length) notes.push(["noaccount-" + id, value]);
    }
    for (const id of ids) {
      try { await stripe("DELETE", "/subscriptions/" + encodeURIComponent(id)); }
      catch (e) { if (!(e.status === 404 || /canceled/i.test(e.message))) throw e; } // already gone is fine
    }
  } catch (e) {
    for (const [key, value] of notes) await query("delete from settings where key = $1 and value = $2", [key, value]).catch(() => {});
    console.error("could not stop billing for a deleted account", e && e.message);
    throw Object.assign(new Error("Stripe did not stop the membership"), { code: "stopbilling" });
  }
  return toRefund;
}
// Called once the account has been deleted: gives back the payments stopBilling marked "retry". Never throws,
// because the account is already gone. Anything left undone keeps its "retry" note, and the next message from
// Stripe about that subscription finishes it.
async function refundAfterDelete(ids) {
  for (const id of ids || []) {
    try { await noAccount(await stripe("GET", "/subscriptions/" + encodeURIComponent(id))); }
    catch (e) { console.error("membership paid with no account: refund after deleting the account not finished yet", id, e && e.message); }
  }
}
// The address of Stripe's page where a member updates their card or cancels.
async function portal(user, origin) {
  if (!user.stripe_customer) throw problem("There is no membership on this account yet.");
  const open = () => stripe("POST", "/billing_portal/sessions", { customer: user.stripe_customer, return_url: origin + "/#you" });
  try { return (await open()).url; } catch (e) {
    if (e.code !== "stripe" || !/configuration/i.test(e.message)) throw e;
    // first use: Stripe has no portal settings saved yet, so save sensible ones
    await stripe("POST", "/billing_portal/configurations", { business_profile: { headline: "Manage your HyMeta membership" },
      features: { subscription_cancel: { enabled: true, mode: "at_period_end" }, payment_method_update: { enabled: true }, invoice_history: { enabled: true } } });
    return (await open()).url;
  }
}

// A membership is on while Stripe says any subscription on the customer is active, not only the one in the
// latest message: with two, ending one leaves the other. `fresh` is a subscription just asked for, used in
// place of its copy in the list. The earliest one that is on is saved as the account's own.
const byAge = (a, b) => (a.created || 0) - (b.created || 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
async function apply(fresh, customer) {
  customer = customer || fresh.customer;
  const subs = (await everything("/subscriptions?status=all&customer=" + encodeURIComponent(customer))).filter((s) => !fresh || s.id !== fresh.id).concat(fresh ? [fresh] : []);
  const on = subs.filter((s) => s.status === "active" || s.status === "trialing").sort(byAge)[0];
  await query("update users set tier = $1, sub_id = $2 where stripe_customer = $3", [on ? "member" : "free", on ? on.id : null, customer]);
}
// Two checkout pages paid for one account (two tabs): both would go on billing. The earliest is kept; every
// newer one HyMeta started (this database's mark) is refunded and cancelled straight away, and logged. The
// refund comes first, so if Stripe stops part way, its repeated message finds both still running and finishes.
// One that is being paid (active or trialing) is kept ahead of one whose payment failed. Otherwise the earliest
// wins, and a tie goes by id: the same rule apply uses, and nothing that changes while two messages race.
// Returns the ids it cancelled.
async function dropDuplicates(customer) {
  const mark = await dbMark();
  const subs = (await everything("/subscriptions?status=all&customer=" + encodeURIComponent(customer))).filter((s) => LIVE.includes(s.status) && s.metadata && s.metadata.hymeta_db === mark);
  if (subs.length < 2) return [];
  const paying = (s) => (s.status === "active" || s.status === "trialing" ? 0 : 1);
  subs.sort((a, b) => paying(a) - paying(b) || byAge(a, b));
  if (!autoRefund()) { console.error("two memberships on one account: left alone, because this copy of the site is not the live one", subs.map((s) => s.id).join(" ")); return []; }
  for (const s of subs.slice(1)) {
    // one that is not being paid (its payment failed) is only cancelled: there is nothing to give back, and
    // asking Stripe to refund a failed payment would be refused again on every repeat of the message
    const refunded = paying(s) === 0 && (await refundLatest(s, true));
    try { await stripe("DELETE", "/subscriptions/" + encodeURIComponent(s.id)); }
    catch (e) { if (!(e.status === 404 || /canceled/i.test(e.message))) throw e; }
    console.error("second membership on one account: cancelled" + (refunded ? " and refunded" : ", nothing had been paid") + ", kept " + subs[0].id, s.id);
  }
  return subs.slice(1).map((s) => s.id);
}
// Stripe tells us something changed. We never trust what the message says: we ask Stripe for the
// event by its id with our own key, so a made-up message cannot grant anyone a membership.
async function handleEvent(body, opts) {
  if (!body || typeof body.id !== "string" || !/^evt_[A-Za-z0-9_]+$/.test(body.id)) throw problem("Not a Stripe event.");
  let ev; try { ev = await stripe("GET", "/events/" + body.id); } catch (e) { throw problem("Unknown event."); }
  const obj = ev.data && ev.data.object;
  if (!obj) return;
  if (ev.type === "checkout.session.completed" && obj.mode === "subscription" && obj.subscription) {
    if (obj.client_reference_id && obj.customer) await query("update users set stripe_customer = $1 where id = $2 and (stripe_customer is null or stripe_customer = $1)", [obj.customer, String(obj.client_reference_id).replace(/\D/g, "") || "0"]);
    const sub = await stripe("GET", "/subscriptions/" + obj.subscription);
    if (await noAccount(sub, obj)) return;
    const dropped = await dropDuplicates(sub.customer);
    const fresh = await stripe("GET", "/subscriptions/" + obj.subscription);
    await apply(fresh);
    if (dropped.includes(sub.id) || fresh.status === "canceled") return; // a duplicate that was just cancelled gets no welcome
    // The welcome email never holds up the membership. If it cannot be sent now, that is logged and noted,
    // and the daily email run tries again (retryWelcomes below).
    try { await welcome(fresh, opts && opts.site); } catch (e) { if (e.code !== "nomail") console.error("welcome email not sent", e && e.message); }
  } else if (/^customer\.subscription\./.test(ev.type) && obj.id) {
    const sub = await stripe("GET", "/subscriptions/" + obj.id);
    if (await noAccount(sub)) return;
    await apply(sub);
  }
}
// A membership HyMeta started whose account no longer exists: the account was deleted in the moment the
// payment went through. Nobody can use it, so it is cancelled, its payment is refunded, and it is logged.
// Returns true when the subscription was such a one. Throws if Stripe refuses, so Stripe sends its message
// again and nothing is left half done. Subscriptions without this database's own mark are never touched.
// `page` is the checkout page, given with Stripe's "checkout completed" message, which comes straight after
// paying: the payment is given back even if deleting the account has already cancelled the subscription.
// Stripe's other messages only count while the subscription is still running. Money goes back only for a
// payment made in the last REFUND_WINDOW_MINUTES, so a member who had their membership and deletes their
// account is not refunded when a message is repeated or late (the terms of use). An older subscription with
// no account, still running, is cancelled without a refund.
const RUNNING = ["active", "trialing", "past_due", "unpaid", "incomplete", "paused"];
async function noAccount(sub, page) {
  if (!sub || !sub.id || !sub.customer) return false;
  const key = "noaccount-" + sub.id, now = () => "working:" + Date.now(), running = RUNNING.includes(sub.status);
  const note = (await query("select value from settings where key = $1", [key]))[0];
  if (!note) {
    if (!page && !running) return false;
    if (!sub.metadata || !sub.metadata.hymeta_db || sub.metadata.hymeta_db !== await dbMark()) return false;
    if ((await query("select 1 from users where stripe_customer = $1", [sub.customer])).length) return false;
    if (await buyerTakes(sub, page)) return false;
    if (!autoRefund()) { console.error("membership paid with no account: left alone, because this copy of the site is not the live one", sub.id); return false; }
    if (!justStarted(sub)) {
      if (!running) return false;
      try { await stripe("DELETE", "/subscriptions/" + encodeURIComponent(sub.id)); }
      catch (e) { if (!(e.status === 404 || /canceled/i.test(e.message))) throw e; }
      console.error("membership with no account: cancelled, not refunded because it was not paid in the last " + REFUND_WINDOW_MINUTES + " minutes", sub.id);
      return true;
    }
    // only one of Stripe's messages deals with it: the others see the note and stand back
    if (!(await query("insert into settings (key, value) values ($1, $2) on conflict (key) do nothing returning key", [key, now()])).length) return true;
  } else {
    // a note is written just before an account is deleted: while the account is still there (the delete is not
    // finished, or it failed), the note means nothing and the subscription is handled like any other
    if ((await query("select 1 from users where stripe_customer = $1 or sub_id = $2", [sub.customer, sub.id])).length) return false;
    if (note.value !== "done" && !autoRefund()) { console.error("membership paid with no account: left alone, because this copy of the site is not the live one", sub.id); return true; }
    // finished, or another message is on it right now. A try that failed, or one that stopped part way
    // more than two minutes ago, is picked up again: the cancel may be done while the refund is not.
    const stale = note.value === "retry" || (/^working:/.test(note.value) && Date.now() - +note.value.slice(8) > 120000);
    if (!stale || !(await query("update settings set value = $2 where key = $1 and value = $3 returning key", [key, now(), note.value])).length) return true;
  }
  try {
    try { await stripe("DELETE", "/subscriptions/" + encodeURIComponent(sub.id)); }
    catch (e) { if (!(e.status === 404 || /canceled/i.test(e.message))) throw e; }
    const refunded = await refundLatest(sub);
    await query("update settings set value = 'done' where key = $1", [key]);
    console.error("membership paid with no account: cancelled" + (refunded ? " and refunded" : ", nothing had been paid"), sub.id);
  } catch (e) {
    await query("update settings set value = 'retry' where key = $1", [key]);
    console.error("membership paid with no account: could not cancel and refund it, Stripe will ask again", sub.id, e && e.message);
    throw e;
  }
  return true;
}
// The account a subscription was bought for is named on its checkout page. When that account exists but holds
// a different Stripe customer (a page opened before the customer was saved), it takes this one as its own and
// the membership goes ahead. Returns false when the account is gone, or is already a member another way.
async function buyerTakes(sub, page) {
  if (!page) page = ((await stripe("GET", "/checkout/sessions?limit=1&subscription=" + encodeURIComponent(sub.id))).data || [])[0];
  const id = page && String(page.client_reference_id || "").replace(/\D/g, "");
  if (!id) return false;
  const user = (await query("select id, tier, sub_id from users where id = $1", [id]))[0];
  if (!user || (user.tier === "member" && user.sub_id && user.sub_id !== sub.id)) return false;
  await query("update users set stripe_customer = $1 where id = $2", [sub.customer, user.id]);
  return true;
}
// Gives back the latest payment on a subscription. Older Stripe versions name the payment on the invoice;
// newer ones keep it in a list beside the invoice. Returns false when nothing had been paid.
async function refundLatest(sub, paidOnly) {
  const id = sub.latest_invoice && (sub.latest_invoice.id || sub.latest_invoice);
  if (!id) return false;
  const inv = await stripe("GET", "/invoices/" + encodeURIComponent(id));
  if (paidOnly && ((inv.status && inv.status !== "paid") || !(inv.amount_paid > 0))) return false; // the latest invoice was never paid
  const ref = (v) => (v && (v.id || v)) || "";
  let pay = ref(inv.payment_intent) ? { payment_intent: ref(inv.payment_intent) } : ref(inv.charge) ? { charge: ref(inv.charge) } : null;
  if (!pay) {
    let list = { data: [] };
    try { list = await stripe("GET", "/invoice_payments?limit=10&invoice=" + encodeURIComponent(id)); } catch (e) { if (e.status !== 404) throw e; }
    const paid = (list.data || []).filter((x) => x.status === "paid").map((x) => x.payment || {}).find((x) => ref(x.payment_intent) || ref(x.charge));
    if (paid) pay = ref(paid.payment_intent) ? { payment_intent: ref(paid.payment_intent) } : { charge: ref(paid.charge) };
  }
  if (!pay) { if (inv.amount_paid > 0) throw new Error("the payment to refund could not be found"); return false; }
  try { await stripe("POST", "/refunds", pay, "hymeta-noaccount-" + sub.id); }
  catch (e) { if (e.reason !== "charge_already_refunded") throw e; }
  return true;
}
// The welcome email after paying: what was bought, that it renews, and how to cancel. It is about the
// membership only, never marketing. Sent once per subscription, even when Stripe repeats its message.
function planOf(sub) {
  const price = sub && sub.items && sub.items.data && sub.items.data[0] && sub.items.data[0].price;
  if (!price) return null;
  return Object.keys(PLANS).find((k) => price.lookup_key === PLANS[k].key || (price.recurring && price.recurring.interval === PLANS[k].interval)) || null;
}
function welcomeEmail(plan, site) {
  const p = PLANS[plan], where = site ? site + "/#you" : "";
  const lines = [
    "Thank you for joining. Every playpack is now open to you.",
    p ? `Your plan: ${p.name}, ${p.price} ${p.every}.` : "Your plan: HyMeta membership.",
    "Your membership renews automatically until you cancel.",
    "To cancel, open HyMeta and go to You, Membership" + (where ? ": " + where : ".") ,
    "If you cancel, you keep access until the end of the time you paid for.",
    "Questions? Write to " + CONTACT + ".",
  ];
  return { subject: "Welcome to HyMeta membership", ...mail.layout({ heading: "Welcome to HyMeta membership", lines, button: where ? ["Manage your membership", where] : null,
    footer: ["You are getting this email because you became a HyMeta member. It is about your membership only.", "HyMeta, Lumina Art House, LLC"] }) };
}
async function welcome(sub, site) {
  if (!mail.enabled()) return;
  const user = (await query("select id, email from users where stripe_customer = $1", [sub.customer]))[0];
  if (!user) return;
  const fresh = await query("insert into settings (key, value) values ($1, $2) on conflict (key) do nothing returning key", ["welcomed-" + sub.id, "1"]);
  if (!fresh.length) return; // already welcomed for this subscription
  try { await mail.send({ to: user.email, ...welcomeEmail(planOf(sub), site) }); }
  catch (e) {
    // not sent: take the "welcomed" mark back, and leave a note (the subscription's id and the day, nothing
    // about the person) so the daily email run tries again
    await query("delete from settings where key = $1", ["welcomed-" + sub.id]);
    await query("insert into settings (key, value) values ($1, $2) on conflict (key) do nothing", [WAITING + sub.id, new Date().toISOString().slice(0, 10)]);
    throw e;
  }
  await query("delete from settings where key = $1", [WAITING + sub.id]);
}
// Run once a day with the weekly email (api/mail.js): sends welcome emails that could not be sent when the
// member paid. A few at a time. A note is dropped after a week, or when the membership or account has gone.
const WAITING = "welcome-waiting-";
async function retryWelcomes(site) {
  if (!enabled() || !mail.enabled()) return 0;
  const notes = await query("select key, value from settings where key like $1 order by value, key limit 10", [WAITING + "%"]);
  let sent = 0;
  for (const note of notes) {
    const id = note.key.slice(WAITING.length), drop = () => query("delete from settings where key = $1", [note.key]);
    if (Date.now() - Date.parse(note.value) > 7 * 864e5) { await drop(); continue; }
    try {
      const sub = await stripe("GET", "/subscriptions/" + encodeURIComponent(id));
      // a member who has already cancelled (it ends with the time paid for), or is no longer a member, gets no welcome
      const here = (sub.status === "active" || sub.status === "trialing") && !sub.cancel_at_period_end && (await query("select 1 from users where stripe_customer = $1 and tier = 'member'", [sub.customer])).length;
      if (!here) { await drop(); continue; }
      await welcome(sub, site); sent++;
    } catch (e) {
      if (e.status === 404) { await drop(); continue; }
      console.error("welcome email still not sent", e && e.message);
      if (e.code === "cap" || e.code === "mail" || e.code === "nomail") break; // the email service is the trouble: try tomorrow
    }
  }
  return sent;
}
// Asked for by the member's own browser when they come back from paying, in case Stripe's message is slow.
async function sync(user) {
  if (!user.stripe_customer) return;
  await apply(null, user.stripe_customer);
}
module.exports = { enabled, checkout, portal, handleEvent, sync, stopBilling, refundAfterDelete, retryWelcomes, welcomeEmail, renewLine, PLANS, CONTACT };
