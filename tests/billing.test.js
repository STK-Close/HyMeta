// Checks membership payments end to end against a pretend Stripe: paying, the members-only wall,
// cancelling, and that a made-up "you paid" message is refused.
// Run: node tests/billing.test.js
const { start } = require("../scripts/dev-server");

// Each block below is one way a deleted account could keep being charged, or a real member could be cancelled by mistake.
// Stripe's page for managing a membership must always use HyMeta's own settings (cancel at the end of the paid time, no
// money back), whatever else is saved in the Stripe account, and must stay shut when that cannot be made sure.
async function portalSettings({ S, bad, member, rowFor }) {
  const st = S.state, billing = require("../lib/billing"), pam = await member("pam@example.test", "Pam Player");
  const press = () => pam("api/billing", { op: "portal" }), mine = () => st.portals.filter((c) => c.metadata.app === "hymeta"), made = () => st.calls.filter((c) => c === "POST /billing_portal/configurations").length;
  const clean = () => { Object.keys(st.keys).filter((k) => /portal/.test(k)).forEach((k) => { delete st.keys[k]; }); st.portals = []; st.portalOpened = []; billing.forgetPortal(); }; // a Stripe account with nothing saved, and a server that has just started
  const good = (c) => !!c && c.active && !c.livemode && c.metadata.app === "hymeta" && c.features.subscription_cancel.enabled && c.features.subscription_cancel.mode === "at_period_end" && c.features.subscription_cancel.proration_behavior === "none" && c.features.payment_method_update.enabled && c.features.invoice_history.enabled;
  const opens = async (what) => { const n = st.portalOpened.length, r = await press(), c = st.portalOpened[n]; if (r.status !== 200 || !good(c)) bad("portal, " + what + ": it did not open with HyMeta's own settings: " + r.status + " " + JSON.stringify(c || r.data)); return c; };
  const others = (more) => st.portalMake(new URLSearchParams({ "features[subscription_cancel][enabled]": "true", "features[subscription_cancel][mode]": "immediately", "features[subscription_cancel][proration_behavior]": "create_prorations" }), more);

  // the account's saved default cancels at once and gives money back: it is not used, and not touched
  clean(); const theirs = others({ is_default: true }), before = JSON.stringify(theirs), first = await opens("a saved default that cancels at once");
  if (JSON.stringify(theirs) !== before || !st.portals.includes(theirs) || (first && first.is_default)) bad("portal: the account's own saved settings were changed");
  // remembered while the server runs; found again, not made again, after a restart
  let n = made(), calls = st.calls.length; await opens("a second press"); if (st.calls.slice(calls).some((c) => /configurations/.test(c))) bad("portal: Stripe is asked for the settings again on every press");
  billing.forgetPortal(); await opens("after a restart"); if (made() !== n || mine().length !== 1) bad("portal: a restart made a second copy of the settings");
  // nothing saved at all
  clean(); await opens("nothing saved");
  // ours is found behind more than a hundred others, and beside one of ours in the other mode
  clean(); const old = await opens("setup"); for (let i = 0; i < 120; i++) others(); billing.forgetPortal(); n = made(); if ((await opens("many others")) !== old || made() !== n) bad("portal: ours was not found among many others");
  // switched off, an older version, or changed by hand: a new one is made, and the old one is left as it is. Also when
  // the server still remembers it
  for (const [what, spoil, restart] of [["switched off", (c) => { c.active = false; }, true], ["switched off while remembered", (c) => { c.active = false; }, false], ["an older version", (c) => { c.metadata.version = "0"; }, true],
    ["changed to cancel at once", (c) => { c.features.subscription_cancel.mode = "immediately"; }, true], ["from the other mode", (c) => { c.livemode = true; }, true], ["removed while remembered", (c) => { st.portals = st.portals.filter((x) => x !== c); }, false], ["removed", (c) => { st.portals = st.portals.filter((x) => x !== c); }, true]]) {
    clean(); const was = await opens("setup"); if (!was) continue; spoil(was); const left = JSON.stringify(was); if (restart) billing.forgetPortal();
    const from = st.calls.length, now = await opens(what); if (restart && what !== "removed" && st.calls.slice(from).filter((c) => /portal\/sessions/.test(c)).length !== 1) bad("portal: settings " + what + " were tried before the good ones"); if (now === was) bad("portal: settings " + what + " were used again"); if (JSON.stringify(was) !== left) bad("portal: settings " + what + " were changed by HyMeta");
    billing.forgetPortal(); if ((await opens(what + ", after a restart")) !== now) bad("portal: after settings " + what + ", every restart makes another copy");
  }
  // two presses at once, on one server and on two servers that share nothing
  clean(); n = made(); await Promise.all([opens("two at once"), opens("two at once")]); if (made() !== n + 1 || mine().length !== 1) bad("portal: two presses at once made " + mine().length + " copies");
  const file = require.resolve("../lib/billing"), another = () => { const kept = require.cache[file]; delete require.cache[file]; const m = require(file); require.cache[file] = kept; return m; }; // a second server
  clean(); const twin = another(), clock = Date.now, now0 = clock(); Date.now = () => now0; // the clock stands still: the request key changes every five minutes
  const user = { id: 0, stripe_customer: (await rowFor("pam@example.test")).stripe_customer };
  const pair = await Promise.all([billing.portal(user, "http://localhost"), twin.portal(user, "http://localhost")].map((x) => x.catch((e) => e.message)));
  Date.now = clock;
  if (mine().length !== 1 || pair.some((x) => !/^https:/.test(x))) bad("portal: two servers at once made " + mine().length + " copies: " + pair.join(" | "));
  // another key (the live one, say) never uses what was remembered for this one
  const key = process.env.STRIPE_SECRET_KEY; process.env.STRIPE_SECRET_KEY = "sk_live_pretend"; st.portalOpened = []; await billing.portal(user, "http://localhost").catch(() => {}); process.env.STRIPE_SECRET_KEY = key;
  if (!st.portalOpened[0] || !st.portalOpened[0].livemode) bad("portal: the settings remembered for one Stripe key were used with another");
  // Stripe has trouble: no page with unknown settings, the usual message, and it works again afterwards
  for (const [what, flag, value] of [["reading the settings", "refusePortal", (m, p) => m === "GET"], ["making the settings", "refusePortalCreate", true]]) {
    clean(); others({ is_default: true }); st[flag] = value; const r = await press(); st[flag] = null;
    if (r.status !== 502 || r.data.message !== "The payment service did not answer. Try again in a moment, or email hello@luminaarthouse.com." || st.portalOpened.length) bad("portal: Stripe failed at " + what + ", and a page with unknown settings opened or the message is wrong: " + JSON.stringify(r));
    await opens("after Stripe failed at " + what);
  }
  // Stripe repeats a saved failure for the same request key for a day: a server that has just started is over it within five minutes
  clean(); const tryIt = (m) => m.portal(user, "http://localhost").then(() => "opened", (e) => e.message);
  Date.now = () => now0; st.refusePortalCreate = true; await tryIt(another()); st.refusePortalCreate = null; Date.now = () => now0 + 300000;
  const later = await tryIt(another()); Date.now = clock; if (later !== "opened") bad("portal: five minutes after a failure, a new server still gets the old failure: " + later);
  // the longer message is only for managing or cancelling
  st.refuseRead = true; const other = await pam("api/billing", { op: "checkout", plan: "month" }); st.refuseRead = false;
  if (other.status !== 502 || other.data.message !== "The payment service did not answer. Try again in a moment.") bad("portal: the message for managing a membership is used elsewhere: " + JSON.stringify(other));

  // scripts/check-portal.js, the check of the real thing, tried here on the pretend Stripe
  const script = require("../scripts/check-portal"), run = async (args = []) => { const out = [], from = st.customers.length, code = await script.main(args, (l) => out.push(l)); return { code, text: out.join("\n"), temp: st.customers.slice(from) }; };
  const tidy = (r) => r.temp.length === 1 && r.temp[0].deleted === true, secret = "sk_test_pretend";
  clean(); others({ is_default: true }); let c = await run();
  if (c.code !== 0 || !/^OK/m.test(c.text) || !/at_period_end/.test(c.text) || !tidy(c)) bad("check-portal: does not pass when all is well, or leaves its customer: " + JSON.stringify(c));
  if (/_pretend|billing\.stripe\.test/.test(c.text)) bad("check-portal: prints the key or the page's address");
  clean(); others({ is_default: true }); st.ignoreChoice = true; c = await run(); st.ignoreChoice = false;
  if (c.code === 0 || !/NOT HyMeta's own/.test(c.text) || !tidy(c)) bad("check-portal: passes a page that has other settings, or leaves its customer: " + JSON.stringify(c));
  clean(); st.refusePortal = () => true; c = await run(); st.refusePortal = null; if (c.code === 0 || !tidy(c)) bad("check-portal: passes while Stripe is failing, or leaves its customer: " + JSON.stringify(c));
  clean(); st.refuseDelete = true; c = await run(); st.refuseDelete = false; if (c.code === 0 || !c.text.includes(c.temp[0].id + " could not be deleted")) bad("check-portal: does not say that its customer was left behind: " + JSON.stringify(c));
  const real = global.fetch; global.fetch = async () => new Response(JSON.stringify({ error: { message: "Invalid API Key provided: " + secret + " or sk_test_*****tend" } }), { status: 401 }); c = await run(); global.fetch = real;
  if (c.code === 0 || !/\[key\]/.test(c.text) || /sk_/.test(c.text)) bad("check-portal: prints the key when Stripe refuses it: " + c.text);
  process.env.STRIPE_SECRET_KEY = "odd-shaped-key-1"; global.fetch = async () => new Response(JSON.stringify({ error: { message: "Invalid API Key provided: odd-shaped-key-1" } }), { status: 401 }); c = await run(["--live"]); global.fetch = real; process.env.STRIPE_SECRET_KEY = secret;
  if (c.code === 0 || !/\[key\]/.test(c.text) || c.text.includes("odd-shaped")) bad("check-portal: prints a key of an unusual shape: " + c.text);
  for (const [name, value] of [["the live key", "sk_live_pretend"], ["a restricted live key", "rk_live_pretend"], ["a key of an unknown kind", "pretend"], ["no key", ""]]) {
    clean(); process.env.STRIPE_SECRET_KEY = value; const asked = st.calls.length, no = await run(), quiet = st.calls.length === asked, yes = value ? await run(["--live"]) : { code: 0, temp: [{ deleted: true }], text: "" }; process.env.STRIPE_SECRET_KEY = secret;
    if (no.code === 0 || !quiet) bad("check-portal: used " + name + " without --live");
    if (value && no.text.includes(value) && value !== "pretend") bad("check-portal: prints " + name);
    if (yes.code !== 0 || !tidy(yes)) bad("check-portal: does not work with " + name + " and --live: " + yes.text);
  }
  // the account can still be deleted while all of this is failing
  clean(); st.refusePortal = () => true; const gone = await pam("api/account", { op: "delete" }); st.refusePortal = null;
  if (gone.status !== 200 || (await rowFor("pam@example.test"))) bad("portal: a member cannot delete the account while Stripe's portal is failing");
}

async function moreDeleting({ S, bad, signUp, member, client, rowFor, tier, db }) {
  const st = S.state, hook = (event) => client()("api/billing", event);
  const customer = (id) => st.customers.find((c) => c.id === id), sessionOf = (r) => st.sessions[String(r.data.url).split("/").pop()];
  const running = (id) => Object.values(st.subs).some((x) => x.customer === id && x.status === "active");
  const remove = async (email) => require("../lib/accounts").deleteAccount(await rowFor(email));
  const buy = (c) => c("api/billing", { op: "checkout", plan: "month" }), del = (c) => c("api/account", { op: "delete" });
  // a checkout that is paid after the account is gone
  const late = async (email, name) => { const s = sessionOf(await buy(await signUp(email, name))); await remove(email); return { s, event: S.pay(s.id) }; };

  // 1. Stripe has trouble while a deleted account's membership is being ended: Stripe must get an error, so it tries again
  for (const [what, flag] of [["reading the customer", "refuseRead"], ["deleting the customer", "refuseDelete"]]) {
    const { s, event } = await late(flag.toLowerCase() + "@example.test", "Late Payer");
    st[flag] = true; const first = await hook(event); st[flag] = false;
    if (first.status < 500) bad("1: Stripe failed at " + what + " but was told all is well (" + first.status + "), so it never tries again");
    if ((await hook(event)).status !== 200 || running(s.customer)) bad("1: Stripe's second try after failing at " + what + " did not end the membership");
    if ((await hook(event)).status !== 200) bad("1: a customer that is already gone did not count as done");
  }

  // 2. two checkouts started at the same moment give one customer
  const ivy = await signUp("ivy@example.test", "Ivy Player"), two = await Promise.all([buy(ivy), buy(ivy)]);
  const made = st.customers.filter((c) => c.email === "ivy@example.test");
  if (two.some((r) => r.status !== 200)) bad("2: one of two checkouts started together failed: " + JSON.stringify(two));
  if (made.length !== 1) bad("2: two checkouts started together made " + made.length + " Stripe customers");
  // ... and deleting covers another customer of the same account, but nobody else's
  const jon = await member("jon@example.test", "Jon Player"), jonRow = await rowFor("jon@example.test"), jonMarks = customer(jonRow.stripe_customer).metadata;
  const plant = (id, email, metadata, livemode = true) => { st.customers.push({ id, email, livemode, metadata }); st.subs["sub_of_" + id] = { id: "sub_of_" + id, customer: id, status: "active" }; };
  plant("cus_jon_old", "jon@example.test", { hymeta_user: String(jonRow.id) }); // made before customers were marked
  plant("cus_jon_two", "jon@example.test", { ...jonMarks });
  for (let i = 0; i < 101; i++) st.customers.push({ id: "cus_shop_" + i, email: "jon@example.test", livemode: true, metadata: {} }); // another business's customers, enough to need a second page
  plant("cus_jon_preview", "jon@example.test", { ...jonMarks, hymeta_site: "preview" });
  plant("cus_other", "someone@example.test", { hymeta_user: String(jonRow.id) });
  if ((await del(jon)).status !== 200 || (await rowFor("jon@example.test"))) bad("2: setup: Jon's account was not deleted");
  if (running("cus_jon_old") || running("cus_jon_two")) bad("2: another customer of the deleted account keeps being charged");
  if (["cus_shop_0", "cus_jon_preview", "cus_other"].some((id) => customer(id).deleted)) bad("2: deleting an account removed a customer that is not its own");
  // a create that failed at Stripe does not block the next checkout for a day
  const kay = await signUp("kay@example.test", "Kay Player"); st.refuseCreate = true; await buy(kay); st.refuseCreate = false;
  if ((await buy(kay)).status !== 200) bad("2: after one failure at Stripe the member cannot subscribe");

  // 3. the clean-up never ends a real membership from a copy of the database or a copy of the site
  const event = (sub) => { const e = { id: "evt_c" + ++st.n, object: "event", type: "customer.subscription.updated", data: { object: { id: sub.id } } }; st.events[e.id] = e; return e; };
  const lea = await member("lea@example.test", "Lea Player"), leaRow = await rowFor("lea@example.test"), leaSub = Object.values(st.subs).find((x) => x.customer === leaRow.stripe_customer);
  await db.query("delete from users where email = $1", ["lea@example.test"]); // a database from before Lea joined: she is simply not in it
  await hook(event(leaSub));
  if (customer(leaRow.stripe_customer).deleted) bad("3: an older copy of the database cancelled a real member");
  const mia = await late("mia@example.test", "Mia Player"); process.env.VERCEL_ENV = "preview";
  const fromPreview = await hook(mia.event);
  if (customer(mia.s.customer).deleted) bad("3: a preview of the site cancelled a customer of the real site");
  if (fromPreview.status !== 200) bad("3: a preview answered Stripe with an error about a customer that is not its own");
  process.env.VERCEL_ENV = "production"; await hook(mia.event);
  if (running(mia.s.customer)) bad("3: the real site did not end the membership of its own deleted account");
  plant("cus_unmarked", "old@example.test", { hymeta_user: "999999" });
  if ((await hook(event(st.subs.sub_of_cus_unmarked))).status !== 200 || customer("cus_unmarked").deleted) bad("3: a customer from before the marks was deleted by the clean-up");
  // a message about a real member must not attach their customer to whoever has the same number in a copy of the database
  const ned = await signUp("ned@example.test", "Ned Player"), nedRow = await rowFor("ned@example.test");
  plant("cus_real_member", "real@example.test", { hymeta_user: String(nedRow.id), hymeta_account: "someone-else", hymeta_site: "production" });
  const mix = { id: "evt_mix", object: "event", type: "checkout.session.completed", data: { object: { mode: "subscription", subscription: "sub_of_cus_real_member", customer: "cus_real_member", client_reference_id: String(nedRow.id) } } }; st.events.evt_mix = mix;
  process.env.VERCEL_ENV = "preview"; await hook(mix); await del(ned); process.env.VERCEL_ENV = "production";
  if (customer("cus_real_member").deleted) bad("3: deleting an account in a copy cancelled a real member with the same account number");
  // deleting a copied account on a preview leaves the real customer alone, and says so
  const oli = await member("oli@example.test", "Oli Player"), oliRow = await rowFor("oli@example.test");
  process.env.VERCEL_ENV = "preview"; const copy = await del(oli); process.env.VERCEL_ENV = "production";
  if (customer(oliRow.stripe_customer).deleted || copy.status === 200) bad("3: deleting a copied account on a preview cancelled the real member");

  // 4. the database fails after Stripe has ended the membership: say so, and let the member subscribe again
  await db.query("create or replace function stop_delete() returns trigger as $$ begin raise exception 'database trouble'; end $$ language plpgsql");
  const pam = await member("pam@example.test", "Pam Player"), pamRow = await rowFor("pam@example.test");
  await db.query("create trigger stop_delete before delete on users for each row execute function stop_delete()");
  const half = await del(pam);
  await db.query("drop trigger stop_delete on users");
  if (half.status === 200 || !/could not finish deleting.*membership on it has ended/i.test(half.data.message || "")) bad("4: the member is not told that the membership ended but the account is still there: " + JSON.stringify(half));
  const again = await buy(pam), pamNow = await rowFor("pam@example.test");
  if (again.status !== 200 || pamNow.stripe_customer === pamRow.stripe_customer) bad("4: after a half-finished delete the member cannot subscribe again: " + JSON.stringify(again));
  else { await hook(S.pay(sessionOf(again).id)); if ((await tier(pam)) !== "member") bad("4: subscribing again after a half-finished delete did not switch membership on"); }
  if ((await del(pam)).status !== 200 || (await rowFor("pam@example.test")) || running(pamNow.stripe_customer)) bad("4: deleting again after a half-finished delete did not finish the job");

  // 5. Stripe deletes the customer but its answer is lost
  const quin = await member("quin@example.test", "Quin Player"); st.loseReplies = 1;
  const lost = await del(quin); st.loseReplies = 0;
  if (lost.status !== 200 || (await rowFor("quin@example.test"))) bad("5: Stripe did the work but the answer was lost, and the member was told: " + JSON.stringify(lost));
  // ... and Stripe cannot be reached to check either: do not claim that nothing happened
  const rae = await member("rae@example.test", "Rae Player"); st.calls.length = 0; st.loseReplies = 2; st.refuseReadAfterDelete = true; st.refuseDelete = false;
  st.onDelete = async () => { if (st.calls.filter((c) => c.startsWith("DELETE")).length > 1) throw new TypeError("fetch failed"); };
  const unsure = await del(rae); st.onDelete = null; st.loseReplies = 0; st.refuseReadAfterDelete = false;
  if (unsure.status === 200 || /nothing was deleted/i.test(unsure.data.message || "") || !/still here.*may have ended/i.test(unsure.data.message || "")) bad("5: with Stripe out of reach the member was told something we cannot know: " + JSON.stringify(unsure));
  if (!(await rowFor("rae@example.test"))) bad("5: the account was deleted without knowing whether the membership ended");
  if ((await del(rae)).status !== 200) bad("5: trying again did not finish deleting");
  // ... and when Stripe never got the request, nothing is deleted
  const sam = await member("sam@example.test", "Sam Player"), samRow = await rowFor("sam@example.test"); st.loseRequest = true;
  const never = await del(sam); st.loseRequest = false;
  if (never.status === 200 || customer(samRow.stripe_customer).deleted || !(await rowFor("sam@example.test"))) bad("5: a request Stripe never got still deleted the account");
}
// The second round of fixes, before the launch: old test customers, missing host settings, two memberships at once.
async function secondRound({ S, bad, signUp, member, client, rowFor, tier, db, base }) {
  const st = S.state, hook = (event) => client()("api/billing", event), customer = (id) => st.customers.find((c) => c.id === id);
  const buy = (c, plan = "month") => c("api/billing", { op: "checkout", plan }), del = (c) => c("api/account", { op: "delete" });
  const sessionOf = (r) => st.sessions[String(r.data.url).split("/").pop()];
  const active = (id) => Object.values(st.subs).filter((x) => x.customer === id && x.status === "active");
  const TEST_ONLY = "; a similar object exists in test mode, but a live mode key was used to make this request.";
  const LIVE_ONLY = "; a similar object exists in live mode, but a test mode key was used to make this request.";

  // A. the stored customer is an old test one, and the site now holds the live key
  for (const what of ["checkout", "delete"]) {
    const email = "old" + what + "@example.test", old = await signUp(email, "Old Tester"); await buy(old);
    const id = (await rowFor(email)).stripe_customer; st.elsewhere[id] = TEST_ONLY;
    const r = await (what === "checkout" ? buy(old) : del(old)), now = await rowFor(email);
    if (r.status !== 200 || (what === "checkout" ? now.stripe_customer === id : now)) bad("A: an account with an old test customer can never " + what + ": " + JSON.stringify(r));
  }
  for (const [what, words] of [["a live customer seen with a test key", LIVE_ONLY], ["wording we do not know", "; it moved somewhere new."]]) {
    const email = "kept" + words.length + "@example.test", m = await member(email, "Kept Member"), id = (await rowFor(email)).stripe_customer;
    st.elsewhere[id] = words; const r = await del(m); delete st.elsewhere[id];
    if (r.status === 200 || !(await rowFor(email)) || !active(id).length) bad("A: " + what + " counted as gone, so the account was deleted while its membership runs");
  }

  // B. on the host, but the host's own settings (VERCEL_ENV) are missing. Requests carry the host's mark and address.
  const http = require("http");
  const viaHost = (c, host, body) => new Promise((ok, no) => { const q = http.request(base + (body.op === "delete" ? "api/account" : "api/billing"), { method: "POST", headers: { Host: host, "x-vercel-id": "iad1::abc", "Content-Type": "application/json", Cookie: c.cookie ? c.cookie() : "" } },
    (r) => { let t = ""; r.on("data", (d) => { t += d; }); r.on("end", () => ok({ status: r.statusCode, data: JSON.parse(t || "{}") })); }); q.on("error", no); q.end(JSON.stringify(body)); });
  const REAL = "hymeta.vercel.app", PREVIEW = "hymeta-git-something.vercel.app";
  const una = await signUp("una@example.test", "Una Player"), made = st.customers.length; process.env.VERCEL_ENV = "";
  const off = await viaHost(una, REAL, { op: "checkout", plan: "month" });
  if (off.status !== 400 || !/cannot be started right now/.test(off.data.message || "") || st.customers.length !== made) bad("B: with the host's settings missing, a checkout was started: " + JSON.stringify(off));
  process.env.VERCEL_ENV = "production";
  if ((await viaHost(una, REAL, { op: "checkout", plan: "month" })).status !== 200) bad("B: with the host's settings there, checkout does not work through the host");
  // a member marked "production" can still delete on the real site's address, and not from a preview or a copy elsewhere
  const vic = await member("vic@example.test", "Vic Player"), vicId = (await rowFor("vic@example.test")).stripe_customer;
  const wes = await signUp("wes@example.test", "Wes Player"), wesPage = sessionOf(await buy(wes)); await require("../lib/accounts").deleteAccount(await rowFor("wes@example.test")); const wesPaid = S.pay(wesPage.id);
  const plain = await member("xan@example.test", "Xan Player"), xanId = (await rowFor("xan@example.test")).stripe_customer; customer(xanId).metadata = { hymeta_user: customer(xanId).metadata.hymeta_user }; // from before the marks
  process.env.VERCEL_ENV = "";
  for (const [c, id, who] of [[vic, vicId, "a marked"], [plain, xanId, "an unmarked"]]) {
    const no = [await viaHost(c, PREVIEW, { op: "delete" }), await del(c)];
    if (no.some((r) => r.status === 200 || !/Nothing was deleted/.test(r.data.message || "")) || customer(id).deleted) bad("B: with the host's settings missing, a preview or a copy could end " + who + " real membership: " + JSON.stringify(no));
  }
  const gone = await viaHost(vic, REAL, { op: "delete" });
  if (gone.status !== 200 || (await rowFor("vic@example.test")) || active(vicId).length) bad("B: with the host's settings missing, a member cannot delete their account on the real site: " + JSON.stringify(gone));
  const early = await viaHost({}, PREVIEW, wesPaid); if (customer(wesPage.customer).deleted) bad("B: with the host's settings missing, a preview ended a real site's membership (" + early.status + ")");
  if ((await viaHost({}, REAL, wesPaid)).status !== 200 || active(wesPage.customer).length) bad("B: with the host's settings missing, a payment after deleting fails forever");
  process.env.VERCEL_ENV = "production";

  // C. two memberships on one customer: ending one must not switch the member to free
  const yul = await member("yul@example.test", "Yul Player"), yulId = (await rowFor("yul@example.test")).stripe_customer, first = active(yulId)[0];
  st.subs.sub_second = { id: "sub_second", customer: yulId, status: "active" };
  first.status = "canceled"; st.events.evt_first = { id: "evt_first", object: "event", type: "customer.subscription.deleted", data: { object: { id: first.id } } };
  if ((await hook(st.events.evt_first)).status !== 200 || (await tier(yul)) !== "member") bad("C: a member who still pays for one membership was set to free when another ended");
  st.subs.sub_second.status = "canceled"; await hook(st.events.evt_first);
  if ((await tier(yul)) !== "free") bad("C: with every membership ended the member is still a member");
  // starting again closes the page left open in another tab
  const zed = await signUp("zed@example.test", "Zed Player"), one = sessionOf(await buy(zed)), two = sessionOf(await buy(zed, "year"));
  if (one.status !== "expired" || two.status !== "open") bad("C: a second checkout left the first page open, so both can be paid (" + one.status + ", " + two.status + ")");
  // paid, but Stripe's message has not arrived yet: a second checkout is refused and the member is switched on
  if (two.status === "open") S.pay(two.id);
  const twice = await buy(zed);
  if (twice.status === 200 || !/already a member/.test(twice.data.message || "")) bad("C: a member who has just paid could pay again: " + JSON.stringify(twice));
  if ((await tier(zed)) !== "member") bad("C: a second checkout did not notice the membership that is already running");
  // paid at the very moment the page is being closed
  const abe = await signUp("abe@example.test", "Abe Player"), open = sessionOf(await buy(abe)); st.onExpire = async () => { st.onExpire = null; S.pay(open.id); };
  const raced = await buy(abe); st.onExpire = null;
  if (raced.status === 200) bad("C: a page paid while it was being closed did not stop a second checkout");
  // two at the same moment leave one page that can be paid
  const bea = await signUp("bea@example.test", "Bea Player"), both = await Promise.all([buy(bea), buy(bea)]), beaId = (await rowFor("bea@example.test")).stripe_customer;
  const left = Object.values(st.sessions).filter((x) => x.customer === beaId && x.status === "open");
  if (left.length !== 1 || !both.some((r) => r.data.url === left[0].url)) bad("C: two checkouts started together left " + left.length + " pages open");

  // D. a renewal that failed: no second membership, a plain message, and the app is told to show the manage page
  for (const status of ["past_due", "unpaid", "paused"]) {
    const email = status + "@example.test", m = await member(email, "Late Player"), id = (await rowFor(email)).stripe_customer, sub = active(id)[0], pages = Object.keys(st.sessions).length;
    sub.status = status; // the webhook has not arrived yet
    if ((await m("api/billing", { op: "sync" })).data.tier !== "free") bad("D: " + status + " gives member access, which it did not before");
    const r = await buy(m);
    if (r.status === 200 || Object.keys(st.sessions).length !== pages) bad("D: a member whose membership is " + status + " could start a second one");
    else if (!/last payment did not go through.*update your card and pay under You, Membership, Manage membership/.test(r.data.message || "")) bad("D: " + status + ": the member is not told what to do: " + JSON.stringify(r));
    if ((await m("api/account")).data.user.hold !== true) bad("D: " + status + ": the app is not told to show Manage membership");
    if (!/^https:\/\/billing\.stripe\.test\//.test((await m("api/billing", { op: "portal" })).data.url || "")) bad("D: " + status + ": the manage page does not open");
    if ((await m("api/pack?id=dungeon-gremlin")).status !== 403) bad("D: " + status + " opens members-only playpacks");
    // the card is fixed: a member again. Then it ends: free, and free to start over.
    const tell = async (s) => { sub.status = s; const e = { id: "evt_hold" + ++st.n, object: "event", type: "customer.subscription.updated", data: { object: { id: sub.id } } }; st.events[e.id] = e; await hook(e); return (await m("api/account")).data.user; };
    let u = await tell("active"); if (u.tier !== "member" || u.hold) bad("D: paying after " + status + " did not switch membership back on");
    u = await tell(status); if (u.tier !== "free" || u.hold !== true) bad("D: Stripe's message about " + status + " did not put the membership on hold");
    u = await tell("canceled"); if (u.tier !== "free" || u.hold || (await buy(m)).status !== 200) bad("D: after a " + status + " membership ended, the member cannot start over");
  }
  // a first payment that failed locks nobody out
  for (const status of ["incomplete", "incomplete_expired"]) {
    const m = await signUp(status.replace("_", "") + "@example.test", "First Try"), page = sessionOf(await buy(m)); S.pay(page.id); active(page.customer)[0].status = status;
    if ((await buy(m)).status !== 200) bad("D: a first payment that is " + status + " locks the member out of trying again");
    if ((await m("api/account")).data.user.hold) bad("D: a first payment that is " + status + " shows as a membership on hold");
  }
}
(async () => {
  const problems = [], bad = (m) => problems.push(m);
  const server = await start({ pretend: true, password: "gate-pass-1", key: "pretend-key", accounts: true, payments: true });
  const S = server.stripe;
  const client = () => { const jar = {}; const call = async (path, body) => {
    const r = await fetch(server.url + path, { method: body ? "POST" : "GET", headers: { ...(body ? { "Content-Type": "application/json" } : {}), Cookie: Object.entries(jar).map(([k, v]) => k + "=" + v).join("; ") }, body: body ? JSON.stringify(body) : undefined });
    (r.headers.getSetCookie ? r.headers.getSetCookie() : []).forEach((c) => { const [k, v] = c.split(";")[0].split("="); jar[k] = v; });
    return { status: r.status, data: await r.json().catch(() => ({})) }; };
    call.cookie = () => Object.entries(jar).map(([k, v]) => k + "=" + v).join("; "); return call; };
  const signUp = async (email, name) => { const c = client(); await c("api/login", { password: "gate-pass-1" }); await c("api/account", { op: "signup", email, password: "correct-horse-9", name, over13: true }); return c; };
  const owner = await signUp("owner@example.test", "The Owner"), ann = await signUp("ann@example.test", "Ann Player"), bob = await signUp("bob@example.test", "Bob Player");
  const tier = async (c) => (await c("api/account")).data.user.tier;

  // before paying: free, and the server itself refuses members-only playpacks
  if ((await c0()) !== true) bad("payments should be reported as switched on");
  async function c0() { return (await ann("api/account")).data.billing; }
  if ((await tier(ann)) !== "free") bad("a new account should be on the free tier");
  if ((await ann("api/pack?id=cozy-farmer")).status !== 200) bad("the free playpack should be open to everyone");
  if ((await ann("api/pack?id=dungeon-gremlin")).status !== 403) bad("a members-only playpack was served to a free account");
  if ((await tier(owner)) !== "member" || (await owner("api/pack?id=dungeon-gremlin")).status !== 200) bad("the owner should count as a member without paying");

  // paying
  if ((await ann("api/billing", { op: "checkout", plan: "weekly" })).status !== 400) bad("an unknown plan was accepted");
  const pay = await ann("api/billing", { op: "checkout", plan: "year" });
  let session = pay.data.url && S.state.sessions[pay.data.url.split("/").pop()];
  if (!session) { bad("checkout did not return a Stripe page: " + JSON.stringify(pay.data)); }
  else {
    const price = S.state.prices.find((p) => p.id === session.price);
    if (!price || price.unit_amount !== 2499 || price.interval !== "year") bad("the yearly plan is not $24.99 a year: " + JSON.stringify(price));
    if (session.mode !== "subscription" || !/\?paid=1$/.test(session.success_url)) bad("checkout is not set up as a renewing membership that returns to HyMeta");
    await ann("api/billing", { op: "checkout", plan: "month" }); const last = await ann("api/billing", { op: "checkout", plan: "year" });
    session = S.state.sessions[last.data.url.split("/").pop()]; // starting again closes the page from before, so the last one is paid
    if (S.state.prices.length !== 2 || S.state.prices.find((p) => p.lookup_key === "hymeta_monthly").unit_amount !== 399) bad("prices should be made once each, $3.99 monthly: " + JSON.stringify(S.state.prices));
    if (S.state.customers.length !== 1) bad("the same member was given more than one Stripe customer");
    if ((await tier(ann)) !== "free") bad("membership was given before any payment was made");

    // a made-up "you paid" message, from anyone, changes nothing
    const fake = await client()("api/billing", { object: "event", id: "evt_madeup", type: "checkout.session.completed", data: { object: { mode: "subscription", subscription: "sub_x", customer: session.customer, client_reference_id: session.client_reference_id } } });
    if (fake.status === 200 || (await tier(ann)) !== "free") bad("a made-up payment message was accepted");

    // Stripe's real message arrives, with no sign-in, and membership switches on
    const done = await client()("api/billing", S.pay(session.id));
    if (done.status !== 200) bad("Stripe's own message was refused: " + done.status);
    if ((await tier(ann)) !== "member") bad("paying did not switch membership on");
    if ((await ann("api/pack?id=dungeon-gremlin")).status !== 200) bad("a paying member is still locked out of members-only playpacks");
    if ((await tier(bob)) !== "free" || (await bob("api/pack?id=dungeon-gremlin")).status !== 403) bad("one member paying unlocked the site for someone else");
    if ((await ann("api/billing", { op: "checkout", plan: "year" })).status !== 400) bad("a member was allowed to pay a second time");

    // the sneakiest made-up message: a free account claims a real member's real subscription as its own
    const carl = await signUp("carl@example.test", "Carl Sneaky"); // the fourth account made, so its id is 4
    const realSub = Object.values(S.state.subs).find((x) => x.customer === session.customer);
    const steal = await client()("api/billing", { object: "event", id: "evt_forged_by_carl", type: "checkout.session.completed", data: { object: { mode: "subscription", subscription: realSub.id, customer: session.customer, client_reference_id: "4" } } });
    if (steal.status === 200 || (await tier(carl)) !== "free" || (await carl("api/pack?id=dungeon-gremlin")).status !== 403) bad("a made-up message let a free account ride on someone else's membership");

    // managing and cancelling
    const portal = await ann("api/billing", { op: "portal" });
    if (!/^https:\/\/billing\.stripe\.test\//.test(portal.data.url || "")) bad("no page to manage or cancel the membership: " + JSON.stringify(portal.data));
    if ((await bob("api/billing", { op: "portal" })).status !== 400) bad("an account with no membership was sent to the manage page");
    // cancelling on Stripe's page is set to the end of the paid time, and nothing here ever gives money back
    const shown = S.state.portalOpened.pop(), cancel = shown && shown.features.subscription_cancel;
    if (!cancel || !cancel.enabled || cancel.mode !== "at_period_end" || cancel.proration_behavior !== "none") bad("Stripe's page is not set to cancel at the end of the paid time: " + JSON.stringify(shown));
    // the member cancels: Stripe keeps the subscription active until the paid time runs out, and so does HyMeta
    realSub.cancel_at_period_end = true; S.state.events.evt_cancel = { id: "evt_cancel", object: "event", type: "customer.subscription.updated", data: { object: { id: realSub.id } } };
    await client()("api/billing", S.state.events.evt_cancel);
    if ((await tier(ann)) !== "member" || (await ann("api/pack?id=dungeon-gremlin")).status !== 200) bad("a member who cancelled lost the membership before the paid time ran out");
    await client()("api/billing", S.end(session.customer)); // the paid time runs out
    if ((await tier(ann)) !== "free" || (await ann("api/pack?id=dungeon-gremlin")).status !== 403) bad("ending the membership did not lock the playpacks again");

    // coming back from paying refreshes the member's own status, even if Stripe's message is late
    const again = await bob("api/billing", { op: "checkout", plan: "month" }); S.pay(again.data.url.split("/").pop());
    if ((await tier(bob)) !== "free") bad("membership appeared without a message or a refresh");
    if ((await bob("api/billing", { op: "sync" })).data.tier !== "member") bad("refreshing after paying did not switch membership on");
  }
  // deleting an account ends a membership: the Stripe customer goes first (Stripe ends its subscriptions at once),
  // then the account. If Stripe cannot do it, nothing is deleted.
  {
    const db = require("../lib/db");
    const rowFor = async (email) => (await db.query("select id, stripe_customer from users where email = $1", [email]))[0] || null;
    const deletes = () => S.state.calls.filter((c) => /^DELETE \/customers\//.test(c)).length;
    const member = async (email, name) => { const c = await signUp(email, name); const pay = await c("api/billing", { op: "checkout", plan: "month" }); await client()("api/billing", S.pay(pay.data.url.split("/").pop())); return c; };

    const dee = await member("dee@example.test", "Dee Player"), deeRow = await rowFor("dee@example.test");
    if ((await tier(dee)) !== "member") bad("setup: Dee should be a member");
    let rowWhenStripeAsked = null; S.state.onDelete = async () => { rowWhenStripeAsked = !!(await rowFor("dee@example.test")); };
    const gone = await dee("api/account", { op: "delete" }); S.state.onDelete = null;
    const deeCustomer = S.state.customers.find((c) => c.id === deeRow.stripe_customer);
    if (gone.status !== 200 || rowWhenStripeAsked !== true || !deeCustomer || !deeCustomer.deleted) bad("deleting a member did not remove the Stripe customer before the account (status " + gone.status + ", account still there when Stripe was asked: " + rowWhenStripeAsked + ")");
    if (Object.values(S.state.subs).some((x) => x.customer === deeRow.stripe_customer && x.status === "active")) bad("a deleted member's membership is still running");
    if (await rowFor("dee@example.test")) bad("a deleted member's account is still there");

    const eve = await member("eve@example.test", "Eve Player"); S.state.refuseDelete = true;
    const kept = await eve("api/account", { op: "delete" }); S.state.refuseDelete = false;
    if (kept.status === 200 || !/Nothing was deleted/.test(kept.data.message || "") || !/hello@luminaarthouse\.com/.test(kept.data.message || "")) bad("when Stripe fails, deleting did not stop with a plain message: " + JSON.stringify(kept));
    if (!(await rowFor("eve@example.test")) || (await tier(eve)) !== "member") bad("when Stripe fails, the account was deleted anyway");
    const key = process.env.STRIPE_SECRET_KEY; delete process.env.STRIPE_SECRET_KEY;
    const nokey = await eve("api/account", { op: "delete" }); process.env.STRIPE_SECRET_KEY = key;
    if (nokey.status === 200 || !/Nothing was deleted/.test(nokey.data.message || "") || !(await rowFor("eve@example.test"))) bad("with no Stripe key, a member's account was deleted without ending the membership");

    const fay = await signUp("fay@example.test", "Fay Player"), before = deletes();
    if ((await fay("api/account", { op: "delete" })).status !== 200 || deletes() !== before || (await rowFor("fay@example.test"))) bad("an account with no Stripe customer was not deleted cleanly, or Stripe was asked anyway");

    const gus = await member("gus@example.test", "Gus Player"), gusRow = await rowFor("gus@example.test");
    S.state.customers.find((c) => c.id === gusRow.stripe_customer).deleted = true; // already gone at Stripe
    if ((await gus("api/account", { op: "delete" })).status !== 200 || (await rowFor("gus@example.test"))) bad("a customer Stripe no longer has did not count as done");

    // a checkout finished after the account was deleted (open in another tab): the membership is ended at once
    const hal = await signUp("hal@example.test", "Hal Player"), late = await hal("api/billing", { op: "checkout", plan: "year" });
    const lateSession = S.state.sessions[late.data.url.split("/").pop()];
    await require("../lib/accounts").deleteAccount(await rowFor("hal@example.test")); // deleted before the account knew about the customer
    const lateHook = await client()("api/billing", S.pay(lateSession.id));
    if (lateHook.status !== 200) bad("a late Stripe message for a deleted account caused an error: " + lateHook.status);
    if (!S.state.customers.find((c) => c.id === lateSession.customer).deleted || Object.values(S.state.subs).some((x) => x.customer === lateSession.customer && x.status === "active")) bad("a membership bought for a deleted account keeps running");
    await portalSettings({ S, bad, member, rowFor });
    await moreDeleting({ S, bad, signUp, member, client, rowFor, tier, db });
    await secondRound({ S, bad, signUp, member, client, rowFor, tier, db, base: server.url });
    // and a late message about Dee, long gone, changes nothing and breaks nothing
    if ((await client()("api/billing", S.end(deeRow.stripe_customer))).status !== 200) bad("a late Stripe message about a deleted member caused an error");
  }
  if ((await client()("api/billing", { op: "checkout", plan: "year" })).status !== 401) bad("checkout was open to a visitor who is not signed in to the site");
  server.close();
  console.log(problems.length ? problems.join("\n") : "BILLING OK");
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error("FAILED", e); process.exit(1); });
