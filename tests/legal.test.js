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
  for (const f of ["terms", "privacy"]) {
    if (/Draft for review/i.test(docs[f][1])) bad("the " + f + " page still says it is a draft");
    if (!docs[f][1].includes("Last updated December 2026.")) bad("the " + f + " page does not say Last updated December 2026.");
  }
  // the credits page's "In this preview ... placeholders" line is still true of the sample mode, so it is not checked here
  for (const f of Object.keys(docs)) if ((f === "credits" ? /\bdraft\b|to be added|lorem/i : /\bdraft\b|placeholder|to be added|in this preview|lorem/i).test(docs[f][1])) bad("the " + f + " page has draft or placeholder wording");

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
