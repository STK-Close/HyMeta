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
const EVENTS = ["checkout.session.completed", "customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted"];

function enabled() { return !!process.env.STRIPE_SECRET_KEY; }

function form(obj, prefix, out = new URLSearchParams()) {
  Object.entries(obj).forEach(([k, v]) => {
    const key = prefix ? `${prefix}[${k}]` : k;
    if (v && typeof v === "object") form(v, key, out); else if (v !== undefined && v !== null) out.append(key, String(v));
  });
  return out;
}
async function stripe(method, path, body) {
  const r = await fetch(API + path, { method, headers: { Authorization: "Bearer " + process.env.STRIPE_SECRET_KEY, "Content-Type": "application/x-www-form-urlencoded" }, body: body ? form(body).toString() : undefined });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error((data.error && data.error.message) || "Stripe answered " + r.status), { code: "stripe", status: r.status });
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
async function customerFor(user) {
  if (user.stripe_customer) return user.stripe_customer;
  const c = await stripe("POST", "/customers", { email: user.email, metadata: { hymeta_user: user.id } });
  await query("update users set stripe_customer = $1 where id = $2", [c.id, user.id]);
  return c.id;
}

// Starts a payment. Returns the address of Stripe's checkout page.
async function checkout(user, plan, origin) {
  if (!PLANS[plan]) throw problem("Choose the monthly or the yearly plan.");
  if (user.tier === "member") throw problem("You are already a member.");
  await ensureWebhook(origin);
  const fields = {
    mode: "subscription", customer: await customerFor(user), client_reference_id: user.id,
    line_items: { 0: { price: await priceFor(plan), quantity: 1 } },
    success_url: origin + "/?paid=1", cancel_url: origin + "/", allow_promotion_codes: true,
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
// Ends every membership payment on the account straight away, for an account being deleted.
// Throws if Stripe cannot be reached or refuses, so the account is never deleted while billing goes on.
async function stopBilling(user) {
  const rows = await query("select stripe_customer, sub_id from users where id = $1", [user.id]);
  const row = rows[0] || {};
  if (!row.stripe_customer && !row.sub_id) return;
  if (!enabled()) throw Object.assign(new Error("Payments are not reachable"), { code: "stopbilling" });
  try {
    const ids = new Set(row.sub_id ? [row.sub_id] : []);
    if (row.stripe_customer) {
      const subs = await stripe("GET", "/subscriptions?status=all&limit=100&customer=" + encodeURIComponent(row.stripe_customer));
      (subs.data || []).forEach((s) => { if (s.status === "canceled" || s.status === "incomplete_expired") ids.delete(s.id); else ids.add(s.id); });
    }
    for (const id of ids) {
      try { await stripe("DELETE", "/subscriptions/" + encodeURIComponent(id)); }
      catch (e) { if (!(e.status === 404 || /canceled/i.test(e.message))) throw e; } // already gone is fine
    }
  } catch (e) {
    console.error("could not stop billing for a deleted account", e && e.message);
    throw Object.assign(new Error("Stripe did not stop the membership"), { code: "stopbilling" });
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

// A membership is on while Stripe says the subscription is active.
async function apply(sub) {
  const on = sub.status === "active" || sub.status === "trialing";
  await query("update users set tier = $1, sub_id = $2 where stripe_customer = $3", [on ? "member" : "free", on ? sub.id : null, sub.customer]);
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
    await apply(sub);
    // the welcome email never holds up the membership: any trouble with it is logged and skipped
    try { await welcome(sub, opts && opts.site); } catch (e) { if (e.code !== "nomail") console.error("welcome email not sent", e && e.message); }
  } else if (/^customer\.subscription\./.test(ev.type) && obj.id) {
    await apply(await stripe("GET", "/subscriptions/" + obj.id));
  }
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
  const fresh = await query("insert into settings (key, value) values ($1, $2) on conflict (key) do nothing returning key", ["welcomed-" + sub.id, String(user.id)]);
  if (!fresh.length) return; // already welcomed for this subscription
  try { await mail.send({ to: user.email, ...welcomeEmail(planOf(sub), site) }); }
  catch (e) { await query("delete from settings where key = $1", ["welcomed-" + sub.id]); throw e; } // let a repeated message try again
}
// Asked for by the member's own browser when they come back from paying, in case Stripe's message is slow.
async function sync(user) {
  if (!user.stripe_customer) return;
  const subs = await stripe("GET", "/subscriptions?status=all&limit=10&customer=" + encodeURIComponent(user.stripe_customer));
  const live = (subs.data || []).find((s) => s.status === "active" || s.status === "trialing");
  if (live) await apply(live); else await query("update users set tier = 'free', sub_id = null where id = $1", [user.id]);
}
module.exports = { enabled, checkout, portal, handleEvent, sync, stopBilling, welcomeEmail, renewLine, PLANS, CONTACT };
