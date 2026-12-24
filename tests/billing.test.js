// Checks membership payments end to end against a pretend Stripe: paying, the members-only wall,
// cancelling, and that a made-up "you paid" message is refused.
// Run: node tests/billing.test.js
const { start } = require("../scripts/dev-server");

// Each block below is one way a deleted account could keep being charged, or a real member could be cancelled by mistake.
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
(async () => {
  const problems = [], bad = (m) => problems.push(m);
  const server = await start({ pretend: true, password: "gate-pass-1", key: "pretend-key", accounts: true, payments: true });
  const S = server.stripe;
  const client = () => { const jar = {}; return async (path, body) => {
    const r = await fetch(server.url + path, { method: body ? "POST" : "GET", headers: { ...(body ? { "Content-Type": "application/json" } : {}), Cookie: Object.entries(jar).map(([k, v]) => k + "=" + v).join("; ") }, body: body ? JSON.stringify(body) : undefined });
    (r.headers.getSetCookie ? r.headers.getSetCookie() : []).forEach((c) => { const [k, v] = c.split(";")[0].split("="); jar[k] = v; });
    return { status: r.status, data: await r.json().catch(() => ({})) }; }; };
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
  const session = pay.data.url && S.state.sessions[pay.data.url.split("/").pop()];
  if (!session) { bad("checkout did not return a Stripe page: " + JSON.stringify(pay.data)); }
  else {
    const price = S.state.prices.find((p) => p.id === session.price);
    if (!price || price.unit_amount !== 2499 || price.interval !== "year") bad("the yearly plan is not $24.99 a year: " + JSON.stringify(price));
    if (session.mode !== "subscription" || !/\?paid=1$/.test(session.success_url)) bad("checkout is not set up as a renewing membership that returns to HyMeta");
    await ann("api/billing", { op: "checkout", plan: "month" }); await ann("api/billing", { op: "checkout", plan: "year" });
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
    await client()("api/billing", S.end(session.customer));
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
    await moreDeleting({ S, bad, signUp, member, client, rowFor, tier, db });
    // and a late message about Dee, long gone, changes nothing and breaks nothing
    if ((await client()("api/billing", S.end(deeRow.stripe_customer))).status !== 200) bad("a late Stripe message about a deleted member caused an error");
  }
  if ((await client()("api/billing", { op: "checkout", plan: "year" })).status !== 401) bad("checkout was open to a visitor who is not signed in to the site");
  server.close();
  console.log(problems.length ? problems.join("\n") : "BILLING OK");
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error("FAILED", e); process.exit(1); });
