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
  const good = { email: "Kid@Example.test", password: "correct-horse-9", name: "Moss Goblin", birthMonth: 1, birthYear: 1990 };
  const cookie = await a.signUp(good), req = { headers: { cookie: cookie.split(";")[0] } };
  if (!/HttpOnly/.test(cookie) || !/Secure/.test(cookie) || !/SameSite=Lax/.test(cookie)) bad("the sign-in cookie is missing a safety setting: " + cookie.replace(/=[a-f0-9]+/, "=..."));
  const user = await a.currentUser(req);
  if (!user || user.email !== "kid@example.test" || user.tier !== "free") bad("a new account should be signed in, lower-cased and on the free tier");
  const row = (await query("select pass_hash from users"))[0], sess = (await query("select token_hash from sessions"))[0];
  if (!/^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/.test(row.pass_hash) || row.pass_hash.includes(good.password)) bad("the password is not stored as a salted hash");
  if (cookie.includes(sess.token_hash)) bad("the session is stored in a form that could be replayed from the database");
  // ----- the age question: birth month and year, worked out on the server, never stored -----
  const now = new Date(), Y = now.getUTCFullYear(), M = now.getUTCMonth() + 1;
  const ago = (years, months) => { const t = Y * 12 + (M - 1) - years * 12 - months; return { birthMonth: (t % 12) + 1, birthYear: Math.floor(t / 12) }; };
  const young = async (label, birth) => {
    const before = (await query("select count(*)::int as n from users"))[0].n;
    try { await a.signUp({ ...good, email: "young@example.test", ...birth }); bad(label + ": an account was made"); }
    catch (e) { if (e.code !== "young" || /\d/.test(e.message)) bad(label + ": wrong refusal, or it names an age: " + e.message); }
    if ((await query("select count(*)::int as n from users"))[0].n !== before) bad(label + ": something was stored");
  };
  await young("twelve years old", ago(12, 0));
  await young("a baby", ago(0, 1));
  await young("born this month thirteen years ago, birthday maybe still to come", ago(13, 0));
  if (!a.oldEnough(ago(13, 1).birthMonth, ago(13, 1).birthYear)) bad("someone who turned 13 last month was refused");
  if (!a.oldEnough(12, 2012, new Date(Date.UTC(2026, 0, 15))) || a.oldEnough(1, 2013, new Date(Date.UTC(2026, 0, 15)))) bad("the age is worked out wrongly across the turn of the year");
  await refuses("no birth month or year", () => a.signUp({ ...good, email: "b@example.test", birthMonth: undefined, birthYear: undefined }), /month and year/);
  await refuses("the old tick box alone", () => a.signUp({ ...good, email: "b@example.test", birthMonth: undefined, birthYear: undefined, over13: true }), /month and year/);
  await refuses("a made-up month", () => a.signUp({ ...good, email: "b@example.test", birthMonth: 13, birthYear: 1990 }), /month and year/);
  const cols = (await query("select column_name from information_schema.columns where table_name = 'users'")).map((r) => r.column_name);
  if (cols.some((c) => /birth|dob|month|year|age$/.test(c))) bad("the database has a place for a birth date: " + cols.join(", "));
  if ((await query("select over13 from users where email = 'kid@example.test'"))[0].over13 !== true) bad("the account does not record that its owner is over 13");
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
  // ----- the site route: a device turned away by the age question is turned away again straight after -----
  process.env.SITE_PASSWORD = "gate-pass-1";
  const gate = require("../lib/gate").cookie().split(";")[0], handler = require("../api/account");
  const call = (body, cookie) => new Promise((done) => {
    const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(text) { done({ status: this.statusCode, data: JSON.parse(text), headers: this.headers }); } };
    handler({ method: "POST", url: "/api/account", body, headers: { "content-type": "application/json", cookie: [gate, cookie].filter(Boolean).join("; ") } }, res);
  });
  const kidForm = { op: "signup", email: "tryagain@example.test", password: "correct-horse-9", name: "Try Again" };
  const first = await call({ ...kidForm, ...ago(10, 0) });
  const note = String(first.headers["Set-Cookie"] || "");
  if (first.status !== 403 || !/^hymeta_agecheck=1;/.test(note) || /\d{4}/.test(note.split(";")[0])) bad("an under-13 sign-up should be refused and leave a note on the device (no birth date): " + first.status + " " + note);
  const retry = await call({ ...kidForm, birthMonth: 1, birthYear: 1990 }, note.split(";")[0]);
  if (retry.status !== 403 || retry.data.error !== "young") bad("trying again straight away with an older birth year was allowed: " + JSON.stringify(retry.data));
  if ((await query("select 1 from users where email = 'tryagain@example.test'")).length) bad("an account was stored for a device that was turned away");
  const fine = await call({ ...kidForm, email: "grownup@example.test", birthMonth: 1, birthYear: 1990 });
  if (fine.status !== 200) bad("an adult on another device was refused: " + JSON.stringify(fine.data));
  console.log(problems.length ? problems.join("\n") : "ACCOUNTS OK");
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error("FAILED", e); process.exit(1); });
