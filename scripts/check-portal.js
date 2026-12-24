// A real check, without paying, that Stripe's member page opens with HyMeta's own settings (cancel at the end of the
// paid time, no money back). It makes a temporary customer, opens the page for it through the same code the app uses,
// asks Stripe which settings that page got, and deletes the customer again. If HyMeta's settings are not in Stripe yet,
// the app's own code makes them, exactly as the first member's visit would. Nothing is ever charged.
//   STRIPE_SECRET_KEY=... node scripts/check-portal.js          with a test key
//   STRIPE_SECRET_KEY=... node scripts/check-portal.js --live   with the live key, only when you mean to
// Behind a proxy, add NODE_USE_ENV_PROXY=1. The key needs Customers: Write and Customer portal: Write. It is never
// printed, and neither is the page's address, which lets anyone who has it in. Exit code 0 only when all is well.
const billing = require("../lib/billing");
const API = "https://api.stripe.com/v1";

async function main(args, say = console.log) {
  const key = process.env.STRIPE_SECRET_KEY || "";
  // Stripe repeats part of a refused key in its message, so anything that looks like a key is taken out too
  const print = (line) => say((key ? String(line).split(key).join("[key]") : String(line)).replace(/\b(sk|rk)_[\w*]+/g, "[key]"));
  if (!key) { print("STRIPE_SECRET_KEY is not set. Nothing was done."); return 1; }
  if (!/^(sk|rk)_test_/.test(key) && !args.includes("--live")) { print("This is not a test key. Add --live if you really mean to use the live Stripe account. Nothing was done."); return 1; }
  const stripe = async (method, path, body) => {
    const r = await fetch(API + path, { method, signal: AbortSignal.timeout(20000), headers: { Authorization: "Bearer " + key, "Content-Type": "application/x-www-form-urlencoded" }, body: body && new URLSearchParams(body).toString() });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error((d.error && d.error.message) || "Stripe answered " + r.status); return d;
  };
  let customer = "", ok = false;
  try {
    customer = (await stripe("POST", "/customers", { name: "HyMeta portal check (temporary)", "metadata[hymeta_check]": "portal" })).id;
    print("Made the temporary customer " + customer);
    // the app's own code opens the page; listening to Stripe's answer tells which settings the page really got
    const real = global.fetch; let used = "";
    global.fetch = async (url, init) => { const r = await real(url, init); if (r.ok && String(url) === API + "/billing_portal/sessions") used = (await r.clone().json()).configuration; return r; };
    try { await billing.portal({ id: 0, stripe_customer: customer }, "https://hymeta.vercel.app"); } finally { global.fetch = real; }
    if (!used) throw new Error("Stripe did not say which settings the page got");
    const c = await stripe("GET", "/billing_portal/configurations/" + encodeURIComponent(used)), f = c.features || {}, cancel = f.subscription_cancel || {};
    print("The page opened with the settings " + c.id + ": app " + ((c.metadata || {}).app || "none") + ", version " + ((c.metadata || {}).version || "none") + ", cancelling " + (cancel.enabled ? cancel.mode : "off") + ", proration " + cancel.proration_behavior +
      ", card changes " + (f.payment_method_update && f.payment_method_update.enabled ? "on" : "off") + ", invoices " + (f.invoice_history && f.invoice_history.enabled ? "on" : "off"));
    ok = billing.portalFits(c) && cancel.mode === "at_period_end";
    if (!ok) print("These are NOT HyMeta's own settings.");
  } catch (e) { print("The check could not be finished: " + (e && e.message)); }
  if (customer) {
    try { if ((await stripe("DELETE", "/customers/" + customer)).deleted !== true) throw new Error("Stripe did not confirm it"); print("Deleted the temporary customer"); }
    catch (e) { ok = false; print("The temporary customer " + customer + " could not be deleted (" + (e && e.message) + "). Please delete it in Stripe."); }
  }
  print(ok ? "OK: members who cancel keep their membership until the end of the time they paid for." : "NOT OK");
  return ok ? 0 : 1;
}
module.exports = { main };
if (require.main === module) main(process.argv.slice(2)).then((code) => { process.exitCode = code; });
