// The playpack page as a member sees it (December 2026 tidy-up, approved by Jade):
// groups say Hide or Show in words and carry aria-expanded, the dare level, mod count and
// playstyle read as plain facts rather than buttons, each heart is plain but still a 44px target
// with a name that fills in when saved, and the version note sits after the list so the first
// mod shows above the pinned Play bar on a phone.
// Run: node tests/playpack-ux.test.js
const { chromium } = require("playwright");
const { start } = require("../scripts/dev-server");
const PASSWORD = "open-sesame-123";

(async () => {
  const problems = [];
  const server = await start({ pretend: true, password: PASSWORD, key: "pretend-key" });
  const b = await chromium.launch();
  try {
    for (const [tag, w, h, scheme] of [["phone-dark", 390, 844, "dark"], ["phone-light", 390, 844, "light"], ["small-light", 320, 640, "light"], ["desktop-dark", 1440, 900, "dark"]]) {
      const bad = (m) => problems.push(`${tag}: ${m}`);
      const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 1, hasTouch: w < 500 });
      const p = await ctx.newPage();
      p.setDefaultTimeout(8000);
      p.on("pageerror", (e) => bad("page error: " + e.message));
      await p.route("https://media.forgecdn.net/**", (r) => r.fulfill({ status: 200, contentType: "image/svg+xml", body: "<svg xmlns='http://www.w3.org/2000/svg'/>" }));
      await p.goto(server.url); await p.fill("#pw", PASSWORD); await p.click('button[type="submit"]'); await p.waitForSelector("#view .page");
      await p.click("#tier-member");
      await p.goto(server.url + "#pack-dungeon-gremlin"); await p.waitForSelector(".mod"); await p.waitForSelector("#pack-version"); await p.waitForTimeout(300);

      // 1. the version note comes after the list of mods
      const after = await p.evaluate(() => { const v = document.querySelector("#pack-version"), list = document.querySelector(".card.mods"); return !!(v && list && (list.compareDocumentPosition(v) & Node.DOCUMENT_POSITION_FOLLOWING)); });
      if (!after) bad("the version note is not after the list of mods");
      if (w < 640) {
        const fits = await p.evaluate(() => { const m = document.querySelector(".mod"), bar = document.querySelector(".actions"); return m && bar ? Math.round(bar.getBoundingClientRect().top - m.getBoundingClientRect().top) : -1; });
        if (w >= 390 && fits < 44) bad(`the first mod does not show above the Play bar (${fits}px of room)`);
      }

      // 2. the facts under the banner do not look like buttons
      const facts = await p.evaluate(() => [...document.querySelectorAll(".hero-side .chip")].map((c) => { const cs = getComputedStyle(c); return { t: c.textContent.trim(), border: parseFloat(cs.borderTopWidth) && cs.borderTopColor !== "rgba(0, 0, 0, 0)", fill: cs.backgroundColor !== "rgba(0, 0, 0, 0)" }; }));
      if (facts.length < 3) bad("the dare level, mod count and playstyle are not all shown");
      for (const f of facts) if (f.border || f.fill) bad(`the fact "${f.t}" is boxed like a button`);

      // 3. groups say Hide or Show in words, and aria-expanded matches
      const groups = await p.evaluate(() => [...document.querySelectorAll(".mods details.fold")].map((d) => ({ id: d.id, open: d.open, exp: d.querySelector("summary").getAttribute("aria-expanded"), text: d.querySelector("summary").innerText.trim() })));
      if (!groups.length) bad("no groups of mods");
      for (const g of groups) {
        if (g.exp !== String(g.open)) bad(`group ${g.id} aria-expanded is ${g.exp} while open is ${g.open}`);
        if (!new RegExp((g.open ? "Hide" : "Show") + "$").test(g.text)) bad(`group ${g.id} does not say ${g.open ? "Hide" : "Show"}: "${g.text}"`);
      }
      if (groups.length) {
        const sel = "#" + groups[0].id + ">summary";
        await p.click(sel); await p.waitForTimeout(150);
        const shut = await p.evaluate((s) => { const sm = document.querySelector(s); return { open: sm.parentElement.open, exp: sm.getAttribute("aria-expanded"), text: sm.innerText.trim() }; }, sel);
        if (shut.open || shut.exp !== "false" || !/Show$/.test(shut.text)) bad(`closing a group did not switch it to Show with aria-expanded false (${JSON.stringify(shut)})`);
        await p.focus(sel); await p.keyboard.press("Enter"); await p.waitForTimeout(150);
        const back = await p.evaluate((s) => { const sm = document.querySelector(s); return { open: sm.parentElement.open, exp: sm.getAttribute("aria-expanded"), text: sm.innerText.trim() }; }, sel);
        if (!back.open || back.exp !== "true" || !/Hide$/.test(back.text)) bad(`opening a group by keyboard did not switch it to Hide with aria-expanded true (${JSON.stringify(back)})`);
      }

      // 4. hearts: plain, at least 44px, named, and filled in once saved
      const heart = '.mod [data-action="savemod"]';
      const hs = await p.evaluate((s) => { const el = document.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return { w: r.width, h: r.height, name: el.getAttribute("aria-label") || "", boxed: cs.borderTopColor !== "rgba(0, 0, 0, 0)" && parseFloat(cs.borderTopWidth) > 0, fill: cs.backgroundColor !== "rgba(0, 0, 0, 0)" }; }, heart);
      if (!hs) bad("no heart on the mods");
      else {
        if (hs.w < 44 || hs.h < 44) bad(`the heart is ${Math.round(hs.w)}x${Math.round(hs.h)}, under 44px`);
        if (!/^Save /.test(hs.name)) bad("the heart has no name: " + hs.name);
        if (hs.boxed || hs.fill) bad("the heart is still boxed");
        await p.click(heart); await p.waitForTimeout(200);
        const saved = await p.evaluate((s) => { const el = document.querySelector(s); const cs = getComputedStyle(el); return { pressed: el.getAttribute("aria-pressed"), name: el.getAttribute("aria-label"), fill: getComputedStyle(el.querySelector("svg")).fill, boxed: cs.borderTopColor !== "rgba(0, 0, 0, 0)" && parseFloat(cs.borderTopWidth) > 0, bg: cs.backgroundColor !== "rgba(0, 0, 0, 0)" }; }, heart);
        if (saved.pressed !== "true" || !/^Saved\. Remove /.test(saved.name)) bad("saving a mod did not mark the heart as saved");
        if (!saved.fill || saved.fill === "none") bad("the saved heart does not fill in");
        if (saved.boxed || saved.bg) bad("the saved heart is boxed");
      }
      await ctx.close();
    }
  } catch (e) { problems.push("the check crashed: " + e.message); }
  await b.close(); server.close();
  if (problems.length) { console.log("Playpack page problems:\n- " + problems.join("\n- ")); process.exit(1); }
  console.log("Playpack page: Hide and Show, plain facts, plain 44px hearts and the version note all check out.");
})();
