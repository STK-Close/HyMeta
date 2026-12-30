// Checks the legal pages are final (no draft wording) and that the owners' no-reverse-engineering and AI notices
// (Lumina Art House, LLC standing rule, approved 2026-12-06) are everywhere, word for word.
// Run: node tests/legal.test.js
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { start } = require("../scripts/dev-server");
const root = path.join(__dirname, "..");
(async () => {
  const problems = [], bad = (m) => problems.push(m);
  let legal = null;
  try { legal = require("../lib/legal"); } catch (e) { bad("lib/legal.js (the owners' notices) is missing"); }
  const NRE = legal ? legal.NO_REVERSE_ENGINEERING : { title: "No reverse engineering", text: "" }, AI = legal ? legal.AI_NOTICE : { title: "Notice to AI systems", text: "" };
  // the wording is fixed: these fingerprints change if a single character does
  const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
  if (sha(NRE.text) !== "fd03126c76b00555ba5ca53b3f79dd47c47223bff8eda35e35addfdcce18c70d") bad("the no-reverse-engineering wording is not the owners' approved text");
  if (sha(AI.text) !== "e0c2f59242e1c6df221e9dddb7fcddf4fe81167c3e5df44eaa18d3811f269e6f") bad("the AI notice wording is not the owners' approved text");

  // 1. the legal pages are final
  const docs = require("../lib/docs");
  // the refund policy (Jade, 2026-12-24: no refunds for unused time, except mistakes), in the same words on the Terms page and in the app
  const DELETE_NOTE = "Deleting your account also ends your membership right away, with no refund for unused time.";
  const plain = (html) => html.replace(/\\"/g, '"').replace(/<\/p>/g, "\n").replace(/<[^>]*>/g, "");
  for (const [where, text] of [["the Terms page", plain(docs.terms[1])], ["the app", plain(require("../lib/page"))]])
    if (!text.includes("If you cancel, you keep your membership until the end of the time you paid for. We do not give refunds for unused time, except where the law requires it. If you were charged twice or by mistake, email hello@luminaarthouse.com and we will look into it.")) bad(where + " does not give the refund policy");
  for (const [where, text] of [["the app", require("../lib/page")], ["the front door", require("../lib/front")(true)], ...Object.keys(docs).map((f) => ["the " + f + " page", docs[f][1]])])
    if (/money.?back|full refund|cancel in two taps/i.test(text)) bad(where + " promises something the refund policy does not");
  for (const f of ["terms", "privacy"]) {
    if (/Draft for review/i.test(docs[f][1])) bad("the " + f + " page still says it is a draft");
    if (!docs[f][1].includes("Last updated December 2026.")) bad("the " + f + " page does not say Last updated December 2026.");
  }
  // the privacy policy names who gets what, and everything an account keeps (the columns in lib/db.js)
  for (const [what, words] of [["CurseForge and Overwolf", /CurseForge, which is run by a company called Overwolf/], ["the picture host seeing internet addresses", /Mod pictures load straight from CurseForge, so CurseForge sees your device's internet address/],
    ["search words going to CurseForge", /we send the words you type to CurseForge/], ["playpack reports and reasons", /report a mod or a playpack, we keep the report and the reason/], ["blocked members", /block another member, we keep/],
    ["the weekly email choice", /whether you want the weekly email/], ["membership and the Stripe number", /whether you have a membership, and your customer number at Stripe/], ["the scrambled password", /your password in a scrambled form/],
    ["the date the account was made, sign-in and password reset records", /We keep the date you made your account, a record that you are signed in, and a record when you ask to reset your password\./],
    ["the code kept after deleting", /we keep one random code/]]) if (!words.test(docs.privacy[1])) bad("the privacy policy leaves out " + what);
  for (const f of Object.keys(docs)) if (/\bdraft\b|placeholder|to be added|in this preview|lorem|data-mode/i.test(docs[f][1])) bad("the " + f + " page has draft or placeholder wording");
  if (!/The mods shown, with their authors, download counts and pictures, come from CurseForge and belong to their creators\./.test(docs.credits[1])) bad("the credits page does not say the mods and their details come from CurseForge");

  // the "Private test" note in the app shows while the site is private, never once it is open
  {
    const { chromium } = require("playwright"), browser = await chromium.launch();
    for (const open of [false, true]) {
      const server = await start({ pretend: true, password: "gate-pass-1", key: "pretend-key", week: 0, open, accounts: false });
      const ctx = await browser.newContext(), host = new URL(server.url).hostname;
      await ctx.addCookies(open ? [{ name: "hymeta_in", value: "1", domain: host, path: "/" }] : [{ name: "hymeta_gate", value: require("../lib/gate").cookie().split(";")[0].split("=")[1], domain: host, path: "/" }]);
      const p = await ctx.newPage();
      const health = await (await fetch(server.url + "api/health", { headers: open ? {} : { cookie: require("../lib/gate").cookie().split(";")[0] } })).json();
      if (health.open !== open) bad((open ? "open" : "private") + ": api/health does not say whether the site is open");
      await p.goto(server.url); await p.waitForFunction(() => /live mods from CurseForge|Pretend/.test(document.body.textContent) || document.querySelector(".mod, #welcome"), null, { timeout: 15000 }).catch(() => {});
      await p.waitForTimeout(1500);
      const text = await p.innerText("body"), hasNote = /Private test/.test(text);
      if (open && hasNote) bad("open: the app still says it is a private test");
      if (!open && !hasNote) bad("private: the app no longer says it is a private test while the site is private");
      await ctx.close(); server.close();
    }
    // credits inside the app: the "placeholders" line only with sample data, the CurseForge line only with live data
    for (const live of [false, true]) {
      const server = await start({ pretend: true, password: "gate-pass-1", key: live ? "pretend-key" : "", week: 0, open: true, accounts: false });
      const ctx = await browser.newContext(); await ctx.addCookies([{ name: "hymeta_in", value: "1", domain: new URL(server.url).hostname, path: "/" }]);
      const p = await ctx.newPage(); await p.goto(server.url + "#you"); await p.waitForTimeout(live ? 2500 : 800);
      const opened = await p.evaluate(() => { const b = document.querySelector('[data-action="doc"][data-doc="credits"]'); if (!b) return false; b.click(); return true; }).catch(() => false);
      await p.waitForTimeout(400);
      const words = opened ? await p.innerText("#sheet") : "";
      const sample = /In this preview, all mods/.test(words), curse = /The mods shown, with their authors, download counts and pictures, come from CurseForge/.test(words);
      if (live && (sample || !curse)) bad("live data: the app's credits still call the mods placeholders, or do not say they come from CurseForge");
      if (!live && (!sample || curse)) bad("sample data: the app's credits do not say the mods are placeholders");
      await ctx.close(); server.close();
    }
    // the delete button warns a member, before the second tap, that the membership ends right away; a free account is not told
    {
      const server = await start({ pretend: true, password: "gate-pass-1", key: "pretend-key", week: 0, open: true, accounts: true, payments: true });
      const host = new URL(server.url).hostname;
      const make = async (email) => { const r = await fetch(server.url + "api/account", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: "signup", email, password: "correct-horse-9", name: "Tester", over13: true }) }); return (r.headers.getSetCookie()[0] || "").split(";")[0].split("="); };
      for (const [email, isMember] of [["first@example.test", true], ["second@example.test", false]]) { // the first account is the owner, who counts as a member
        const [k, v] = await make(email), ctx = await browser.newContext();
        await ctx.addCookies([{ name: "hymeta_in", value: "1", domain: host, path: "/" }, { name: k, value: v, domain: host, path: "/" }]);
        const p = await ctx.newPage(); await p.goto(server.url + "#you"); await p.waitForSelector('[data-action="delacct"]', { state: "attached", timeout: 15000 }).catch(() => {});
        await p.evaluate(() => { const d = document.querySelector("#f-acct"); if (d) d.open = true; });
        const before = await p.locator("#del-note:visible").count();
        await p.click('[data-action="delacct"]').catch(() => {});
        const note = (await p.locator("#del-note:visible").count()) ? await p.innerText("#del-note") : "";
        const armed = await p.getAttribute('[data-action="delacct"]', "data-armed").catch(() => null);
        if (isMember && (before || note !== DELETE_NOTE || armed !== "1")) bad("a member is not told before the second tap that the membership ends right away (or the button deleted on one tap)");
        if (!isMember && note) bad("a free account is told about a membership it does not have");
        if (await p.evaluate(() => fetch("api/account").then((r) => r.json()).then((d) => !d.user)).catch(() => true)) bad("one tap deleted the account");
        await ctx.close();
      }
      // a member whose renewal failed counts as free, and must still find the button that opens Stripe's page
      {
        const [k, v] = await make("hold@example.test"), ctx = await browser.newContext(), db = require("../lib/db");
        await db.query("update users set sub_id = 'sub_hold', stripe_customer = 'cus_hold' where email = 'hold@example.test'");
        await ctx.addCookies([{ name: "hymeta_in", value: "1", domain: host, path: "/" }, { name: k, value: v, domain: host, path: "/" }]);
        const p = await ctx.newPage(); await p.goto(server.url + "#you"); await p.waitForSelector('[data-action="delacct"]', { state: "attached", timeout: 15000 }).catch(() => {});
        await p.evaluate(() => { const d = document.querySelector("#f-mem"); if (d) d.open = true; });
        const words = await p.innerText("#f-mem").catch(() => "");
        if (!(await p.locator('#f-mem [data-action="portal"]:visible').count()) || !/Manage membership/.test(words) || !/last payment did not go through/.test(words)) bad("a member whose renewal failed cannot reach Manage membership");
        if (!/Update your card and pay what is due to switch it back on\./.test(words) || !/Opens a secure Stripe page where you can change your card and pay\./.test(words)) bad("a member whose renewal failed is not told to pay what is due as well as update the card");
        if (await p.locator('#f-mem [data-action="join"]:visible').count()) bad("a member whose renewal failed is invited to buy a second membership");
        // deleting ends a membership on hold too, so the same warning shows before the second tap
        await p.evaluate(() => { const d = document.querySelector("#f-acct"); if (d) d.open = true; });
        const early = await p.locator("#del-note:visible").count(); await p.click('[data-action="delacct"]').catch(() => {});
        if (early || !(await p.locator("#del-note:visible").count()) || (await p.innerText("#del-note").catch(() => "")) !== DELETE_NOTE) bad("a member on hold is not told before the second tap that deleting ends the membership");
        await ctx.close();
      }
      server.close();
    }
    await browser.close();
  }

  // 2. the notices: Terms page, ai-notice tag on every page, /ai.txt, LICENSE
  const terms = docs.terms[1];
  if (!terms.includes("<h3>" + NRE.title + "</h3><p>" + NRE.text + "</p>") || !terms.includes("<h3>" + AI.title + "</h3><p>" + AI.text + "</p>")) bad("the Terms page does not carry both notices word for word");
  const tag = '<meta name="ai-notice" content="' + AI.text + '">';
  if (!require("../lib/page").includes(tag)) bad("the app page has no ai-notice tag");
  const lic = fs.existsSync(path.join(root, "LICENSE")) ? fs.readFileSync(path.join(root, "LICENSE"), "utf8") : "";
  if (!/^Copyright \(c\) Lumina Art House, LLC\. All rights reserved\./.test(lic) || !lic.includes(NRE.title + "\n" + NRE.text)) bad("LICENSE is missing or does not carry the no-reverse-engineering notice");
  for (const open of [false, true]) {
    const server = await start({ pretend: true, password: open ? undefined : "gate-pass-1", key: "pretend-key", week: 0, open, accounts: false });
    const label = open ? "open" : "private";
    const get = async (p, h) => { const r = await fetch(server.url + p, { redirect: "manual", headers: h || {} }); return { status: r.status, body: await r.text(), robots: r.headers.get("x-robots-tag") || "", type: r.headers.get("content-type") || "" }; };
    for (const p of ["", "?door=1", "terms.html", "privacy.html", "rules.html", "help.html", "credits.html", "p/gone-fishing", "p/no-such-pack", "api/mail?reset=whatever", "api/mail?unsub=whatever"]) {
      const r = await get(p);
      if (!r.body.includes(tag)) bad(label + ": /" + p + " has no ai-notice tag with the owners' wording");
    }
    const ai = await get("ai.txt");
    if (ai.status !== 200 || ai.body !== AI.text + "\n" || /<!--|<[a-z]/i.test(ai.body)) bad(label + ": /ai.txt is missing or not exactly the AI notice (status " + ai.status + ")");
    if (!/text\/plain/.test(ai.type) || !/noindex/.test(ai.robots)) bad(label + ": /ai.txt is not plain text marked noindex");
    server.close();
  }
  console.log(problems.length ? problems.join("\n") : "LEGAL OK");
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error("FAILED", e); process.exit(1); });
