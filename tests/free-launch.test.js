// HyMeta opens free (lib/plan.js): a Stripe key alone must never sell anything or open every playpack.
// One playpack a week is open, the rest can be read about, and saving and building wait.
//   node tests/free-launch.test.js            all checks    (add --server for the quick half, without a browser)
process.env.HYMETA_LOCAL_DB = "1";
const { start } = require("../scripts/dev-server"), weeks = require("../lib/weeks");
const problems = [], bad = (m) => problems.push(m), PASSWORD = "gate-pass-1";
const SOLD = /\$3\.99|\$24\.99|membership|unlock|(?<!other )members (only|get|see|can)|refund|Preview as/i;

(async () => {
  for (const payments of [true, false]) {
    const at = payments ? "with a Stripe key: " : "without a Stripe key: ";
    const server = await start({ pretend: true, password: PASSWORD, key: "pretend-key", accounts: true, payments, owners: "olive@example.test", week: 0, selling: false });
    const db = require("../lib/db"); await db.query("delete from users");
    const gate = (await fetch(server.url + "api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: PASSWORD }) })).headers.get("set-cookie").split(";")[0];
    const call = async (path, body, cookie) => { const r = await fetch(server.url + path, { method: body ? "POST" : "GET", headers: { Cookie: cookie || gate, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body && JSON.stringify(body) });
      return { status: r.status, cookie: r.headers.get("set-cookie"), text: await r.clone().text(), ...(await r.json().catch(() => ({}))) }; };
    const join = async (name) => gate + "; " + ((await call("api/account", { op: "signup", name, email: name.toLowerCase() + "@example.test", password: "long-enough-1", over13: true })).cookie || "").split(";")[0];
    const owner = await join("Olive"), player = await join("Percy");
    if (!(await call("api/account", null, player)).user) bad(at + "the test could not make an account");
    const week = weeks.schedule(), closed = week.released.filter((id) => id !== week.free);
    if ((await call("api/pack?id=" + week.free)).status !== 200) bad(at + "this week's free playpack does not open");
    for (const id of closed) for (const [who, c] of [["a visitor", gate], ["a signed-in player", player]]) {
      const r = await call("api/pack?id=" + id, null, c); if (r.status !== 403 || r.core) bad(at + who + " can open " + id + ", which is not this week's (status " + r.status + ")");
    }
    if ((await call("api/pack?id=" + closed[0], null, owner)).status !== 200) bad(at + "the owner cannot check a closed playpack");
    const me = await call("api/account", null, player);
    if (me.billing || me.selling !== false || me.user.tier !== "free") bad(at + "the page is told that memberships are on sale");
    for (const plan of ["month", "year"]) { const r = await call("api/billing", { op: "checkout", plan }, player); if (r.url) bad(at + "a checkout page opened for the " + plan + " plan"); }
    if (payments && server.stripe.state.customers.length) bad("trying to buy made a customer at Stripe");
    for (const list of ["saved", "savedMods"]) if ((await call("api/account", { op: "keep", list, id: "cf123", on: true }, player)).status !== 403) bad(at + "the server still saves to " + list);
    if ((await call("api/account", { op: "keep", list: "upnext", id: week.free, on: true }, player)).status !== 200) bad(at + "a playpack cannot wait for the computer");
    if ((await call("api/community", { op: "submit", name: "Swamp wizard", blurb: "Mud", mods: ["cf1001", "cf1002", "cf1003"] }, player)).status !== 403) bad(at + "the server still takes a built playpack");
    const kept = await db.query("select list, item from kept"), built = await db.query("select id from shared_packs");
    if (kept.some((k) => k.list !== "upnext") || built.length) bad(at + "a mod id was stored: " + JSON.stringify(kept.concat(built)));
    if (payments) { // whoever started a payment before is still forgotten at Stripe when the account goes
      server.stripe.state.customers.push({ id: "cus_old", object: "customer", metadata: {} });
      await db.query("update users set stripe_customer = 'cus_old' where email = 'percy@example.test'");
      const gone = await call("api/account", { op: "delete" }, player);
      if (gone.status !== 200 || !server.stripe.state.calls.some((c) => /DELETE.*cus_old/.test(typeof c === "string" ? c : JSON.stringify(c)))) bad("deleting an account no longer removes its customer record at Stripe (status " + gone.status + ")");
    }
    for (const f of ["terms", "privacy", "rules", "help", "credits"]) { const t = await (await fetch(server.url + f + ".html")).text();
      if (/data-cost|undefined/.test(t)) bad(f + " shows its own markup"); const hit = t.replace(/<[^>]*>/g, " ").match(SOLD); if (hit) bad(at + "the public " + f + " page still says: " + hit[0]); }
    server.close();
  }

  if (!process.argv.includes("--server")) {
    const server = await start({ pretend: true, password: PASSWORD, key: "pretend-key", accounts: true, payments: true, week: 0, selling: false });
    const browser = await require("playwright").chromium.launch(), week = weeks.schedule(), shut = week.teasers[0];
    for (const [w, h, colorScheme] of [[320, 640, "light"], [390, 844, "dark"], [820, 1180, "light"], [1280, 800, "dark"]]) {
      const at = w + " wide: ", page = await browser.newPage({ viewport: { width: w, height: h }, colorScheme }), errors = []; page.on("pageerror", (e) => errors.push(e.message));
      // a device that used the old preview as a member must not stay one
      await page.addInitScript(() => { try { localStorage.setItem("hymeta.tier", '"member"'); } catch (e) {} });
      await page.goto(server.url); await page.fill("#pw", PASSWORD); await page.press("#pw", "Enter"); await page.waitForSelector("#h-week"); await page.waitForLoadState("networkidle");
      const look = async (hash, need) => {
        await page.evaluate((x) => { location.hash = x; }, hash); await page.waitForTimeout(250);
        await page.evaluate(() => document.querySelectorAll("#view details").forEach((d) => { d.open = true; }));
        const text = await page.evaluate(() => document.querySelector(".app").innerText), hit = text.match(SOLD); if (hit) bad(at + "#" + hash + " still says: " + hit[0]);
        for (const n of need) if (!text.includes(n)) bad(at + "#" + hash + " does not say: " + n);
        if (await page.locator('[data-action="join"]:visible, [data-action="save"]:visible, [data-action="savemod"]:visible, .viewas:visible').count()) bad(at + "#" + hash + " still offers saving, joining or the member preview");
        const lone = await page.evaluate(() => [...document.querySelectorAll("#view p, #view h1, #view h2, #view .btn")].filter((e) => e.offsetParent && !e.children.length && e.textContent.trim().split(/\s+/).length > 2).filter((e) => {
          const r = document.createRange(), t = e.firstChild, end = e.textContent.trimEnd().length, start = e.textContent.trimEnd().lastIndexOf(" ") + 1; r.setStart(t, start); r.setEnd(t, end); const a = r.getBoundingClientRect(); r.setStart(t, 0); r.setEnd(t, start - 1);
          const rects = [...r.getClientRects()]; return a.height && rects[rects.length - 1].bottom <= a.top + 1; }).map((e) => e.textContent.slice(0, 60)));
        if (lone.length) bad(at + "#" + hash + " leaves one word alone: " + lone.join(" | "));
        if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) bad(at + "#" + hash + " runs off the side");
        const small = await page.evaluate(() => [...document.querySelectorAll("#soon .btn, #soon a, [data-fk=tofree]")].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 44).length); if (small) bad(at + "#" + hash + " has a button under 44px");
      };
      await look("home", ["Not this week"]); await look("explore", ["Not this week"]);
      await look("pack-" + week.free, ["What is inside"]); await look("pack-" + shut, ["Not open this week", "See this week's pick"]);
      const snug = await page.evaluate(() => { const b = document.querySelector("[data-fk=tofree]"), r = document.createRange(); r.selectNodeContents(b); const t = r.getBoundingClientRect(), o = b.getBoundingClientRect(); return t.left < o.left + 8 || t.right > o.right - 8; }); if (snug) bad(at + "the words on the free playpack button touch its edges");
      if (await page.locator(".mod").count()) bad(at + "a closed playpack lists its mods");
      await page.click('[data-fk="tofree"]'); await page.waitForSelector("#h-week");
      await look("saved", ["Coming soon"]); await look("build", ["Coming soon"]); await look("you", ["HyMeta is free", "What it costs"]);
      for (const doc of ["terms", "privacy"]) { await page.evaluate((d) => document.querySelector('[data-doc="' + d + '"]').click(), doc); await page.waitForSelector(".doc"); const t = await page.innerText(".doc"); if (SOLD.test(t)) bad(at + "the " + doc + " sheet still says: " + t.match(SOLD)[0]); await page.click('.doc ~ div [data-action="close"]'); }
      if (errors.length) bad(at + "page error: " + errors[0]);
      await page.close();
    }
    await browser.close(); server.close();
  }
  console.log(problems.length ? problems.join("\n") : "FREE LAUNCH OK"); process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
