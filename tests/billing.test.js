// Checks membership payments end to end against a pretend Stripe: paying, the members-only wall,
// cancelling, and that a made-up "you paid" message is refused. Also: the checkout asks the member to agree
// to the terms with the renewal terms beside the box, a welcome email follows payment, and deleting an
// account cancels its membership in Stripe first (and deletes nothing if Stripe cannot cancel it), closes any
// checkout page left open, and a payment that still arrives for an account that is gone is cancelled and refunded.
// Also: two checkouts at once share one Stripe customer, refunds are only for payments made minutes ago for an
// account already gone, and cancelling and refunding on its own happens on the live site only.
// Also: notes left during a delete act only once the account is gone, and two memberships on one account
// (two tabs) keep the earliest and refund the newer, with membership counted from every running subscription.
// Run: node tests/billing.test.js
const { start } = require("../scripts/dev-server");
const realError = console.error; // kept out here so a crash can always be printed
// cancelling and refunding on its own is for the live site only: switched on here the way a test copy would be
delete process.env.VERCEL_ENV; process.env.HYMETA_AUTO_REFUND = "1";
(async () => {
  const problems = [], bad = (m) => problems.push(m);
  const server = await start({ pretend: true, password: "gate-pass-1", key: "pretend-key", accounts: true, payments: true, mail: true });
  const errors = []; console.error = (...a) => { errors.push(a.join(" ")); };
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

    // ----- a checkout page left open is closed when the account is deleted, so it can never be paid afterwards -----
    const sessionOf = async (c, plan) => S.state.sessions[(await c("api/billing", { op: "checkout", plan })).data.url.split("/").pop()];
    const subsOf = (customer) => Object.values(S.state.subs).filter((x) => x.customer === customer);
    const gus = await signUp("gus@example.test", "Gus Player");
    const gusOpen = [await sessionOf(gus, "month"), await sessionOf(gus, "year"), await sessionOf(gus, "year")];
    S.state.pageSize = 2; // Stripe hands lists over a page at a time: every page must be read
    S.state.fail.expire = true; // Stripe cannot close the page: nothing is deleted
    if ((await gus("api/account", { op: "delete" })).status === 200 || !(await gus("api/account")).data.user) bad("the account was deleted although its open checkout page could not be closed");
    S.state.fail.expire = false;
    if ((await gus("api/account", { op: "delete" })).status !== 200) bad("deleting an account with an open checkout page failed");
    delete S.state.pageSize;
    if (gusOpen.some((x) => x.status !== "expired")) bad("deleting the account left a checkout page open, so it could still be paid: " + gusOpen.map((x) => x.status).join(", "));
    let paidAfter = false; try { S.pay(gusOpen[0].id); paidAfter = true; } catch (e) {}
    if (paidAfter) bad("a checkout page could still be paid after its account was deleted");

    // ----- a payment that slips through anyway (paid in the moment the account was deleted): cancelled, refunded, logged -----
    const lateFor = async (email) => { const c = await signUp(email, "Late Payer"), x = await sessionOf(c, "year"); await c("api/account", { op: "delete" }); x.status = "open"; // the payment was already on its way
      const ev = S.pay(x.id); return { ev, sub: subsOf(x.customer)[0] }; };
    const hal = await lateFor("hal@example.test");
    S.state.fail.refund = true; // the refund fails: Stripe is told to send its message again
    const tryOne = await client()("api/billing", hal.ev);
    if (tryOne.status === 200) bad("a refund that failed was reported to Stripe as done, so it would never be tried again");
    S.state.fail.refund = false;
    let mark = errors.length;
    const tryTwo = await client()("api/billing", hal.ev);
    const halPay = S.state.invoices[hal.sub.latest_invoice].pi, refundsFor = (pi) => S.state.refunds.filter((r) => r.payment_intent === pi).length;
    if (tryTwo.status !== 200) bad("Stripe's message about a payment with no account was refused: " + tryTwo.status);
    if (hal.sub.status !== "canceled") bad("a membership paid for an account that no longer exists is still running: " + hal.sub.status);
    if (refundsFor(halPay) !== 1) bad("a payment for an account that no longer exists was not refunded once: " + refundsFor(halPay));
    if (!errors.slice(mark).some((e) => /no account/.test(e) && e.includes(hal.sub.id))) bad("cancelling and refunding a membership with no account was not logged");
    if (errors.slice(mark).some((e) => /hal@example\.test/.test(e))) bad("the log line names a person's email");
    await client()("api/billing", hal.ev); await client()("api/billing", S.change(hal.sub.id));
    if (refundsFor(halPay) !== 1) bad("Stripe repeating its message refunded the same payment again");
    // the likeliest way it happens: the page is paid, and the account is deleted before Stripe's message arrives.
    // Deleting cancels the new subscription; the message that follows must still give the money back, once.
    const max = await signUp("max@example.test", "Max Player"), maxSession = await sessionOf(max, "month"), maxEvent = S.pay(maxSession.id);
    if ((await max("api/account", { op: "delete" })).status !== 200) bad("deleting an account whose payment had just gone through failed");
    const maxSub = subsOf(maxSession.customer)[0], maxPay = S.state.invoices[maxSub.latest_invoice].pi;
    if (maxSub.status !== "canceled") bad("deleting the account left a membership paid a moment earlier still running");
    if ((await client()("api/billing", maxEvent)).status !== 200 || refundsFor(maxPay) !== 1) bad("a payment made just before the account was deleted was cancelled but not refunded: " + refundsFor(maxPay));
    await client()("api/billing", maxEvent); await client()("api/billing", S.change(maxSub.id));
    if (refundsFor(maxPay) !== 1) bad("a payment made just before the account was deleted was refunded more than once");
    // and the narrowest way: the page is paid in the very moment deleting tries to close it
    const ned = await signUp("ned@example.test", "Ned Player"), nedSession = await sessionOf(ned, "year");
    S.state.paidWhileClosing = nedSession.id;
    if ((await ned("api/account", { op: "delete" })).status !== 200) bad("deleting an account whose page was paid while it was being closed failed");
    delete S.state.paidWhileClosing;
    const nedSub = subsOf(nedSession.customer)[0], nedPay = S.state.invoices[nedSub.latest_invoice].pi;
    if (nedSub.status !== "canceled") bad("a page paid while it was being closed left a membership running");
    if ((await client()("api/billing", S.change(nedSub.id))).status !== 200 || refundsFor(nedPay) !== 1) bad("a page paid while it was being closed was not refunded once: " + refundsFor(nedPay));
    await client()("api/billing", S.state.lastMinute);
    if (refundsFor(nedPay) !== 1) bad("a page paid while it was being closed was refunded more than once");
    // an ordinary member who deletes their account is not refunded (the terms of use): Stripe's messages about
    // the membership ending change nothing
    const evePay = S.state.invoices[eveSub.latest_invoice].pi;
    await client()("api/billing", S.change(eveSub.id)); await client()("api/billing", S.end(eveSession.customer));
    if (refundsFor(evePay) !== 0) bad("a member who used their membership and then deleted their account was refunded");
    // the same, told through Stripe's other message and with Stripe's newer invoices, which do not name their payment
    S.state.newInvoices = true;
    const ida = await lateFor("ida@example.test");
    if ((await client()("api/billing", S.change(ida.sub.id))).status !== 200 || ida.sub.status !== "canceled" || refundsFor(S.state.invoices[ida.sub.latest_invoice].pi) !== 1) bad("a membership with no account, told by a subscription message with newer invoices, was not cancelled and refunded once");
    S.state.newInvoices = false;
    // never touched: subscriptions this copy of HyMeta did not start (something else sold on the same Stripe account,
    // or another copy of the site with its own database), and a real member's subscription
    const stranger = (id, metadata) => { const inv = { id: "in_" + id, amount_paid: 999, pi: "pi_" + id }; S.state.invoices[inv.id] = inv; return (S.state.subs[id] = { id, customer: "cus_" + id, status: "active", latest_invoice: inv.id, metadata, items: { data: [{ price: { lookup_key: "hymeta_yearly", recurring: { interval: "year" } } }] } }); };
    const other = stranger("sub_other_product", {}), copy = stranger("sub_other_copy", { hymeta_db: "another-database" });
    for (const x of [other, copy]) if ((await client()("api/billing", S.change(x.id))).status !== 200 || x.status !== "active" || refundsFor("pi_" + x.id)) bad("a subscription HyMeta did not start was cancelled or refunded: " + x.id);

    // ----- deleting cancels every subscription on the customer, whatever state it is in -----
    const ivy = await signUp("ivy@example.test", "Ivy Player"), ivySession = await sessionOf(ivy, "month");
    await client()("api/billing", S.pay(ivySession.id));
    const more = (id, status) => (S.state.subs[id] = { id, customer: ivySession.customer, status, metadata: {}, items: { data: [] } });
    const extra = [more("sub_ivy_second", "active"), more("sub_ivy_pastdue", "past_due"), more("sub_ivy_paused", "paused"), more("sub_ivy_unpaid", "unpaid")], old = more("sub_ivy_old", "canceled");
    const before2 = S.state.calls.length;
    if ((await ivy("api/account", { op: "delete" })).status !== 200) bad("deleting an account with several subscriptions failed");
    for (const x of subsOf(ivySession.customer)) if (x.status !== "canceled") bad("deleting the account left a subscription running: " + x.id + " " + x.status);
    for (const x of extra) if (!S.state.calls.slice(before2).includes("DELETE /subscriptions/" + x.id)) bad("a second subscription on the same customer was not cancelled: " + x.id);
    if (S.state.calls.slice(before2).includes("DELETE /subscriptions/" + old.id)) bad("a subscription that had already ended was cancelled again");
    // a member whose payment failed: HyMeta holds no subscription id for them any more, yet Stripe is still billing
    const jon = await signUp("jon@example.test", "Jon Player"), jonSession = await sessionOf(jon, "month");
    await client()("api/billing", S.pay(jonSession.id));
    const jonSub = subsOf(jonSession.customer)[0];
    await client()("api/billing", S.change(jonSub.id, "past_due"));
    if ((await tier(jon)) !== "free") bad("a failed payment did not switch membership off");
    if ((await jon("api/account", { op: "delete" })).status !== 200 || jonSub.status !== "canceled") bad("deleting an account whose payment had failed left its subscription in Stripe: " + jonSub.status);

    // ----- the email service is down when the welcome email is due: membership still switches on, and the email follows later -----
    const kit = await signUp("kit@example.test", "Kit Player"), kitPaid = S.pay((await sessionOf(kit, "year")).id);
    server.mail.refuse = true; mark = errors.length;
    const kitDone = await client()("api/billing", kitPaid);
    if (kitDone.status !== 200 || (await tier(kit)) !== "member") bad("the welcome email failing blocked Stripe's message or the membership: " + kitDone.status);
    if (server.outbox.some((m) => m.to === "kit@example.test")) bad("a welcome email was counted as sent although the email service refused it");
    if (!errors.slice(mark).some((e) => /welcome email not sent/.test(e))) bad("a welcome email that failed was not logged");
    const daily = () => fetch(server.url + "api/mail").then((r) => r.json());
    await daily(); // still down: nothing sent, still waiting
    server.mail.refuse = false;
    const kitMail = () => server.outbox.filter((m) => m.to === "kit@example.test");
    const ran = await daily();
    if (kitMail().length !== 1 || !kitMail()[0].text.includes("$24.99 every year")) bad("the daily email run did not send the welcome email that had failed: sent " + kitMail().length + ", run said " + JSON.stringify(ran));
    await daily(); await client()("api/billing", kitPaid);
    if (kitMail().length !== 1) bad("the welcome email was sent more than once: " + kitMail().length);
    // a welcome that failed for a member who has since left is dropped, not sent
    const lee = await signUp("lee@example.test", "Lee Player"), leePaid = S.pay((await sessionOf(lee, "month")).id);
    server.mail.refuse = true; await client()("api/billing", leePaid); server.mail.refuse = false;
    await lee("api/account", { op: "delete" }); await daily(); await daily();
    if (server.outbox.some((m) => m.to === "lee@example.test")) bad("a welcome email was sent to an account that had been deleted");
    // a welcome that failed for a member who has since cancelled (the membership ends with the time paid for) is dropped too
    const kay = await signUp("kay@example.test", "Kay Player"), kaySession = await sessionOf(kay, "month"), kayPaid = S.pay(kaySession.id);
    server.mail.refuse = true; await client()("api/billing", kayPaid); server.mail.refuse = false;
    subsOf(kaySession.customer)[0].cancel_at_period_end = true;
    await daily(); await daily();
    if (server.outbox.some((m) => m.to === "kay@example.test")) bad("a welcome email was sent to a member who had already cancelled");

    // ----- two checkouts started at the same moment (two tabs or devices): one Stripe customer is kept, and both pages use it -----
    const oda = await signUp("oda@example.test", "Oda Player");
    S.state.slowCustomers = true;
    const both = await Promise.all([sessionOf(oda, "month"), sessionOf(oda, "year")]);
    delete S.state.slowCustomers;
    if (!both[0].customer || both[0].customer !== both[1].customer) bad("two checkouts at once were given different Stripe customers: " + both.map((x) => x.customer).join(", "));
    await client()("api/billing", S.pay(both[0].id));
    if ((await tier(oda)) !== "member" || subsOf(both[0].customer)[0].status !== "active" || refundsFor(S.state.invoices[subsOf(both[0].customer)[0].latest_invoice].pi) !== 0) bad("paying on one of two pages opened at once did not make a member, or was cancelled or refunded");
    // a page whose customer is not the one saved on the account (opened before this fix, or by an older copy):
    // the page names the account, so the account takes the customer and the member is never cancelled or refunded.
    // Told first by the subscription message, then by the checkout message
    for (const first of ["subscription", "checkout"]) {
      const who = await signUp(first + "-first@example.test", "Two Tabs"), page = await sessionOf(who, "year");
      page.customer = "cus_other_tab_" + first; // the customer the other tab made, which was not the one saved
      const paid = S.pay(page.id), sub = subsOf(page.customer)[0];
      if (first === "subscription") await client()("api/billing", S.change(sub.id));
      const told = await client()("api/billing", paid);
      await client()("api/billing", S.change(sub.id));
      if (told.status !== 200 || (await tier(who)) !== "member" || sub.status !== "active" || refundsFor(S.state.invoices[sub.latest_invoice].pi) !== 0) bad("a member who paid on a page with another Stripe customer was not made a member, or was cancelled or refunded (" + first + " message first): " + sub.status);
    }

    // ----- refunds are only for a payment made minutes ago, for an account that was already gone -----
    // a member whose payment arrived, who then deletes within minutes: Stripe repeating its message refunds nothing
    const pam = await signUp("pam@example.test", "Pam Player"), pamSession = await sessionOf(pam, "month"), pamPaid = S.pay(pamSession.id);
    await client()("api/billing", pamPaid);
    if ((await tier(pam)) !== "member") bad("Pam's payment did not make her a member");
    await pam("api/account", { op: "delete" });
    const pamSub = subsOf(pamSession.customer)[0];
    await client()("api/billing", pamPaid); await client()("api/billing", S.change(pamSub.id));
    if (refundsFor(S.state.invoices[pamSub.latest_invoice].pi) !== 0) bad("a member who had their membership and then deleted was refunded when Stripe repeated its message");
    // a payment from long ago with no account (a late or repeated message): cancelled, never refunded
    const quin = await lateFor("quin@example.test");
    quin.sub.created -= 2 * 3600;
    if ((await client()("api/billing", quin.ev)).status !== 200 || quin.sub.status !== "canceled") bad("an old membership with no account was left running: " + quin.sub.status);
    await client()("api/billing", quin.ev);
    if (refundsFor(S.state.invoices[quin.sub.latest_invoice].pi) !== 0) bad("a payment made hours ago was refunded when its message came late");
    const olds = await signUp("olds@example.test", "Old Member"), oldsSession = await sessionOf(olds, "year"), oldsPaid = S.pay(oldsSession.id), oldsSub = subsOf(oldsSession.customer)[0];
    oldsSub.created -= 2 * 3600; await client()("api/billing", S.change(oldsSub.id, "past_due")); // membership lapsed, so the account no longer holds its id
    await olds("api/account", { op: "delete" }); await client()("api/billing", oldsPaid);
    if (refundsFor(S.state.invoices[oldsSub.latest_invoice].pi) !== 0) bad("a long-standing member who deleted their account was refunded by a late checkout message");

    // ----- the note is written before Stripe is asked to cancel, so a message Stripe sends at once is not missed -----
    const ray = await signUp("ray@example.test", "Ray Player"), raySession = await sessionOf(ray, "year");
    S.state.paidWhileClosing = raySession.id;
    S.state.onCancel = async (sub) => { delete S.state.onCancel; await client()("api/billing", S.change(sub.id)); }; // Stripe's only message about it, sent while the cancel is still under way
    if ((await ray("api/account", { op: "delete" })).status !== 200) bad("deleting an account while Stripe's message arrived failed");
    delete S.state.paidWhileClosing; delete S.state.onCancel;
    const raySub = subsOf(raySession.customer)[0];
    if (refundsFor(S.state.invoices[raySub.latest_invoice].pi) !== 1) bad("Stripe's message arriving while the cancel was under way was missed, so the payment was not refunded: " + refundsFor(S.state.invoices[raySub.latest_invoice].pi));
    // and when Stripe then refuses to cancel, the account stays and the note is taken back: the member is not refunded later
    const sal = await signUp("sal@example.test", "Sal Player"), salSession = await sessionOf(sal, "month"), salPaid = S.pay(salSession.id), salSub = subsOf(salSession.customer)[0];
    S.state.fail.cancel = true;
    if ((await sal("api/account", { op: "delete" })).status === 200) bad("the account was deleted although Stripe refused to cancel");
    S.state.fail.cancel = false;
    await client()("api/billing", salPaid);
    if ((await tier(sal)) !== "member" || salSub.status !== "active" || refundsFor(S.state.invoices[salSub.latest_invoice].pi) !== 0) bad("after a delete that failed, the member who stayed was cancelled or refunded: " + salSub.status);

    // ----- newer invoices list a try at paying that failed before the one that went through: only the paid one is refunded -----
    if (refundsFor(S.state.invoices[ida.sub.latest_invoice].pi + "_failed") !== 0 || S.state.refunds.some((r) => /_failed$/.test(r.payment_intent))) bad("a payment that never went through was refunded");

    // ----- while an account is being deleted, its notes change nothing until the account is really gone -----
    // a second page paid minutes ago (a "retry" note): Stripe's message about it arrives mid-delete, then Stripe
    // refuses a cancel, so the account stays. That payment must not have been cancelled or refunded.
    const uma = await signUp("uma@example.test", "Uma Player"), umaA = await sessionOf(uma, "month"), umaB = await sessionOf(uma, "year");
    await client()("api/billing", S.pay(umaA.id));
    const umaBPaid = S.pay(umaB.id), umaSubA = subsOf(umaA.customer).find((x) => x.status === "active"), umaSubB = subsOf(umaA.customer).find((x) => x !== umaSubA);
    S.state.beforeCancel = async () => { await client()("api/billing", S.change(umaSubB.id)); S.state.fail.cancel = true; };
    if ((await uma("api/account", { op: "delete" })).status === 200) bad("the account was deleted although Stripe refused a cancel");
    S.state.fail.cancel = false; delete S.state.beforeCancel;
    if (!(await uma("api/account")).data.user || umaSubB.status !== "active" || refundsFor(S.state.invoices[umaSubB.latest_invoice].pi) !== 0) bad("a message during a delete that then failed cancelled or refunded the payment of an account that stayed: " + umaSubB.status + ", refunds " + refundsFor(S.state.invoices[umaSubB.latest_invoice].pi));
    // a live member's own update arriving mid-delete (a "done" note) is applied, not skipped: here a failed payment
    const wes = await signUp("wes@example.test", "Wes Player"), wesSession = await sessionOf(wes, "month");
    await client()("api/billing", S.pay(wesSession.id));
    S.state.beforeCancel = async (x) => { x.status = "past_due"; await client()("api/billing", S.change(x.id)); S.state.fail.cancel = true; };
    if ((await wes("api/account", { op: "delete" })).status === 200) bad("Wes's account was deleted although Stripe refused to cancel");
    S.state.fail.cancel = false; delete S.state.beforeCancel;
    if ((await tier(wes)) !== "free") bad("a live member's update that arrived during a delete was skipped, so their membership status went stale");

    // ----- two pages paid for one account (two tabs): the earliest is kept, the newer is cancelled and refunded -----
    const vic = await signUp("vic@example.test", "Vic Player"), vicA = await sessionOf(vic, "month"), vicB = await sessionOf(vic, "year");
    const vicAPaid = S.pay(vicA.id), vicBPaid = S.pay(vicB.id), vicSubs = subsOf(vicA.customer), vicFirst = vicSubs[0], vicSecond = vicSubs[1];
    vicSecond.created += 5;
    mark = errors.length; await client()("api/billing", vicAPaid); // both pages are paid already, so this first message may catch it
    const vicDone = await client()("api/billing", vicBPaid); await client()("api/billing", vicBPaid);
    const vicRefunds = (x) => refundsFor(S.state.invoices[x.latest_invoice].pi);
    if (vicDone.status !== 200 || vicSecond.status !== "canceled" || vicRefunds(vicSecond) !== 1) bad("a second membership paid for the same account was not cancelled and refunded once: " + vicSecond.status + ", refunds " + vicRefunds(vicSecond));
    if (vicFirst.status !== "active" || vicRefunds(vicFirst) !== 0 || (await tier(vic)) !== "member") bad("cancelling the second membership touched the first, or left the account without its membership");
    if (!errors.slice(mark).some((e) => /second membership/.test(e) && e.includes(vicSecond.id))) bad("cancelling a second membership on one account was not logged");
    // the cancelled duplicate gets no welcome email: only the membership that was kept does
    if (server.outbox.filter((m) => m.to === "vic@example.test").length !== 1) bad("a membership cancelled as a duplicate was sent a welcome email: " + server.outbox.filter((m) => m.to === "vic@example.test").length);
    if (!S.state.calls.includes("DELETE /subscriptions/" + vicSecond.id) || S.state.calls.includes("DELETE /subscriptions/" + vicFirst.id)) bad("the wrong membership of the two was cancelled");
    // the stayed account from the failed delete above: its second page's message now arrives, and one is kept
    await client()("api/billing", umaBPaid);
    const umaKept = [umaSubA, umaSubB].filter((x) => x.status === "active"), umaDropped = [umaSubA, umaSubB].filter((x) => x.status === "canceled");
    if (umaKept.length !== 1 || umaDropped.length !== 1 || refundsFor(S.state.invoices[umaDropped[0].latest_invoice].pi) !== 1 || (await tier(uma)) !== "member") bad("of two memberships on the account that stayed, not exactly one was kept and the other refunded: " + umaSubA.status + " / " + umaSubB.status);
    // a tie (paid in the same second) goes by id alone, never by which one the account saved first, because that
    // changes while two messages race. Here the account saved the one whose id comes later.
    const zed = await signUp("zed@example.test", "Zed Player"), zedA = await sessionOf(zed, "month"), zedB = await sessionOf(zed, "year");
    await client()("api/billing", S.pay(zedA.id));
    S.state.n = Math.max(S.state.n, 999); // the second subscription's id now sorts first ("sub_1..." before "sub_9...")
    const zedBPaid = S.pay(zedB.id), [zedSubA, zedSubB] = [subsOf(zedA.customer)[0], subsOf(zedA.customer)[1]];
    zedSubB.created = zedSubA.created;
    if (!(zedSubB.id < zedSubA.id)) bad("test setup: the second subscription's id should sort first");
    await client()("api/billing", zedBPaid);
    if (zedSubB.status !== "active" || zedSubA.status !== "canceled") bad("a same-second tie was broken by the account's saved subscription instead of by id: " + zedSubA.status + " / " + zedSubB.status);
    // one being paid is kept ahead of an earlier one whose payment failed: the paid one is never refunded
    const pia = await signUp("pia@example.test", "Pia Player"), piaA = await sessionOf(pia, "month"), piaB = await sessionOf(pia, "year");
    S.pay(piaA.id); const piaBPaid = S.pay(piaB.id), [piaOld, piaNew] = [subsOf(piaA.customer)[0], subsOf(piaA.customer)[1]];
    piaOld.created -= 60; piaOld.status = "past_due"; S.state.invoices[piaOld.latest_invoice].amount_paid = 0; // its payment failed
    S.state.fail.refund = true; // Stripe would refuse to refund a payment that failed: it must not even be asked
    const piaTold = await client()("api/billing", piaBPaid);
    S.state.fail.refund = false;
    if (piaTold.status !== 200 || piaOld.status !== "canceled" || refundsFor(S.state.invoices[piaOld.latest_invoice].pi) !== 0) bad("a duplicate whose payment failed was sent for a refund instead of only being cancelled, so it was never cancelled: " + piaTold.status + ", " + piaOld.status);
    if (piaNew.status !== "active" || refundsFor(S.state.invoices[piaNew.latest_invoice].pi) !== 0 || piaOld.status !== "canceled" || (await tier(pia)) !== "member") bad("an earlier membership whose payment failed was kept, and the paid one cancelled or refunded: " + piaOld.status + " / " + piaNew.status);
    // a membership still billed (its last payment failed) cannot be paid for again
    const xen = await signUp("xen@example.test", "Xen Player"), xenSession = await sessionOf(xen, "month");
    await client()("api/billing", S.pay(xenSession.id));
    await client()("api/billing", S.change(subsOf(xenSession.customer)[0].id, "past_due"));
    const pages = S.state.calls.filter((c) => c === "POST /checkout/sessions").length, xenAgain = await xen("api/billing", { op: "checkout", plan: "year" });
    if (xenAgain.status !== 400 || !/You're already a member/.test(xenAgain.data.message || "") || S.state.calls.filter((c) => c === "POST /checkout/sessions").length !== pages) bad("an account whose membership is still billed was let through to pay again: " + xenAgain.status + " " + xenAgain.data.message);
    // membership comes from every running subscription: with two (left alone on a preview copy), ending one keeps the member
    delete process.env.HYMETA_AUTO_REFUND; process.env.VERCEL_ENV = "preview";
    const yan = await signUp("yan@example.test", "Yan Player"), yanA = await sessionOf(yan, "month"), yanB = await sessionOf(yan, "year");
    const yanAPaid = S.pay(yanA.id), yanBPaid = S.pay(yanB.id), yanSubs = subsOf(yanA.customer); mark = errors.length;
    await client()("api/billing", yanAPaid); await client()("api/billing", yanBPaid);
    if (yanSubs.some((x) => x.status !== "active") || !errors.slice(mark).some((e) => /two memberships/.test(e) && /not the live one/.test(e))) bad("a preview copy cancelled a second membership, or did not log leaving it alone");
    yanSubs[0].status = "canceled"; await client()("api/billing", S.change(yanSubs[0].id));
    if ((await tier(yan)) !== "member") bad("ending one of two running memberships made the member free while the other still charges");
    delete process.env.VERCEL_ENV; process.env.HYMETA_AUTO_REFUND = "1";

    // ----- cancelling and refunding on its own happens on the live site only, never on a preview copy -----
    delete process.env.HYMETA_AUTO_REFUND; process.env.VERCEL_ENV = "preview";
    const tess = await lateFor("tess@example.test"), tessPay = S.state.invoices[tess.sub.latest_invoice].pi; mark = errors.length;
    const onPreview = await client()("api/billing", tess.ev); await client()("api/billing", S.change(tess.sub.id));
    if (onPreview.status !== 200 || tess.sub.status !== "active" || refundsFor(tessPay) !== 0) bad("a copy of the site that is not the live one cancelled or refunded a membership: " + tess.sub.status + ", refunds " + refundsFor(tessPay));
    if (!errors.slice(mark).some((e) => /not the live one/.test(e) && e.includes(tess.sub.id))) bad("a preview copy leaving a membership alone was not logged");
    process.env.VERCEL_ENV = "production";
    await client()("api/billing", tess.ev);
    if (tess.sub.status !== "canceled" || refundsFor(tessPay) !== 1) bad("the live site did not cancel and refund a payment with no account: " + tess.sub.status + ", refunds " + refundsFor(tessPay));
    delete process.env.VERCEL_ENV; process.env.HYMETA_AUTO_REFUND = "1";
  }
  if ((await client()("api/billing", { op: "checkout", plan: "year" })).status !== 401) bad("checkout was open to a visitor who is not signed in to the site");
  server.close(); console.error = realError;
  console.log(problems.length ? problems.join("\n") : "BILLING OK");
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error = realError; console.error("FAILED", e); process.exit(1); });
