// Checks the account rules directly against a throwaway in-memory database.
// Run: node tests/accounts.test.js
process.env.HYMETA_LOCAL_DB = "1";
const a = require("../lib/accounts"), { query } = require("../lib/db");
(async () => {
  const problems = [], bad = (m) => problems.push(m);
  // the connection setting is found under any of the names a host may give it
  const { databaseUrl } = require("../lib/db"), url = "postgresql://u:p@host.example/db";
  for (const name of ["DATABASE_URL", "POSTGRES_URL", "STORAGE_DATABASE_URL", "HYMETA_POSTGRES_URL"]) {
    process.env[name] = url; if (databaseUrl() !== url) bad("connection setting named " + name + " was not found"); delete process.env[name];
  }
  process.env.DATABASE_URL = "not-a-database-address"; if (databaseUrl()) bad("a setting that is not a database address was accepted"); delete process.env.DATABASE_URL;
  if (databaseUrl()) bad("a database address was found when none was set");
  const refuses = async (label, fn, pattern) => { try { await fn(); bad(label + ": was allowed"); } catch (e) { if (e.code !== "invalid" || (pattern && !pattern.test(e.message))) bad(label + ": wrong refusal: " + e.message); } };
  const good = { email: "Kid@Example.test", password: "correct-horse-9", name: "Moss Goblin", over13: true };
  const cookie = await a.signUp(good), req = { headers: { cookie: cookie.split(";")[0] } };
  if (!/HttpOnly/.test(cookie) || !/Secure/.test(cookie) || !/SameSite=Lax/.test(cookie)) bad("the sign-in cookie is missing a safety setting: " + cookie.replace(/=[a-f0-9]+/, "=..."));
  const user = await a.currentUser(req);
  if (!user || user.email !== "kid@example.test" || user.tier !== "free") bad("a new account should be signed in, lower-cased and on the free tier");
  const row = (await query("select pass_hash from users"))[0], sess = (await query("select token_hash from sessions"))[0];
  if (!/^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/.test(row.pass_hash) || row.pass_hash.includes(good.password)) bad("the password is not stored as a salted hash");
  if (cookie.includes(sess.token_hash)) bad("the session is stored in a form that could be replayed from the database");
  await refuses("under 13", () => a.signUp({ ...good, email: "b@example.test", over13: false }), /13 and up/);
  await refuses("short password", () => a.signUp({ ...good, email: "c@example.test", password: "short" }), /8 characters/);
  await refuses("bad email", () => a.signUp({ ...good, email: "not-an-email" }), /email/);
  await refuses("same email twice", () => a.signUp({ ...good, email: "KID@example.test" }), /already/);
  await refuses("phone number as a name", () => a.signUp({ ...good, email: "d@example.test", name: "call 5551234567" }), /friendlier/);
  await refuses("rude name", () => a.signUp({ ...good, email: "e@example.test", name: "Sexy Beast" }), /friendlier/);
  await refuses("wrong password", () => a.signIn({ email: good.email, password: "correct-horse-8" }), /do not match/);
  await refuses("unknown email", () => a.signIn({ email: "nobody@example.test", password: good.password }), /do not match/);
  await a.keep(user, { list: "saved", id: "cozy-farmer", on: true }); await a.keep(user, { list: "saved", id: "cozy-farmer", on: true });
  await a.keep(user, { list: "savedMods", id: "cf123", on: true }); await a.keep(user, { list: "upnext", id: "cozy-farmer", on: true });
  await a.keep(user, { list: "savedMods", id: "cf123", on: false });
  const lists = await a.lists(user);
  if (JSON.stringify(lists) !== JSON.stringify({ saved: ["cozy-farmer"], savedMods: [], upnext: ["cozy-farmer"] })) bad("kept lists are wrong: " + JSON.stringify(lists));
  await refuses("unknown list", () => a.keep(user, { list: "tier", id: "member", on: true }));
  await refuses("the old stamp list", () => a.keep(user, { list: "stamps", id: "cozy-farmer", on: true })); // stamps were removed: nothing could show a playpack was really played
  await refuses("odd item id", () => a.keep(user, { list: "saved", id: "<script>", on: true }));
  const other = await a.signUp({ ...good, email: "other@example.test", name: "Other One" }), otherReq = { headers: { cookie: other.split(";")[0] } };
  if ((await a.lists(await a.currentUser(otherReq))).saved.length) bad("one member can see another member's saved items");
  await a.signOut(req);
  if (await a.currentUser(req)) bad("signing out left the session working");
  const again = await a.signIn({ email: good.email, password: good.password }), req2 = { headers: { cookie: again.split(";")[0] } };
  await a.deleteAccount(await a.currentUser(req2));
  if (await a.currentUser(req2)) bad("a deleted account is still signed in");
  if ((await query("select 1 from kept where list = 'upnext'")).length) bad("a deleted account left its saved items behind");
  await refuses("deleted account signing in", () => a.signIn({ email: good.email, password: good.password }), /do not match/);
  if (!(await a.currentUser(otherReq))) bad("deleting one account signed out a different member");
  // changing a password: the current one must match, the new one must be strong enough, and only this device stays signed in
  if (typeof a.changePassword !== "function") bad("there is no way to change a password");
  else {
    const pw = { email: "changer@example.test", password: "old-password-1", name: "Pass Changer", over13: true };
    const here = { headers: { cookie: (await a.signUp(pw)).split(";")[0] } }, there = { headers: { cookie: (await a.signIn(pw)).split(";")[0] } };
    const me = await a.currentUser(here), hashOf = async () => (await query("select pass_hash from users where id = $1", [me.id]))[0].pass_hash, before = await hashOf();
    await refuses("change with the wrong current password", () => a.changePassword(here, { current: "not-it-at-all", password: "new-password-2" }), /^That is not your current password\.$/);
    await refuses("change to a weak new password", () => a.changePassword(here, { current: pw.password, password: "short" }), /^That new password is too short\./);
    if ((await hashOf()) !== before) bad("a refused password change still changed the password");
    if (!(await a.currentUser(there))) bad("a refused password change signed out another device");
    const oldToken = here.headers.cookie, fresh = await a.changePassword(here, { current: pw.password, password: "new-password-2" });
    const after = await hashOf();
    // the device that changed it gets a fresh session; the old token stops working
    if (typeof fresh !== "string" || !/^hymeta_session=[a-f0-9]{64};/.test(fresh) || fresh.split(";")[0] === oldToken) bad("a password change did not give this device a fresh session");
    else { here.headers.cookie = fresh.split(";")[0]; if (await a.currentUser({ headers: { cookie: oldToken } })) bad("the old session still works after a password change"); }
    if (after === before || !/^scrypt\$/.test(after) || after.includes("new-password-2")) bad("a password change did not store a new salted hash");
    if (!(await a.currentUser(here))) bad("changing the password signed out the device that changed it");
    if (await a.currentUser(there)) bad("changing the password left another device signed in");
    await refuses("signing in with the old password after a change", () => a.signIn(pw), /do not match/);
    await a.signIn({ ...pw, password: "new-password-2" });
    if (!(await a.currentUser(otherReq))) bad("one member changing their password signed out a different member");
    // five wrong current passwords sign that device out
    const tryReq = { headers: { cookie: (await a.signIn({ ...pw, password: "new-password-2" })).split(";")[0] } };
    for (let i = 1; i <= 4; i++) await refuses("wrong current password, try " + i, () => a.changePassword(tryReq, { current: "guess-" + i + "-xyz", password: "new-password-3" }), /not your current password/);
    if (!(await a.currentUser(tryReq))) bad("four wrong tries already signed the device out");
    let fifth = ""; try { await a.changePassword(tryReq, { current: "guess-5-xyz", password: "new-password-3" }); } catch (e) { fifth = e.message; }
    if (fifth !== "Too many tries. Sign in again.") bad("the fifth wrong current password did not say \"Too many tries. Sign in again.\" (" + fifth + ")");
    if (await a.currentUser(tryReq)) bad("five wrong current passwords left the device signed in");
    let after6 = ""; try { await a.changePassword(tryReq, { current: "new-password-2", password: "new-password-3" }); } catch (e) { after6 = e.code; }
    if (after6 !== "signedout") bad("after too many tries the right password still changed it (" + after6 + ")");
    if (!(await a.currentUser(here))) bad("too many tries on one device signed out a different device");
    // guesses sent all at once share the same five tries: at most five password checks, and no change
    const burstReq = { headers: { cookie: (await a.signIn({ ...pw, password: "new-password-2" })).split(";")[0] } };
    const nodeCrypto = require("crypto"), realScrypt = nodeCrypto.scrypt; let checks = 0;
    nodeCrypto.scrypt = (...args) => { checks++; return realScrypt(...args); };
    const burst = Array.from({ length: 20 }, (_, i) => ({ current: "burst-guess-" + i, password: "stolen-password-9" })).concat([{ current: "new-password-2", password: "stolen-password-9" }]);
    const results = await Promise.allSettled(burst.map((b) => a.changePassword(burstReq, b)));
    nodeCrypto.scrypt = realScrypt;
    if (checks > 5) bad("20 guesses sent at once got " + checks + " password checks, not at most 5");
    if (results.some((r) => r.status === "fulfilled")) bad("a burst of guesses sent at once changed the password");
    if (await a.currentUser(burstReq)) bad("a burst of guesses left the device signed in");
    await a.signIn({ ...pw, password: "new-password-2" }).catch(() => bad("a burst of guesses changed the password"));
  }
  console.log(problems.length ? problems.join("\n") : "ACCOUNTS OK");
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error("FAILED", e); process.exit(1); });
