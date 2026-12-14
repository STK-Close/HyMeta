// Checks membership payments end to end against a pretend Stripe: paying, the members-only wall,
// cancelling, and that a made-up "you paid" message is refused. Also: the checkout asks the member to agree
// to the terms with the renewal terms beside the box, a welcome email follows payment, and deleting an
// account cancels its membership in Stripe first (and deletes nothing if Stripe cannot cancel it).
// Run: node tests/billing.test.js
const { start } = require("../scripts/dev-server");
(async () => {
  const problems = [], bad = (m) => problems.push(m);
  const server = await start({ pretend: true, password: "gate-pass-1", key: "pretend-key", accounts: true, payments: true, mail: true });
  const errors = [], realError = console.error; console.error = (...a) => { errors.push(a.join(" ")); };
  const S = server.stripe;
  const client = () => { const jar = {}; return async (path, body) => {
    const r = await fetch(server.url + path, { method: body ? "POST" : "GET", headers: { ...(body ? { "Content-Type": "application/json" } : {}), Cookie: Object.entries(jar).map(([k, v]) => k + "=" + v).join("; ") }, body: body ? JSON.stringify(body) : undefined });
    (r.headers.getSetCookie ? r.headers.getSetCookie() : []).forEach((c) => { const [k, v] = c.split(";")[0].split("="); jar[k] = v; });
    return { status: r.status, data: await r.json().catch(() => ({})) }; }; };
  const signUp = async (email, name) => { const c = client(); await c("api/login", { password: "gate-pass-1" }); await c("api/account", { op: "signup", email, password: "correct-horse-9", name, birthMonth: 1, birthYear: 1990 }); return c; };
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
    // the member must tick a box agreeing to the terms, with the renewal terms for their plan beside it
    if (session.consent !== "required") bad("checkout does not ask the member to agree to the terms: " + session.consent);
    for (const need of ["Renews automatically at $24.99 every year until you cancel.", "Cancel any time under You, Membership.", "You keep access until the end of the time you paid for.", "[terms of use](http://localhost:"]) if (!String(session.consentText).includes(need)) bad("the words beside the terms box are missing \"" + need + "\": " + session.consentText);
    if (!/\]\(http:\/\/localhost:\d+\/terms\.html\)/.test(String(session.consentText))) bad("the terms box does not link to the full terms page: " + session.consentText);
    const monthly = S.state.sessions[(await ann("api/billing", { op: "checkout", plan: "month" })).data.url.split("/").pop()];
    if (!/^Renews automatically at \$3\.99 every month until you cancel\./.test(String(monthly.consentText))) bad("the monthly plan's terms box does not name $3.99 every month: " + monthly.consentText);
    await ann("api/billing", { op: "checkout", plan: "year" });
    if (S.state.prices.length !== 2 || S.state.prices.find((p) => p.lookup_key === "hymeta_monthly").unit_amount !== 399) bad("prices should be made once each, $3.99 monthly: " + JSON.stringify(S.state.prices));
    if (S.state.customers.length !== 1) bad("the same member was given more than one Stripe customer");
    if ((await tier(ann)) !== "free") bad("membership was given before any payment was made");

    // a made-up "you paid" message, from anyone, changes nothing
    const fake = await client()("api/billing", { object: "event", id: "evt_madeup", type: "checkout.session.completed", data: { object: { mode: "subscription", subscription: "sub_x", customer: session.customer, client_reference_id: session.client_reference_id } } });
    if (fake.status === 200 || (await tier(ann)) !== "free") bad("a made-up payment message was accepted");

    // Stripe's real message arrives, with no sign-in, and membership switches on
    const annPaid = S.pay(session.id), done = await client()("api/billing", annPaid);
    if (done.status !== 200) bad("Stripe's own message was refused: " + done.status);
    if ((await tier(ann)) !== "member") bad("paying did not switch membership on");
    // a welcome email: plan, price, that it renews, how to cancel, access to the end of the paid time, contact
    const hello = server.outbox.filter((m) => m.to === "ann@example.test");
    if (hello.length !== 1) bad("paying should send one welcome email, sent " + hello.length);
    else {
      const t = hello[0].text;
      for (const need of ["HyMeta membership, yearly", "$24.99 every year", "renews automatically until you cancel", "You, Membership", "/#you", "keep access until the end of the time you paid for", "hello@luminaarthouse.com"]) if (!t.includes(need)) bad("the welcome email is missing \"" + need + "\": " + t);
      if (/weekly email|playpacks each week|unsubscribe|offer|sale/i.test(t)) bad("the welcome email carries marketing: " + t);
      if (!/^Welcome to HyMeta membership$/.test(hello[0].subject) || !hello[0].html.includes("$24.99 every year")) bad("the welcome email's subject or picture version is wrong");
    }
    await client()("api/billing", annPaid);
    if (server.outbox.filter((m) => m.to === "ann@example.test").length !== 1) bad("Stripe repeating its message sent the welcome email twice");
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
    const again = await bob("api/billing", { op: "checkout", plan: "month" }); const bobPaid = S.pay(again.data.url.split("/").pop());
    if ((await tier(bob)) !== "free") bad("membership appeared without a message or a refresh");
    if ((await bob("api/billing", { op: "sync" })).data.tier !== "member") bad("refreshing after paying did not switch membership on");
    // Stripe's message for Bob arrives late, while email is off: membership stays on, no error, no email
    const bobEvent = bobPaid;
    const key = process.env.BREVO_API_KEY; delete process.env.BREVO_API_KEY;
    const late = await client()("api/billing", bobEvent);
    if (late.status !== 200 || (await tier(bob)) !== "member") bad("with email switched off, Stripe's message was refused or lost the membership: " + late.status);
    if (server.outbox.some((m) => m.to === "bob@example.test")) bad("an email was sent while email is switched off");
    process.env.BREVO_API_KEY = key;
    await client()("api/billing", bobEvent);
    const bobHello = server.outbox.filter((m) => m.to === "bob@example.test");
    if (bobHello.length !== 1 || !bobHello[0].text.includes("$3.99 every month")) bad("once email is on, a repeated message should send Bob's monthly welcome email once: " + bobHello.map((m) => m.text).join(" / "));

    // checkout when Stripe has no terms of use address saved: a plain error, logged, and never a checkout without the box
    S.state.fail.terms = true;
    const before = S.state.calls.filter((c) => c === "POST /checkout/sessions").length, errs = errors.length;
    const dee = await signUp("dee@example.test", "Dee Player");
    const noTerms = await dee("api/billing", { op: "checkout", plan: "month" });
    if (noTerms.status < 400 || noTerms.data.url) bad("checkout went ahead although Stripe refused the terms box: " + JSON.stringify(noTerms.data));
    if (!/terms of use/.test(noTerms.data.message || "") || !/Nothing was charged/.test(noTerms.data.message || "")) bad("the missing terms address does not give its own plain message: " + noTerms.data.message);
    if (S.state.calls.filter((c) => c === "POST /checkout/sessions").length !== before + 1) bad("checkout was tried again without the terms box");
    if (!errors.slice(errs).some((e) => /terms of use address/.test(e))) bad("the missing terms address was not logged");
    S.state.fail.terms = false;

    // deleting a paying member's account cancels the membership in Stripe straight away
    const eve = await signUp("eve@example.test", "Eve Player");
    const eveSession = S.state.sessions[(await eve("api/billing", { op: "checkout", plan: "month" })).data.url.split("/").pop()];
    await client()("api/billing", S.pay(eveSession.id));
    const eveSub = Object.values(S.state.subs).find((x) => x.customer === eveSession.customer);
    if ((await tier(eve)) !== "member") bad("Eve's payment did not make her a member");
    S.state.fail.cancel = true; // Stripe cannot cancel: nothing is deleted, and she is told plainly
    const stuck = await eve("api/account", { op: "delete" });
    if (stuck.status === 200) bad("the account was deleted although Stripe did not cancel the membership");
    if (!/not been deleted/.test(stuck.data.message || "")) bad("a failed cancel does not say plainly that nothing was deleted: " + stuck.data.message);
    if (!(await eve("api/account")).data.user) bad("the account was removed although its membership is still being billed");
    if (eveSub.status !== "active") bad("the subscription changed although the cancel failed");
    S.state.fail.cancel = false;
    const gone = await eve("api/account", { op: "delete" });
    if (gone.status !== 200) bad("deleting a member's account failed: " + JSON.stringify(gone.data));
    if (eveSub.status !== "canceled") bad("deleting the account left the membership billing in Stripe: " + eveSub.status);
    if (!S.state.calls.includes("DELETE /subscriptions/" + eveSub.id)) bad("the membership was not cancelled straight away in Stripe");
    if ((await eve("api/account")).data.user) bad("the account still exists after deleting it");
    // an account that never paid is deleted without asking Stripe anything
    const calls = S.state.calls.length, fay = await signUp("fay@example.test", "Fay Player");
    if ((await fay("api/account", { op: "delete" })).status !== 200 || S.state.calls.length !== calls) bad("deleting an account that never paid failed or called Stripe");
  }
  if ((await client()("api/billing", { op: "checkout", plan: "year" })).status !== 401) bad("checkout was open to a visitor who is not signed in to the site");
  server.close(); console.error = realError;
  console.log(problems.length ? problems.join("\n") : "BILLING OK");
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error("FAILED", e); process.exit(1); });
