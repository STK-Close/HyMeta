// Runs HyMeta on this computer the way the host runs it: the same routes, gate and CurseForge code.
//   node scripts/dev-server.js            real CurseForge (needs CURSEFORGE_API_KEY and SITE_PASSWORD)
// Tests start it with a pretend CurseForge instead, so they never depend on the real service.
const http = require("http"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };

// A pretend CurseForge with an invented catalog. No real mod data lives in this repository.
// Besides ordinary mods for every word the recipes search for, it holds "traps": mods that would
// win a place on downloads alone and must be turned away by one specific rule.
// A pretend mod file: a small zip holding the mod's own manifest.json ("Name" is what Hytale shows), version 1 or 2.
const { fingerprint } = require("../lib/fingerprint");
function crc32(b) { let c, crc = 0xffffffff; for (let i = 0; i < b.length; i++) { c = (crc ^ b[i]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; } return (crc ^ 0xffffffff) >>> 0; }
function zipOf(files) {
  const parts = [], central = []; let off = 0;
  for (const [name, text, squeeze] of files) { // squeeze: deflate it, as real mod files (jars) usually are
    const n = Buffer.from(name), raw = Buffer.from(text), crc = crc32(raw), d = squeeze ? require("zlib").deflateRawSync(raw) : raw, how = squeeze ? 8 : 0, h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(how, 8); h.writeUInt32LE(crc, 14); h.writeUInt32LE(d.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(how, 10); c.writeUInt32LE(crc, 16); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(off, 42);
    parts.push(h, n, d); central.push(c, n); off += 30 + n.length + d.length;
  }
  const cd = Buffer.concat(central), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cd, e]);
}
const pretendModFile = (id, version) => zipOf([["about.txt", "x"], ["manifest.json", JSON.stringify({ Group: "pretend", Name: "PretendMod" + id, Version: version + ".0.0" }), true], ["notes.txt", "Pretend mod " + id + " version " + version]]);
function pretendCurseForge() {
  const calls = [], DAY = 24 * 3600 * 1000, HUGE = 9e9;
  const CAT = { farming: [9288, "Food\\Farming", "Crop Patch"], mobs: [9283, "Mobs\\Characters", "Mob Pack"], furniture: [9211, "Furniture", "Furniture Set"], blocks: [9285, "Blocks", "Block Set"],
    gameplay: [9212, "Gameplay", "Gameplay Tweak"], qol: [9213, "Quality of Life", "Inventory Sorter"], worldgen: [9286, "World Gen", "World Gen Biome"], prefab: [9287, "Prefab", "Ruin Structure"], utility: [9289, "Utility", "Utility"] };
  const mods = [];
  const add = (o) => {
    const id = 1000 + mods.length, cat = o.cat || 9212, label = (Object.values(CAT).find((c) => c[0] === cat) || [0, "Library"])[1];
    mods.push({ id, gameId: 70216, classId: 9137, isAvailable: true, allowModDistribution: true, mainFileId: id * 10, primaryCategoryId: cat,
      name: o.name, summary: o.summary || "Pretend mod about " + ((o.words || [])[0] || "things") + ".", authors: [{ name: o.author || "pretend_author_" + id }],
      downloadCount: o.dl || Math.max(600, 900000 - mods.length * 1400), dateCreated: new Date(Date.now() - (o.born || 400) * DAY).toISOString(), dateModified: new Date(Date.now() - (o.age || 5) * DAY).toISOString(),
      categories: [{ id: cat, name: label }], logo: { thumbnailUrl: "https://media.forgecdn.net/pretend/" + id + ".png" }, links: { websiteUrl: "https://www.curseforge.com/hytale/mods/pretend-" + id },
      latestFiles: [{ id: id * 10, gameVersions: o.versions || ["0.7", "Early Access"], dependencies: (o.needs || []).map((modId) => ({ modId, relationType: 3 })).concat((o.clashes || []).map((modId) => ({ modId, relationType: 5 }))) }],
      words: o.words || [] });
    return id;
  };
  const helper = add({ name: "Pretend Helper Lib", cat: 9297, words: ["farm"], summary: "A helper other mods need." });
  const libs = [1, 2, 3, 4].map((n) => add({ name: "Pretend Lib " + n, cat: 9297, summary: "Another helper." }));
  add({ name: "<img src=x onerror=self.__hacked=1> Sneaky Crops", cat: 9288, words: ["farm", "crop"], dl: HUGE });            // must be shown as plain text
  add({ name: "Sexy Farm Outfits", cat: 9288, words: ["farm"], dl: HUGE });                                                    // blocked word
  add({ name: "Pretend Coops", words: ["animal"], needs: [helper], dl: HUGE });                                                // needs one helper mod
  add({ name: "PretendBetterMap", words: ["map"], dl: HUGE });                                                                 // a run-together name still counts as a map mod
  add({ name: "Pretend Carpets", words: ["pet"], dl: HUGE });                                                                  // "pet" inside "carpets" is not a match
  add({ name: "Pretend Spider Skin Pack", words: ["spider"], dl: HUGE });                                                      // the spider playpack avoids skins
  add({ name: "Pretend Spiders Begone", words: ["spider"], dl: HUGE });                                                        // removes spiders: on that playpack's own avoid list
  add({ name: "Pretend Chicken Coop Helper Lib", cat: 9297, words: ["animal"], dl: HUGE * 100, summary: "A helper for chicken coop mods." }); // a helper mod is never a main pick
  add({ name: "Pretend spider textures", cat: 10425, words: ["spider"], dl: HUGE });                                           // resource packs are left out
  add({ name: "Pretend dungeon integration", words: ["dungeon"], dl: HUGE });                                                  // add-ons for other mods are left out
  add({ name: "Pretend map ancient", words: ["map"], dl: HUGE, age: 300, versions: ["0.5"] });                                 // old game version, long untouched
  add({ name: "Pretend Taming Pets Mounts and Combat Animals", words: ["combat", "pet", "tame"], dl: HUGE });                  // belongs to the pets playpack, not combat
  ["dungeon A", "dungeon B", "combat C", "boss D"].forEach((n) => add({ name: "Flood " + n, words: [n.split(" ")[0]], author: "flooder", dl: HUGE })); // one author, four mods
  const hardcore = add({ name: "Pretend hardcore star", words: ["hardcore"], dl: HUGE });
  add({ name: "Pretend hunger rival", words: ["hunger"], dl: HUGE * 10, clashes: [hardcore] });                                // clashes with a mod already chosen
  add({ name: "Pretend hunger star", words: ["hunger"], dl: HUGE });
  add({ name: "Pretend hunger season mega", words: ["season", "temperature"], dl: HUGE / 2 });                                 // would double up on the hunger job
  add({ name: "Pretend machine factory heavy", words: ["machine"], dl: HUGE * 1000, needs: [helper].concat(libs) });           // needs five helper mods
  add({ name: "Pretend cozy decor superstar", words: ["decor", "cozy"], dl: HUGE });                                           // too famous to be a lesser-known pick
  Object.values(CAT).forEach(([cat, , noun]) => { for (let i = 1; i <= 8; i++) add({ name: `Pretend ${noun} ${i}`, cat }); });
  add({ name: "Pretend Waterfall Newcomer", words: ["waterfall"], dl: 120, born: 10 });   // published ten days ago: too few downloads for an ordinary job, right for a "fresh" one
  add({ name: "Pretend Waterfall Waves Hours Old", words: ["waterfall", "waves"], dl: 20, born: 1 }); // a better match by name, but too new to trust yet
  add({ name: "Pretend Crop Farm Newcomer", cat: 9288, words: ["farm", "crop"], dl: 120, born: 10 }); // new and a perfect match, but the farming jobs are not "fresh" jobs
  const stale = ["staff", "wand"]; // every mod for these words is old, so that job has to fall back and warn
  require("../lib/recipes").searchWords().concat(["fishing"]).filter((w, i, all) => all.indexOf(w) === i).forEach((word) => {
    for (let i = 1; i <= 7; i++) add({ name: `Pretend ${word} mod ${i}`, words: [word], summary: `All about ${word}, number ${i}.`, ...(stale.includes(word) ? { age: 300, versions: ["Early Access"] } : {}) });
  });
  const real = global.__realFetch || (global.__realFetch = global.fetch);
  global.fetch = async (url, init) => {
    const u = new URL(String(url));
    if (u.hostname !== "api.curseforge.com") return real(url, init);
    calls.push(((init && init.method) || "GET") + " " + u.pathname + u.search);
    const send = (o) => new Response(JSON.stringify(o), { status: 200, headers: { "Content-Type": "application/json" } });
    if (!init || !init.headers || init.headers["x-api-key"] !== process.env.CURSEFORGE_API_KEY) return new Response("{}", { status: 403 });
    if (u.pathname === "/v1/mods/search") {
      const q = (u.searchParams.get("searchFilter") || "").toLowerCase(), cat = +u.searchParams.get("categoryId") || 0;
      const index = +u.searchParams.get("index") || 0, size = +u.searchParams.get("pageSize") || 50;
      const hits = mods.filter((m) => (!cat || m.primaryCategoryId === cat) && (!q || m.words.includes(q) || m.name.toLowerCase().includes(q))).sort((x, y) => y.downloadCount - x.downloadCount);
      return send({ data: hits.slice(index, index + size), pagination: { totalCount: hits.length } });
    }
    if (u.pathname === "/v1/fingerprints/70216" && init.method === "POST") {
      const want = JSON.parse(init.body).fingerprints, day = 24 * 3600 * 1000, exactMatches = [];
      for (const m of mods) for (const v of [1, 2]) {
        const fp = fingerprint(pretendModFile(m.id, v));
        if (want.includes(fp)) exactMatches.push({ id: m.id, file: { id: m.id * 10 + v, fileFingerprint: fp, fileDate: new Date(Date.now() - (3 - v) * 30 * day).toISOString(), releaseType: 1 },
          latestFiles: [{ id: m.id * 10 + 2, fileDate: new Date(Date.now() - 30 * day).toISOString(), releaseType: 1 }] });
      }
      return send({ data: { exactMatches, unmatchedFingerprints: want.filter((f) => !exactMatches.some((x) => x.file.fileFingerprint === f)) } });
    }
    if (u.pathname === "/v1/mods" && init.method === "POST") { const ids = JSON.parse(init.body).modIds; return send({ data: mods.filter((m) => ids.includes(m.id)) }); }
    return new Response("{}", { status: 404 });
  };
  return calls;
}

// A pretend Stripe, so payments can be checked without a real account or real money.
function pretendStripe() {
  const st = { prices: [], customers: [], sessions: {}, subs: {}, events: {}, webhooks: [], portalReady: false, n: 0, calls: [] };
  const inner = global.fetch;
  global.fetch = async (url, init) => {
    const u = new URL(String(url));
    if (u.hostname !== "api.stripe.com") return inner(url, init);
    const send = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
    if (!init || !init.headers || init.headers.Authorization !== "Bearer " + process.env.STRIPE_SECRET_KEY) return send({ error: { message: "Invalid API key" } }, 401);
    const method = init.method || "GET", path = u.pathname.replace("/v1", ""), body = new URLSearchParams(init.body || "");
    st.calls.push(method + " " + path);
    if (path === "/prices" && method === "GET") return send({ data: st.prices.filter((p) => p.lookup_key === u.searchParams.get("lookup_keys[]")) });
    if (path === "/prices") { const p = { id: "price_" + ++st.n, lookup_key: body.get("lookup_key"), unit_amount: +body.get("unit_amount"), interval: body.get("recurring[interval]") }; st.prices.push(p); return send(p); }
    if (path === "/webhook_endpoints" && method === "GET") return send({ data: st.webhooks });
    if (path === "/webhook_endpoints") { const w = { id: "we_" + ++st.n, url: body.get("url"), status: "enabled" }; st.webhooks.push(w); return send(w); }
    if (path === "/customers") { const c = { id: "cus_" + ++st.n, email: body.get("email") }; st.customers.push(c); return send(c); }
    if (path === "/checkout/sessions") { const id = "cs_" + ++st.n; st.sessions[id] = { id, url: "https://checkout.stripe.test/pay/" + id, customer: body.get("customer"), client_reference_id: body.get("client_reference_id"), price: body.get("line_items[0][price]"), mode: body.get("mode"), success_url: body.get("success_url") }; return send(st.sessions[id]); }
    if (path === "/billing_portal/configurations") { st.portalReady = true; return send({ id: "bpc_1" }); }
    if (path === "/billing_portal/sessions") return st.portalReady ? send({ url: "https://billing.stripe.test/p/" + body.get("customer") }) : send({ error: { message: "No configuration provided and your default configuration has not been created." } }, 400);
    if (path.startsWith("/events/")) { const e = st.events[path.slice(8)]; return e ? send(e) : send({ error: { message: "No such event" } }, 404); }
    if (path === "/subscriptions") return send({ data: Object.values(st.subs).filter((x) => x.customer === u.searchParams.get("customer")) });
    if (path.startsWith("/subscriptions/")) { const x = st.subs[path.slice(15)]; return x ? send(x) : send({ error: { message: "No such subscription" } }, 404); }
    return send({ error: { message: "Unknown route " + path } }, 404);
  };
  const event = (type, object) => { const e = { id: "evt_" + ++st.n, object: "event", type, data: { object } }; st.events[e.id] = e; return e; };
  return {
    state: st,
    // what Stripe does when a member finishes paying: starts the subscription and tells HyMeta
    pay(sessionId) { const s = st.sessions[sessionId], sub = { id: "sub_" + ++st.n, customer: s.customer, status: "active" }; st.subs[sub.id] = sub; return event("checkout.session.completed", { mode: "subscription", subscription: sub.id, customer: s.customer, client_reference_id: s.client_reference_id }); },
    // what Stripe does when a membership ends
    end(customer) { const sub = Object.values(st.subs).find((x) => x.customer === customer); sub.status = "canceled"; return event("customer.subscription.deleted", { id: sub.id, customer }); },
  };
}

// A pretend email service. Nothing is ever sent: every message lands in `outbox` for the tests to read.
// It answers for both services HyMeta can use, and checks the key and the shape of each request.
function pretendMail() {
  const outbox = [], state = { refuse: false }, inner = global.fetch;
  global.fetch = async (url, init) => {
    const u = new URL(String(url));
    if (u.hostname !== "api.brevo.com" && u.hostname !== "api.resend.com") return inner(url, init);
    const send = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
    const h = (init && init.headers) || {}, body = JSON.parse((init && init.body) || "{}");
    if (state.refuse) return send({ message: "refused" }, 500);
    if (u.hostname === "api.brevo.com") {
      if (u.pathname !== "/v3/smtp/email" || h["api-key"] !== process.env.BREVO_API_KEY || !body.sender || !body.sender.email || !body.to || !body.to[0].email || !body.subject || !body.textContent || !body.htmlContent) return send({ message: "bad request" }, 400);
      outbox.push({ via: "brevo", from: body.sender.email, to: body.to[0].email, subject: body.subject, text: body.textContent, html: body.htmlContent, headers: body.headers || {} });
    } else {
      if (u.pathname !== "/emails" || h.Authorization !== "Bearer " + process.env.RESEND_API_KEY || !body.from || !Array.isArray(body.to) || !body.subject || !body.text || !body.html) return send({ message: "bad request" }, 400);
      outbox.push({ via: "resend", from: body.from, to: body.to[0], subject: body.subject, text: body.text, html: body.html, headers: body.headers || {} });
    }
    return send({ id: "msg_" + outbox.length }, 201);
  };
  return { outbox, state };
}

// `week` pins the week (see lib/weeks.js). Tests use "after" by default: the first week after the weekly
// list has run out, when The cozy farmer is free. That stays true however many weekly playpacks are added.
function start({ port = 0, pretend = false, password, key, accounts, owners, payments, open, mail, week = "after" } = {}) {
  if (week === null) delete process.env.HYMETA_WEEK; else process.env.HYMETA_WEEK = String(week);
  for (const k of ["BREVO_API_KEY", "RESEND_API_KEY", "MAIL_FROM", "MAIL_ADDRESS", "SITE_URL", "MAIL_DAILY_CAP"]) delete process.env[k];
  if (mail) { process.env.BREVO_API_KEY = "pretend-mail-key"; process.env.MAIL_FROM = "hello@hymeta.test"; process.env.MAIL_ADDRESS = "1 Pretend Street, Testville, FL 00000"; }
  if (open) process.env.SITE_OPEN = "1"; else delete process.env.SITE_OPEN;
  if (payments !== undefined) { if (payments) process.env.STRIPE_SECRET_KEY = "sk_test_pretend"; else delete process.env.STRIPE_SECRET_KEY; }

  if (owners !== undefined) { if (owners) process.env.OWNER_EMAILS = owners; else delete process.env.OWNER_EMAILS; }
  if (accounts !== undefined) { if (accounts) process.env.HYMETA_LOCAL_DB = "1"; else delete process.env.HYMETA_LOCAL_DB; }
  if (password !== undefined) { if (password) process.env.SITE_PASSWORD = password; else delete process.env.SITE_PASSWORD; }
  if (key !== undefined) { if (key) process.env.CURSEFORGE_API_KEY = key; else delete process.env.CURSEFORGE_API_KEY; }
  const calls = pretend ? pretendCurseForge() : [];
  const stripe = payments ? pretendStripe() : null; // installed after CurseForge, so no payment request can slip past it to the real Stripe
  const post = pretendMail(); // installed last of all and always, so no test can ever reach a real email service
  const server = http.createServer(async (req, res) => {
    try {
      const u = new URL(req.url, "http://localhost");
      const sharedPack = u.pathname.match(/^\/p\/([^/]+)$/); // the host rewrites /p/<playpack> the same way (vercel.json)
      if (sharedPack) req.url = "/api/app?p=" + encodeURIComponent(decodeURIComponent(sharedPack[1]));
      const name = u.pathname === "/" || sharedPack ? "app" : (u.pathname.match(/^\/api\/([a-z]+)$/) || [])[1];
      // the host answers form posts too (mail apps use one for one-click unsubscribe)
      if (name && fs.existsSync(path.join(root, "api", name + ".js"))) {
        if (req.method === "POST") { let raw = ""; for await (const c of req) raw += c; try { req.body = JSON.parse(raw); } catch (e) { req.body = {}; } }
        return await require(path.join(root, "api", name + ".js"))(req, res);
      }
      const file = path.join(root, "web", path.normalize(u.pathname));
      if (!file.startsWith(path.join(root, "web") + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.statusCode = 404; return res.end("Not found"); }
      res.setHeader("Content-Type", TYPES[path.extname(file)] || "application/octet-stream"); res.end(fs.readFileSync(file));
    } catch (e) { res.statusCode = 500; res.end("Server error"); console.error(e); }
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve({ url: "http://localhost:" + server.address().port + "/", close: () => server.close(), calls, stripe, outbox: post.outbox, mail: post.state })));
}
module.exports = { start, pretendCurseForge, pretendMail, pretendModFile };
if (require.main === module) start({ port: +process.env.PORT || 3000 }).then((s) => console.log("HyMeta is running at " + s.url));
