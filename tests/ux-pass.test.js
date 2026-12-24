// The Laws of UX pass over every member screen (December 2026, approved by Jade). Checks the behaviours it added:
// - Explore says how many playpacks show and offers one tap back to all of them (feedback, Tesler's law)
// - every fold under You says Show or Hide in words, like the playpack page (similarity)
// - Help, Privacy, Terms and Community rules are in the footer of every screen (Jakob's law)
// - a long sheet keeps its title and Close at the top while it scrolls (Fitts's law)
// - a report has no reason ticked for you, and "Tap again" is read out to screen readers
// - focus stays put when a control removes itself (unblocking a member)
// - no word sits alone on the last line of any text, on a phone or the smallest phone
// - Build says when CurseForge did not answer and offers Try again, and an empty "only picked" list says what next
// - a second press while a request is on its way sends nothing more (Doherty threshold)
// - the owner declines a waiting playpack in two taps, not one
// - a wrong password marks the box for screen readers, with nothing visible changed
// - the front door: no lone words at 320, 390, 768 and 1440 (quiz answers and results included), "Come in" says
//   "Checking" while the password is checked, the home banner has no lone word at tablet size, and "Any dare level"
//   fits its box on the smallest phone
// Run: node tests/ux-pass.test.js
const { chromium } = require("playwright");
const { start } = require("../scripts/dev-server");
const PASSWORD = "open-sesame-123";

// the last word of a block of text sits alone on its own line
const LONE = (only) => { // only: look at this one piece
  const res = [], scope = document.querySelector("dialog[open]") || document.querySelector(".app");
  for (const el of only ? document.querySelectorAll(only) : scope.querySelectorAll("*")) {
    const cs = getComputedStyle(el); if (cs.display === "inline" || cs.display === "contents" || cs.display === "none" || el.closest(".sr,svg,[hidden]")) continue;
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const r = el.getBoundingClientRect(); if (r.width < 3 || r.height < 3) continue;
    const ws = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const pe = n.parentElement; if (pe.closest(".sr,svg,[hidden]") || getComputedStyle(pe).display === "none") continue; const re = /\S+/g; let m; while ((m = re.exec(n.textContent))) ws.push([n, m.index, m.index + m[0].length]); }
    if (ws.length < 2) continue;
    const rect = (x) => { const rg = document.createRange(); rg.setStart(x[0], x[1]); rg.setEnd(x[0], x[2]); const rs = rg.getClientRects(); return rs[rs.length - 1]; };
    const a = rect(ws[ws.length - 2]), b = rect(ws[ws.length - 1]);
    if (a && b && b.top > a.top + a.height / 2) res.push('"' + el.textContent.trim().replace(/\s+/g, " ").slice(-36) + '"');
  }
  return res;
};

(async () => {
  const problems = [];
  const b = await chromium.launch();
  const ctxFor = (w, h, scheme) => b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 1, hasTouch: w < 500 });
  const page = async (ctx, bad) => { const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on("pageerror", (e) => bad("page error: " + e.message));
    await p.route("https://media.forgecdn.net/**", (r) => r.fulfill({ status: 200, contentType: "image/svg+xml", body: "<svg xmlns='http://www.w3.org/2000/svg'/>" })); return p; };
  // looks a thing up without waiting for it, so a missing piece is reported at once and nothing times out
  const txt = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent : ""; }, sel);
  const go = async (p, h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(250); };
  const step = async (bad, what, fn) => { try { await fn(); } catch (e) { bad(what + " could not be checked: " + e.message.split("\n")[0]); } };

  // ---------- sample mode: no CurseForge key ----------
  let server = await start({ pretend: true, password: PASSWORD, key: "" });
  for (const [tag, w, h, scheme] of [["phone-light", 390, 844, "light"], ["small-dark", 320, 640, "dark"], ["desktop-dark", 1440, 900, "dark"]]) {
    const bad = (m) => problems.push(`${tag}: ${m}`);
    const ctx = await ctxFor(w, h, scheme), p = await page(ctx, bad);
    await p.goto(server.url); await p.waitForSelector("#pw");
    await step(bad, "the password box", async () => {
      await p.fill("#pw", "wrong-guess"); await p.click('button[type="submit"]'); await p.waitForSelector("#err:not([hidden])");
      const marks = await p.evaluate(() => { const pw = document.querySelector("#pw"); return pw.getAttribute("aria-invalid") + " " + pw.getAttribute("aria-describedby"); });
      if (marks !== "true err") bad("a wrong password does not mark the box for screen readers (" + marks + ")");
    });
    await p.fill("#pw", PASSWORD); await p.click('button[type="submit"]'); await p.waitForSelector("#view .page");
    await p.click("#tier-free"); await p.evaluate(() => document.fonts.ready);

    // Explore: a count in words, and one tap back to everything
    await step(bad, "the Explore count", async () => {
      await go(p, "home"); await p.click('[data-action="family"][data-family="combat"]'); await p.waitForSelector("#results .pk");
      const shown = await p.locator("#results .pk").count(), said = await txt(p, "#results-count");
      if (!new RegExp("^Showing " + shown + " of \\d+ playpacks$").test(said.trim())) bad(`Explore does not say how many playpacks the filter leaves ("${said}" for ${shown})`);
      if (await p.evaluate(() => { const e = document.querySelector("#results-count"); return e && e.getAttribute("role"); }) !== "status") bad("the Explore count is not read out when it changes");
      if (!(await p.locator("#results-clear").isVisible().catch(() => false))) bad("no one-tap way to clear the filters on Explore");
      else {
        await p.click("#results-clear"); await p.waitForTimeout(200);
        const all = await p.locator("#results .pk").count(), now = (await p.textContent("#results-count")).trim();
        if (now !== all + " playpacks" || await p.inputValue("#fam") !== "all" || await p.locator("#results-clear").isVisible()) bad(`clearing the filters did not bring every playpack back ("${now}" for ${all})`);
        if (await p.evaluate(() => document.activeElement && document.activeElement.id) !== "q") bad("after clearing the filters, focus is not in the search box");
        // the count is read out once typing pauses, not on every key press
        await p.fill("#q", "spider"); await p.waitForTimeout(80);
        if ((await txt(p, "#results-count")).trim() !== all + " playpacks") bad("the count changes (and is read out) on every key press instead of after typing pauses");
        await p.waitForTimeout(700);
        if ((await txt(p, "#results-count")).trim() !== "Showing 1 of " + all + " playpacks") bad("the count does not update once typing pauses");
        // nothing matches: one clear button, not two
        await p.fill("#q", "zzzz"); await p.waitForTimeout(700);
        const clears = await p.evaluate(() => [...document.querySelectorAll("#view button")].filter((x) => x.offsetParent && /^Clear/.test(x.textContent.trim())).map((x) => x.textContent.trim()));
        if (clears.length !== 1) bad("with nothing matching, Explore offers " + clears.length + " clear buttons: " + clears.join(", "));
        await p.click("#results-clear");
      }
    });

    // You: every fold says Show or Hide, and aria-expanded keeps up
    await step(bad, "the folds under You", async () => {
      await go(p, "you");
      const folds = await p.evaluate(() => [...document.querySelectorAll("#view details.fold")].map((d) => ({ id: d.id, open: d.open, exp: d.querySelector("summary").getAttribute("aria-expanded"), text: d.querySelector("summary").innerText.trim() })));
      if (folds.length < 5) bad("the settings folds are missing");
      for (const f of folds) if (f.exp !== String(f.open) || !new RegExp((f.open ? "Hide" : "Show") + "$").test(f.text)) bad(`the ${f.id} fold does not say ${f.open ? "Hide" : "Show"} with aria-expanded to match ("${f.text.replace(/\s+/g, " ")}", ${f.exp})`);
      await p.focus("#f-look > summary"); await p.keyboard.press("Enter"); await p.waitForTimeout(150);
      const look = await p.evaluate(() => { const s = document.querySelector("#f-look > summary"); return s.parentElement.open + " " + s.getAttribute("aria-expanded") + " " + s.innerText.trim().split(/\s+/).pop(); });
      if (look !== "true true Hide") bad("opening Appearance by keyboard does not switch it to Hide (" + look + ")");
    });

    // the footer: help and legal from every screen
    await step(bad, "the footer links", async () => {
      await go(p, "explore");
      const links = await p.locator("#main > footer button[data-action=doc]").allTextContents();
      if (links.join(",") !== "Help,Privacy,Terms,Community rules") bad("the footer does not offer Help, Privacy, Terms and Community rules: " + links.join(","));
      else { await p.click('#main > footer [data-doc="terms"]'); await p.waitForSelector("dialog[open]");
        if ((await p.textContent("#sheet-title")).trim() !== "Terms of use") bad("the footer's Terms does not open the terms"); await p.keyboard.press("Escape"); }
    });

    // a long sheet keeps Close in reach while it scrolls
    await step(bad, "the sticky sheet title", async () => {
      await p.click('#main > footer [data-doc="privacy"]').catch(async () => { await go(p, "you"); await p.click("#f-legal > summary"); await p.click('[data-doc="privacy"]'); });
      await p.waitForSelector("dialog[open]");
      const kept = await p.evaluate(() => { const d = document.querySelector("dialog[open]"); d.scrollTop = d.scrollHeight; const c = d.querySelector('.sheet-head [data-action="close"]').getBoundingClientRect(), r = d.getBoundingClientRect(); return { scrolled: d.scrollTop > 0, inside: c.top >= r.top - 1 && c.bottom <= r.bottom + 1 }; });
      if (kept.scrolled && !kept.inside) bad("scrolling a long sheet takes its Close button out of reach");
      if (w < 500 && !kept.scrolled) bad("the privacy sheet did not scroll, so the sticky title was not tested");
      await p.keyboard.press("Escape");
    });

    // reporting: no reason chosen for the reporter
    await step(bad, "the report sheet", async () => {
      await go(p, "pack-potato-empire"); await p.click('[data-action="report"]'); await p.waitForSelector("#report");
      if (await p.locator('#report input[name="why"]:checked').count()) bad("the report sheet ticks a reason before the reporter chooses one");
      await p.keyboard.press("Escape");
    });

    // two taps: the armed label is read out; focus stays put when Unblock removes itself
    await step(bad, "two taps and focus", async () => {
      await go(p, "pack-fish-and-nothing-else"); await p.click('[data-action="block"]'); await p.waitForTimeout(120);
      if (!/Tap again to block/.test(await txt(p, "#say"))) bad('"Tap again to block" is shown but not read out to screen readers');
      await p.click('[data-action="block"]'); await p.waitForTimeout(250);
      await go(p, "you"); if (!(await p.locator("#f-acct").evaluate((d) => d.open))) await p.click("#f-acct > summary");
      if (!(await p.locator('[data-action="unblock"]').count())) throw new Error("no Unblock button after blocking a member");
      // an id that is not a plain CSS name must not break putting focus back
      await p.evaluate(() => { document.querySelector('[data-action="unblock"]').id = 'unblock:"1'; });
      await p.focus('[data-action="unblock"]'); await p.keyboard.press("Enter"); await p.waitForTimeout(250);
      const at = await p.evaluate(() => { const a = document.activeElement; return a === document.body ? "nothing" : a.matches("#f-acct > summary") ? "account" : a.tagName + " " + a.textContent.trim().slice(0, 30); });
      if (at !== "account") bad("after unblocking, focus is lost (" + at + ") instead of staying in Account");
    });

    // no lone words on the member screens (the free view, then the member view)
    if (w < 500) await step(bad, "lone words", async () => {
      const look = async (name) => { const found = await p.evaluate(LONE); if (found.length) bad(`${name}: a word sits alone on its last line: ${[...new Set(found)].slice(0, 4).join(", ")}`); };
      for (const [tier, hashes] of [["free", ["home", "explore", "saved", "build", "pack-dungeon-gremlin"]], ["member", ["home", "saved", "build", "pack-dungeon-gremlin"]]]) {
        await p.click("#tier-" + tier); await p.waitForTimeout(150);
        for (const hsh of hashes) { await go(p, hsh); await look(tier + " " + hsh); }
      }
      await p.click("#tier-free"); await p.waitForTimeout(150);
      await go(p, "you"); await p.evaluate(() => document.querySelectorAll("#view details.fold").forEach((d) => { d.open = true; })); await look("you");
      for (const d of ["terms", "privacy", "rules"]) { await p.locator(`#f-legal [data-doc="${d}"]`).evaluate((e) => e.click()); await p.waitForSelector("dialog[open]"); await look(d + " sheet"); await p.keyboard.press("Escape"); }
      await go(p, "home"); await p.locator('.hero [data-action="play"]').evaluate((e) => e.click()); await p.waitForSelector("dialog[open]"); await look("play sheet"); await p.keyboard.press("Escape");
      await go(p, "pack-dungeon-gremlin"); await p.locator('[data-action="join"]').first().evaluate((e) => e.click()); await p.waitForSelector("dialog[open]"); await look("membership sheet"); await p.keyboard.press("Escape");
    });
    await ctx.close();
  }

  // ---------- the front door and the tablet and smallest-phone sizes ----------
  for (const w of [320, 390, 768, 1440]) {
    const bad = (m) => problems.push(`front-${w}: ${m}`);
    const ctx = await ctxFor(w, 900, "light"), p = await page(ctx, bad);
    await p.goto(server.url); await p.waitForSelector("#pw"); await p.evaluate(() => document.fonts.ready);
    await step(bad, "lone words on the front door", async () => {
      const found = new Set(await p.evaluate(LONE));
      for (let q = 0; q < 3; q++) { (await p.evaluate(LONE)).forEach((x) => found.add(x)); await p.click(".opt >> nth=0"); }
      for (let a = 0; a < 4; a++) for (let c = 0; c < 4; c++) { await p.click("#again"); await p.click(".opt >> nth=" + a); await p.click(".opt >> nth=" + a); await p.click(".opt >> nth=" + c); (await p.evaluate(LONE)).forEach((x) => found.add(x)); }
      if (found.size) bad(`a word sits alone on its last line: ${[...found].slice(0, 4).join(", ")}`);
    });
    if (w === 390) await step(bad, "Come in while waiting", async () => {
      await p.route("**/api/login", async (r) => { await new Promise((ok) => setTimeout(ok, 600)); r.continue(); });
      await p.fill("#pw", "wrong-guess"); await p.click('button[type="submit"]'); await p.waitForTimeout(100);
      const now = await p.evaluate(() => { const s = document.querySelector('#f button[type="submit"]'); return s.textContent.trim() + " " + s.getAttribute("aria-disabled"); });
      if (now !== "Checking true") bad(`while the password is checked, Come in shows no busy state ("${now}")`);
      await p.waitForSelector("#err:not([hidden])"); await p.unroute("**/api/login");
      if (await p.textContent('#f button[type="submit"]') !== "Come in") bad("Come in stays busy after a wrong password");
      // a right password, then Back before the app has loaded: Come in must work again, not just read "Come in"
      let sent = 0;
      await p.route("**/api/login", (r) => { sent++; r.fulfill({ status: 200, contentType: "application/json", body: "{}" }); });
      const home = (u) => u.pathname === "/";
      await p.route(home, (r) => r.request().isNavigationRequest() ? r.fulfill({ status: 204 }) : r.continue()); // a 204 keeps the page put, as if the app never arrived
      await p.click('button[type="submit"]'); await p.waitForTimeout(300);
      await p.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }))); // what Back does
      await p.unroute("**/api/login"); await p.unroute(home);
      await p.route("**/api/login", (r) => { sent++; r.fulfill({ status: 401, contentType: "application/json", body: "{}" }); });
      await p.click('button[type="submit"]'); await p.waitForTimeout(300); await p.unroute("**/api/login");
      if (sent !== 2) bad(`after going Back, Come in reads "${(await p.textContent('#f button[type="submit"]')).trim()}" but pressing it sends nothing`);
      await p.goto(server.url); await p.waitForSelector("#pw"); // a fresh page, so a stuck button cannot stop sign-in below
    });
    await p.fill("#pw", PASSWORD); await p.click('button[type="submit"]'); await p.waitForSelector("#view .page"); await p.evaluate(() => document.fonts.ready);
    if (w === 768) await step(bad, "the home banner", async () => {
      await go(p, "home"); // the quiz above may have sent sign-in to a playpack
      for (const tier of ["free", "member"]) { await p.click("#tier-" + tier); await p.waitForTimeout(150);
        const found = await p.evaluate(LONE); if (found.length) bad(`${tier} home: a word sits alone on its last line: ${found.slice(0, 3).join(", ")}`); }
    });
    if (w === 320) await step(bad, "the Explore filters", async () => {
      await go(p, "explore");
      const cut = await p.evaluate(() => [...document.querySelectorAll(".toolbar.filters select")].filter((e) => {
        const cs = getComputedStyle(e), c = document.createElement("canvas").getContext("2d"); c.font = cs.font;
        return c.measureText(e.options[e.selectedIndex].text).width + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + 20 > e.clientWidth;
      }).map((e) => e.options[e.selectedIndex].text));
      if (cut.length) bad("Explore filters cut off their words: " + cut.join(", "));
    });
    await ctx.close();
  }
  server.close();

  // ---------- live mode, no accounts: Build's error and empty states, and one request per press ----------
  server = await start({ pretend: true, password: PASSWORD, key: "pretend-key" });
  {
    const bad = (m) => problems.push(`live-desktop: ${m}`);
    const ctx = await ctxFor(1440, 900, "light"), p = await page(ctx, bad);
    await p.goto(server.url); await p.fill("#pw", PASSWORD); await p.click('button[type="submit"]'); await p.waitForSelector("#view .page"); await p.waitForTimeout(400);
    await p.click("#tier-member");
    await step(bad, "a failed mod search", async () => {
      await go(p, "build"); await p.waitForSelector(".pickrow");
      await p.route("**/api/search**", (r) => r.fulfill({ status: 502, contentType: "application/json", body: "{}" }));
      await p.fill("#bq", "fishing"); await p.waitForTimeout(900);
      const text = await p.textContent("#b-list");
      if (!/did not answer/.test(text) || !(await p.locator('#b-list [data-action="bretry"]').count())) bad(`a failed search reads "${text.trim().slice(0, 60)}" instead of saying CurseForge did not answer, with Try again`);
      await p.unroute("**/api/search**");
      if (await p.locator('#b-list [data-action="bretry"]').count()) { await p.click('#b-list [data-action="bretry"]'); await p.waitForSelector(".pickrow"); }
    });
    await step(bad, "an empty picked list", async () => {
      await p.check("#bonly"); await p.waitForTimeout(150);
      if (!(await p.locator('#b-list [data-action="bclear"]').count())) bad("an empty \"only show picked\" list offers no way back to the mods");
      await p.uncheck("#bonly");
    });
    await step(bad, "one request per press", async () => {
      await go(p, "home"); await p.click("#have-code");
      let asked = 0; await p.route("**/api/handoff**", async (r) => { asked++; await new Promise((ok) => setTimeout(ok, 700)); r.fulfill({ status: 404, contentType: "application/json", body: "{\"message\":\"no\"}" }); });
      await p.fill("#code-in", "BCDF-1234"); await p.evaluate(() => { const s = document.querySelector('#codeform button[type="submit"]'); s.click(); s.click(); }); await p.waitForTimeout(1200);
      if (asked !== 1) bad(`pressing Open the playpack twice sent ${asked} requests`);
      if (await p.getAttribute('#codeform button[type="submit"]', "aria-busy")) bad("the code button stays busy after the answer came back");
      await p.unroute("**/api/handoff**");
    });
    await ctx.close();
  }
  server.close();

  // ---------- accounts: the owner declines a waiting playpack in two taps ----------
  server = await start({ pretend: true, password: PASSWORD, key: "pretend-key", accounts: true });
  {
    const bad = (m) => problems.push(`owner: ${m}`);
    const ctx = await ctxFor(1440, 900, "dark"), p = await page(ctx, bad);
    await step(bad, "two-tap decline", async () => {
      await p.goto(server.url); await p.fill("#pw", PASSWORD); await p.click('button[type="submit"]'); await p.waitForSelector("#view .page"); await p.waitForTimeout(300);
      await go(p, "you"); await p.click("#f-acct > summary"); await p.click('[data-action="signup"]');
      await p.fill("#a-name", "Boss"); await p.fill("#a-email", "boss@example.test"); await p.fill("#a-pass", "a-good-password-1"); await p.check("#a-age");
      await p.click('#acct button[type="submit"]'); await p.waitForSelector("#acct-who"); await p.click("#tier-member");
      await go(p, "build"); await p.waitForSelector(".pickrow"); await p.fill("#b-name", "Swamp wizard");
      for (const box of (await p.locator(".pickrow input").all()).slice(0, 3)) await box.check();
      await p.click('#build button[type="submit"]'); await p.waitForSelector("#owner-review");
      await p.click('#owner-review [data-ok="0"]'); await p.waitForTimeout(400);
      if (!(await p.locator("#owner-review").count()) || !/Tap again to decline/.test(await p.textContent("#owner-review"))) bad("one tap on Do not approve declined the playpack");
      else { await p.click('#owner-review [data-ok="0"]'); await p.waitForFunction(() => /Not approved/.test(document.querySelector("#toast").textContent)); }
    });
    await ctx.close();
  }
  server.close();
  // ---------- payments on: the refund words are on the payment sheet before paying, beside the Terms link, with no lone words ----------
  {
    const s = await start({ pretend: true, password: PASSWORD, key: "pretend-key", week: 0, open: true, accounts: true, payments: true }), host = new URL(s.url).hostname, db = require("../lib/db");
    const join = async (email) => { const r = await fetch(s.url + "api/account", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: "signup", email, password: "correct-horse-9", name: "Tester", over13: true }) }); const [name, value] = r.headers.getSetCookie()[0].split(";")[0].split("="); return { name, value, domain: host, path: "/" }; };
    await join("owner@example.test");
    const free = await join("free@example.test"), held = await join("held@example.test");
    await db.query("update users set sub_id = 'sub_held', stripe_customer = 'cus_held' where email = 'held@example.test'");
    for (const [w, h] of [[320, 640], [390, 844], [1366, 900]]) for (const scheme of ["light", "dark"]) {
      const bad = (m) => problems.push(`refund-${w}-${scheme}: ${m}`), look = async (p, name) => { const found = await p.evaluate(LONE); if (found.length) bad(`${name}: a word sits alone on its last line: ${[...new Set(found)].slice(0, 4).join(", ")}`); };
      const open = async (who) => { const ctx = await ctxFor(w, h, scheme); await ctx.addCookies([{ name: "hymeta_in", value: "1", domain: host, path: "/" }, who]); const p = await page(ctx, bad); await p.goto(s.url + "#you"); await p.waitForSelector("#f-mem"); await p.evaluate(() => document.fonts.ready); return p; };
      await step(bad, "the payment sheet", async () => {
        const p = await open(free); await p.locator('#f-mem [data-action="join"]').evaluate((e) => e.click()); await p.waitForSelector("dialog[open]"); await p.waitForTimeout(250);
        const at = await p.evaluate(() => { const sheet = document.querySelector("dialog[open]"), box = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return r.height ? [r.top, r.bottom] : null; };
          return { words: box([...sheet.querySelectorAll("p")].find((x) => x.textContent.includes("Membership renews automatically until you cancel, and you can cancel any time under You. No refunds for unused time."))), terms: box(sheet.querySelector('[data-doc="terms"]')), pay: box(sheet.querySelector('[data-action="pay"]')) }; });
        if (!at.words) bad("the payment sheet does not say how to cancel and that unused time is not refunded");
        else if (!at.terms || !at.pay || at.words[1] > at.pay[0] || at.terms[1] > at.pay[0] || Math.abs(at.terms[0] - at.words[1]) > 24) bad("the refund words and the Terms link are not together above the payment button: " + JSON.stringify(at));
        await look(p, "payment sheet"); await p.locator('dialog[open] [data-doc="terms"]').click(); await p.waitForTimeout(150); await look(p, "Terms sheet");
        await p.goto(s.url + "terms.html"); await p.waitForSelector("#doc-title"); await p.evaluate(() => document.fonts.ready); await look(p, "Terms page"); await p.context().close();
      });
      await step(bad, "the delete note", async () => {
        const p = await open(held); await p.evaluate(() => { document.querySelector("#f-acct").open = true; }); await p.click('[data-action="delacct"]'); await p.waitForSelector("#del-note:visible"); await look(p, "delete note"); await p.context().close();
      });
      await step(bad, "the message when the member page cannot open", async () => {
        const p = await open(held); s.stripe.state.refusePortal = () => true; await p.evaluate(() => { document.querySelector("#f-mem").open = true; }); await p.click('[data-action="portal"]'); await p.waitForSelector("#toast:visible");
        const said = (await p.innerText("#toast")).replace(/\u00a0/g, " "); if (said !== "The payment service did not answer. Try again in a moment, or email hello@luminaarthouse.com.") bad("the message is: " + said);
        const lone = await p.evaluate(LONE, "#toast"); if (lone.length) bad("the message leaves a word alone on its last line: " + lone[0]);
        const box = await p.locator("#toast").boundingBox(); if (box.x < 0 || box.x + box.width > w) bad("the message runs off the screen");
        await p.waitForTimeout(5000); if (!(await p.locator("#toast").isVisible())) bad("the message is gone before the email address can be read");
        s.stripe.state.refusePortal = null; await p.context().close();
      });
    }
    s.close();
  }

  await b.close();
  if (problems.length) { console.log("Laws of UX pass problems:\n- " + problems.join("\n- ")); process.exit(1); }
  console.log("Laws of UX pass: counts, Show and Hide, footer links, sticky sheets, honest reports, focus, no lone words, build states, single sends and two-tap declines all check out.");
})();
