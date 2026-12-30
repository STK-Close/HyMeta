// Runs HyMeta on this computer the way the host runs it: the same routes, gate and CurseForge code.
//   node scripts/dev-server.js            real CurseForge (needs CURSEFORGE_API_KEY and SITE_PASSWORD)
// Tests start it with a pretend CurseForge instead, so they never depend on the real service.
const http = require("http"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const HOST = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };

// A pretend CurseForge with an invented catalog. No real mod data lives in this repository.
// Besides ordinary mods for every word the recipes search for, it holds "traps": mods that would
// win a place on downloads alone and must be turned away by one specific rule.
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
  add({ name: "Pretend Heisenberg Trader", words: ["trader"], dl: HUGE });                                                 // named after a drug-dealing TV character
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
    if (u.pathname === "/v1/mods" && init.method === "POST") { const ids = JSON.parse(init.body).modIds; return send({ data: mods.filter((m) => ids.includes(m.id)) }); }
    return new Response("{}", { status: 404 });
  };
  return calls;
}

// A pretend Stripe, so payments can be checked without a real account or real money.
function pretendStripe() {
  const st = { prices: [], customers: [], sessions: {}, subs: {}, events: {}, webhooks: [], portals: [], portalOpened: [], n: 0, calls: [], keys: {}, elsewhere: {} };
  const gone = (id) => ({ error: { type: "invalid_request_error", code: "resource_missing", param: "customer", message: "No such customer: '" + id + "'" } });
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
    // a customer this key cannot see: elsewhere[id] is what Stripe adds after "No such customer"
    const named = path.startsWith("/customers/") ? path.slice(11) : path === "/checkout/sessions" ? body.get("customer") || u.searchParams.get("customer") : path === "/subscriptions" ? u.searchParams.get("customer") : "";
    if (named && st.elsewhere[named]) { const no = gone(named); no.error.message += st.elsewhere[named]; return send(no, method === "POST" ? 400 : 404); }
    if (path.startsWith("/customers/") && method === "DELETE") {
      const id = path.slice(11), c = st.customers.find((x) => x.id === id && !x.deleted);
      if (st.onDelete) await st.onDelete(id);
      if (st.loseRequest) throw new TypeError("fetch failed"); // Stripe never heard about it
      if (st.refuseDelete) return send({ error: { message: "Stripe is having trouble" } }, 500);
      if (!c) return send({ error: { code: "resource_missing", message: "No such customer: '" + id + "'" } }, 404);
      c.deleted = true; Object.values(st.subs).forEach((x) => { if (x.customer === id) x.status = "canceled"; }); // deleting a customer ends its subscriptions at once
      if (st.loseReplies > 0) { st.loseReplies--; throw new TypeError("fetch failed"); } // done, but the answer never arrives
      return send({ id, object: "customer", deleted: true });
    }
    if (path.startsWith("/customers") && method === "GET" && (st.refuseRead || (st.refuseReadAfterDelete && st.calls.some((c) => c.startsWith("DELETE"))))) return send({ error: { message: "Stripe is having trouble" } }, 500);
    if (path === "/customers" && method === "GET") { // newest first, only the exact email, never a deleted one
      const all = st.customers.filter((x) => !x.deleted && !st.elsewhere[x.id] && (!u.searchParams.has("email") || x.email === u.searchParams.get("email"))).reverse();
      const from = u.searchParams.has("starting_after") ? all.findIndex((x) => x.id === u.searchParams.get("starting_after")) + 1 : 0, size = +u.searchParams.get("limit") || 10;
      return send({ object: "list", data: all.slice(from, from + size), has_more: all.length > from + size });
    }
    if (path.startsWith("/customers/") && method === "GET") { const c = st.customers.find((x) => x.id === path.slice(11)); return c ? send(c.deleted ? { id: c.id, deleted: true } : c) : send(gone(path.slice(11)), 404); }
    if (path === "/customers") {
      // like Stripe: a repeated Idempotency-Key gets the first answer again (a saved 500 too), a second request with the
      // same key while the first is running gets 409, and the same key with other details is refused
      const key = init.headers["Idempotency-Key"], had = key && st.keys[key];
      if (had && had.body !== init.body) return send({ error: { type: "idempotency_error", message: "Keys can only be used with the same parameters" } }, 400);
      if (had) return had.done ? send(...had.done) : send({ error: { code: "idempotency_key_in_use", message: "Another request is using this key" } }, 409);
      const slot = { body: init.body }; if (key) st.keys[key] = slot;
      await new Promise((r) => setTimeout(r, 60));
      if (st.refuseCreate) { slot.done = [{ error: { message: "Stripe is having trouble" } }, 500]; return send(...slot.done); }
      const metadata = {}; body.forEach((v, k) => { const m = k.match(/^metadata\[(.+)\]$/); if (m) metadata[m[1]] = v; });
      const c = { id: "cus_" + ++st.n, email: body.get("email"), livemode: true, metadata }; st.customers.push(c); slot.done = [{ ...c }]; return send(c);
    }
    if (path === "/checkout/sessions" && method === "GET") return send({ data: Object.values(st.sessions).filter((s) => s.customer === u.searchParams.get("customer") && (!u.searchParams.has("status") || s.status === u.searchParams.get("status"))).reverse().slice(0, +u.searchParams.get("limit") || 10) });
    const page = path.match(/^\/checkout\/sessions\/(cs_\w+)(\/expire)?$/), s = page && st.sessions[page[1]];
    if (s && !page[2]) return send(s);
    if (s) { if (st.onExpire) await st.onExpire(s.id); if (s.status !== "open") return send({ error: { message: "Only Checkout Sessions with a status in [\"open\"] can be expired." } }, 400); s.status = "expired"; return send(s); }
    if (path === "/checkout/sessions") { if (!st.customers.some((x) => x.id === body.get("customer") && !x.deleted)) return send(gone(body.get("customer")), 400); const id = "cs_" + ++st.n; await new Promise((r) => setTimeout(r, 20)); st.sessions[id] = { id, status: "open", created: Math.floor(Date.now() / 1000), url: "https://checkout.stripe.test/pay/" + id, customer: body.get("customer"), client_reference_id: body.get("client_reference_id"), price: body.get("line_items[0][price]"), mode: body.get("mode"), success_url: body.get("success_url") }; return send(st.sessions[id]); }
    // Portal settings. Like Stripe: made through the API they never become the account's default, a session without an id
    // uses the default, one that is switched off or unknown is refused, and an Idempotency-Key repeats the first answer.
    if (path.startsWith("/billing_portal/") && st.refusePortal && st.refusePortal(method, path)) return send({ error: { message: "Stripe is having trouble" } }, 500);
    if (path === "/billing_portal/configurations" && method === "GET") {
      const all = st.portals.slice().reverse(), from = u.searchParams.has("starting_after") ? all.findIndex((x) => x.id === u.searchParams.get("starting_after")) + 1 : 0, size = +u.searchParams.get("limit") || 10, data = all.slice(from, from + size);
      await new Promise((r) => setTimeout(r, 20)); return send({ object: "list", data, has_more: all.length > from + size });
    }
    if (path.startsWith("/billing_portal/configurations/") && method === "GET") { const c = st.portals.find((x) => x.id === path.slice(31)); return c ? send(c) : send({ error: { code: "resource_missing", message: "No such configuration" } }, 404); }
    if (path === "/billing_portal/configurations") {
      const key = init.headers["Idempotency-Key"], had = key && st.keys[key];
      if (had && had.body !== init.body) return send({ error: { type: "idempotency_error", message: "Keys can only be used with the same parameters" } }, 400);
      if (had) return had.done ? send(...had.done) : send({ error: { code: "idempotency_key_in_use", message: "Another request is using this key" } }, 409);
      const slot = { body: init.body }; if (key) st.keys[key] = slot;
      await new Promise((r) => setTimeout(r, 60));
      if (st.refusePortalCreate) { slot.done = [{ error: { message: "Stripe is having trouble" } }, 500]; return send(...slot.done); }
      const c = st.portalMake(body); slot.done = [JSON.parse(JSON.stringify(c))]; return send(c);
    }
    if (path === "/billing_portal/sessions") {
      const id = st.ignoreChoice ? null : body.get("configuration"), c = id ? st.portals.find((x) => x.id === id) : st.portals.find((x) => x.is_default);
      if (id && !c) return send({ error: { type: "invalid_request_error", code: "resource_missing", param: "configuration", message: "No such configuration: '" + id + "'" } }, 400);
      if (id && !c.active) return send({ error: { type: "invalid_request_error", param: "configuration", message: "The configuration " + id + " is not active." } }, 400);
      if (!c) return send({ error: { message: "No configuration provided and your test mode default configuration has not been created." } }, 400);
      st.portalOpened.push(c); return send({ url: "https://billing.stripe.test/p/" + body.get("customer"), configuration: c.id });
    }
    if (path.startsWith("/events/")) { const e = st.events[path.slice(8)]; return e ? send(e) : send({ error: { message: "No such event" } }, 404); }
    if (path === "/subscriptions") return send({ data: Object.values(st.subs).filter((x) => x.customer === u.searchParams.get("customer")) });
    if (path.startsWith("/subscriptions/")) { const x = st.subs[path.slice(15)]; return x ? send(x) : send({ error: { message: "No such subscription" } }, 404); }
    return send({ error: { message: "Unknown route " + path } }, 404);
  };
  // the settings Stripe would keep for a form like this one, with Stripe's own defaults for what is left out
  st.portalMake = (body, more) => {
    const on = (k) => body.get("features[" + k + "][enabled]") === "true", metadata = {}; body.forEach((v, k) => { const m = k.match(/^metadata\[(.+)\]$/); if (m) metadata[m[1]] = v; });
    const c = { id: "bpc_" + ++st.n, object: "billing_portal.configuration", active: true, is_default: false, livemode: /_live_/.test(process.env.STRIPE_SECRET_KEY || ""), metadata, features: {
      subscription_cancel: { enabled: on("subscription_cancel"), mode: body.get("features[subscription_cancel][mode]") || "at_period_end", proration_behavior: body.get("features[subscription_cancel][proration_behavior]") || "none" },
      payment_method_update: { enabled: on("payment_method_update") }, invoice_history: { enabled: on("invoice_history") } }, ...more };
    st.portals.push(c); return c;
  };
  const event = (type, object) => { const e = { id: "evt_" + ++st.n, object: "event", type, data: { object } }; st.events[e.id] = e; return e; };
  return {
    state: st,
    // what Stripe does when a member finishes paying: starts the subscription and tells HyMeta
    pay(sessionId) { const s = st.sessions[sessionId]; if (s.status !== "open") return { object: "event", id: "evt_closed" }; s.status = "complete"; const sub = { id: "sub_" + ++st.n, customer: s.customer, status: "active" }; st.subs[sub.id] = sub; return event("checkout.session.completed", { mode: "subscription", subscription: sub.id, customer: s.customer, client_reference_id: s.client_reference_id }); },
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
function start({ port = 0, pretend = false, password, key, accounts, owners, payments, open, mail, week = "after", site = "production", selling = true } = {}) {
  if (selling) process.env.MEMBERSHIP_OPEN = "1"; else delete process.env.MEMBERSHIP_OPEN; // tests sell memberships unless they say not to
  if (week === null) delete process.env.HYMETA_WEEK; else process.env.HYMETA_WEEK = String(week);
  for (const k of ["BREVO_API_KEY", "RESEND_API_KEY", "MAIL_FROM", "MAIL_ADDRESS", "SITE_URL", "MAIL_DAILY_CAP"]) delete process.env[k];
  if (mail) { process.env.BREVO_API_KEY = "pretend-mail-key"; process.env.MAIL_FROM = "hello@hymeta.test"; process.env.MAIL_ADDRESS = "1 Pretend Street, Testville, FL 00000"; }
  if (open) process.env.SITE_OPEN = "1"; else delete process.env.SITE_OPEN;
  if (payments !== undefined) { if (payments) process.env.STRIPE_SECRET_KEY = "sk_test_pretend"; else delete process.env.STRIPE_SECRET_KEY; }
  process.env.VERCEL_ENV = site; // the host says which copy of the site this is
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
      // The host's headers and rewrites, read from vercel.json so the two can never differ. Like the host,
      // a file in web/ wins over a rewrite, and a header rule matches the address as it was asked for.
      for (const h of HOST.headers) if (new RegExp("^" + h.source + "$").test(u.pathname)) h.headers.forEach(({ key, value }) => res.setHeader(key, value));
      const isFile = (p) => { const f = path.join(root, "web", path.normalize(p)); return f.startsWith(path.join(root, "web") + path.sep) && fs.existsSync(f) && !fs.statSync(f).isDirectory(); };
      let rewritten = null;
      if (!isFile(u.pathname)) for (const r of HOST.rewrites) {
        const m = u.pathname.match(new RegExp("^" + r.source.replace(/[.]/g, "\\.").replace(/:[a-z]+/g, "([^/]+)") + "$"));
        if (m) {
          let i = 1; rewritten = r.destination.replace(/:[a-z]+/g, () => encodeURIComponent(decodeURIComponent(m[i++])));
          break;
        }
      }
      // Like the host, a rewritten request keeps the address the visitor asked for in req.url, with the
      // rewrite's own ?query added to the visitor's (the host keeps both).
      let target = u.pathname;
      if (rewritten) { const to = new URL(rewritten, "http://localhost"); target = to.pathname; u.searchParams.forEach((v, k) => { if (!to.searchParams.has(k)) to.searchParams.append(k, v); }); req.url = u.pathname + to.search; }
      const name = (target.match(/^\/api\/([a-z]+)$/) || [])[1];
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
module.exports = { start, pretendCurseForge, pretendMail };
if (require.main === module) start({ port: +process.env.PORT || 3000, selling: process.env.MEMBERSHIP_OPEN === "1" }).then((s) => console.log("HyMeta is running at " + s.url));
