// Checks what search engines and AI crawlers are told (owner's decision, 2026-12-24, errand H11).
// Private site: every page says noindex, robots.txt blocks everyone exactly as before, and there is no sitemap.
// Open site: the public pages may be listed, the app, the email pages and every /api route still say noindex,
// robots.txt keeps the AI crawlers out, and the sitemap lists the public pages and only released playpacks.
// Run: node tests/seo.test.js
const fs = require("fs"), path = require("path");
const { start } = require("../scripts/dev-server");
(async () => {
  const problems = [], bad = (m) => problems.push(m);
  const host = JSON.parse(fs.readFileSync(path.join(__dirname, "../vercel.json"), "utf8"));
  const PUBLIC = ["", "p/gone-fishing", "terms.html", "privacy.html", "rules.html", "help.html", "credits.html"];
  const metaRobots = (html) => (html.match(/<meta name="robots" content="([^"]*)"/) || [])[1] || "";
  const fetchAll = async (server) => {
    const get = async (p, cookie) => { const r = await fetch(server.url + p, { redirect: "manual", headers: cookie ? { cookie } : {} }); return { status: r.status, body: await r.text(), robots: r.headers.get("x-robots-tag") || "", type: r.headers.get("content-type") || "" }; };
    return get;
  };

  // ---- private (today) ----
  let server = await start({ pretend: true, password: "gate-pass-1", key: "pretend-key", week: 0 });
  process.env.SITE_URL = "https://hymeta.test"; // set after start(), which clears it
  let get = await fetchAll(server);
  for (const p of PUBLIC) {
    const r = await get(p);
    if (r.status !== 200 || !/noindex/.test(r.robots) || !/noindex/.test(metaRobots(r.body))) bad("private: /" + p + " does not tell search engines to stay away (status " + r.status + ", header '" + r.robots + "', tag '" + metaRobots(r.body) + "')");
  }
  for (const p of PUBLIC) if (/rel="canonical"/.test((await get(p)).body)) bad("private: /" + p + " carries a canonical tag");
  const closedRobots = await get("robots.txt");
  if (closedRobots.body !== "User-agent: *\nDisallow: /\n") bad("private: robots.txt is not the same block-everyone file as before: " + JSON.stringify(closedRobots.body));
  if ((await get("sitemap.xml")).status !== 404) bad("private: a sitemap is served while the site is private");
  if (!/noindex/.test((await get("api/health")).robots)) bad("private: /api/health is not noindex");
  const closedDoor = (await get("")).body;
  for (const q of ["?doc=terms", "?file=robots", "?file=sitemap", "?doc=help&file=robots"]) {
    const r = await get(q);
    if (r.status !== 200 || r.body !== closedDoor) bad("private: /" + q + " shows something other than the front door");
  }
  server.close();

  // ---- open ----
  server = await start({ pretend: true, key: "pretend-key", week: 0, open: true });
  process.env.SITE_URL = "https://hymeta.test";
  get = await fetchAll(server);
  for (const p of PUBLIC) {
    const r = await get(p);
    if (r.status !== 200 || /noindex/.test(r.robots) || /noindex/.test(metaRobots(r.body)) || metaRobots(r.body) !== "index, follow") bad("open: /" + p + " is not open to search engines (status " + r.status + ", header '" + r.robots + "', tag '" + metaRobots(r.body) + "')");
  }
  // still private, even when open
  const inside = await get("", "hymeta_in=1");
  if (!/id="view"|hymeta-server/.test(inside.body) || !/noindex/.test(inside.robots) || !/noindex/.test(metaRobots(inside.body))) bad("open: the app itself (after Come in) is not noindex");
  const missing = await get("p/no-such-pack");
  if (missing.status !== 404 || !/noindex/.test(missing.robots) || !/noindex/.test(metaRobots(missing.body))) bad("open: a missing playpack page is not noindex");
  const early = require("../lib/catalog").rota[1];
  if ((await get("p/" + early)).status !== 404) bad("open: next week's playpack can be opened");
  for (const p of ["api/mail?reset=whatever", "api/mail?unsub=whatever", "api/health", "api/account", "api/billing", "api/login", "api/mods"]) {
    const r = await get(p);
    if (!/noindex/.test(r.robots)) bad("open: /" + p + " is not noindex (header '" + r.robots + "')");
    if (/text\/html/.test(r.type) && !/noindex/.test(metaRobots(r.body))) bad("open: the page at /" + p + " has no noindex tag");
  }
  // a visitor's own ?query never picks a page, and /api/app asked for directly is never listed
  const door = await get("");
  for (const q of ["?doc=terms", "?file=robots", "?file=sitemap"]) {
    const r = await get(q);
    if (r.status !== 200 || !/id="come-in"|Come in/.test(r.body) || /doc-title|User-agent|<urlset/.test(r.body)) bad("open: /" + q + " shows something other than the front door");
  }
  for (const p of ["api/app", "api/app?doc=terms", "api/app?file=robots", "api/app?p=gone-fishing", "api/app?door=1"]) {
    const r = await get(p);
    if (!/noindex/.test(r.robots) || /index, follow/.test(r.robots) || /doc-title|User-agent/.test(r.body)) bad("open: /" + p + " asked for directly is not noindex, or shows a page it should not (header '" + r.robots + "')");
  }
  // fail safe: if the host ever hands over the rewritten path instead of the visitor's, / still opens the front door, unlisted
  { const r = await get("api/app"); if (r.status !== 200 || !/id="come-in"/.test(r.body) || !/noindex/.test(metaRobots(r.body))) bad("open: without the visitor's path, the front door does not load unlisted"); }
  // a visitor's own headers never pick a page either
  for (const [k, v] of [["x-hymeta-route", "doc-terms"], ["x-matched-path", "/terms.html"], ["x-forwarded-uri", "/terms.html"]]) {
    const r = await fetch(server.url + "api/app", { headers: { [k]: v } }), body = await r.text();
    if (/doc-title/.test(body) || /index, follow/.test(r.headers.get("x-robots-tag") || "")) bad("open: the header " + k + " picks a page or makes /api/app listed");
  }
  const dup = await get("p/gone-fishing?doc=terms");
  if (dup.status !== 200 || /doc-title/.test(dup.body) || !/id="pack-name"/.test(dup.body)) bad("open: /p/gone-fishing?doc=terms is not the playpack page");
  // canonical tags: on every listed page, pointing at its own address; never on a page that is not listed
  const canon = (html) => (html.match(/<link rel="canonical" href="([^"]*)">/) || [])[1] || "";
  for (const [p, want] of [["", "https://hymeta.test/"], ["terms.html", "https://hymeta.test/terms.html"], ["help.html", "https://hymeta.test/help.html"], ["p/gone-fishing", "https://hymeta.test/p/gone-fishing"], ["p/gone-fishing?doc=terms", "https://hymeta.test/p/gone-fishing"]])
    if (canon((await get(p)).body) !== want) bad("open: /" + p + " does not name " + want + " as its one address (found '" + canon((await get(p)).body) + "')");
  for (const p of ["?door=1", "p/no-such-pack", "api/app", "api/mail?reset=whatever"]) if (canon((await get(p)).body)) bad("open: /" + p + " carries a canonical tag but is not listed");
  if (canon((await get("", "hymeta_in=1")).body)) bad("open: the app itself carries a canonical tag");
  const robots = (await get("robots.txt")).body;
  if (!/^User-agent: \*\nDisallow: \/api\/\nAllow: \/$/m.test(robots)) bad("open: robots.txt does not let search engines in while keeping /api/ out:\n" + robots);
  let AI_CRAWLERS = []; try { AI_CRAWLERS = require("../lib/robots").AI_CRAWLERS; } catch (e) { bad("lib/robots.js is missing"); }
  const aiGroup = robots.split("\n\n").find((g) => /User-agent: GPTBot/.test(g)) || "";
  for (const bot of ["GPTBot", "ClaudeBot", "CCBot", "Google-Extended", "PerplexityBot", "Bytespider"]) if (!AI_CRAWLERS.includes(bot) || !aiGroup.includes("User-agent: " + bot + "\n")) bad("open: robots.txt does not block " + bot);
  if (!/\nDisallow: \/\s*$/.test(aiGroup)) bad("open: the AI crawler block in robots.txt does not shut them out of everything");
  if (!robots.includes("Sitemap: https://hymeta.test/sitemap.xml")) bad("open: robots.txt does not point to the sitemap");
  const sm = await get("sitemap.xml");
  const locs = [...sm.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const want = ["https://hymeta.test/", "https://hymeta.test/terms.html", "https://hymeta.test/help.html", "https://hymeta.test/p/gone-fishing", "https://hymeta.test/p/cozy-farmer"];
  if (sm.status !== 200 || !/xml/.test(sm.type) || want.some((w) => !locs.includes(w))) bad("open: the sitemap does not list the public pages: " + locs.join(" "));
  if (locs.some((l) => l.endsWith("/p/" + early) || /\/api\//.test(l))) bad("open: the sitemap lists an unreleased playpack or a data route");
  server.close();

  // ---- the host (vercel.json) must not undo any of this ----
  const rule = host.headers.find((h) => h.headers.some((x) => x.key === "X-Robots-Tag"));
  const matches = (p) => !!rule && new RegExp("^" + rule.source + "$").test(p);
  for (const p of PUBLIC.concat(["robots.txt", "sitemap.xml"])) if (matches("/" + p)) bad("the host stamps noindex on /" + p + " no matter what (vercel.json)");
  for (const p of ["/api/mail", "/api/health", "/icon.svg", "/images/hex-face.jpg"]) if (!matches(p)) bad("the host no longer stamps noindex on " + p + " (vercel.json)");
  for (const src of ["/", "/p/:id", "/robots.txt", "/sitemap.xml", "/terms.html", "/privacy.html", "/rules.html", "/help.html", "/credits.html"])
    if (!host.rewrites.some((r) => r.source === src && /^\/api\/app(\?p=:id)?$/.test(r.destination))) bad("the host does not send " + src + " to the app (vercel.json)");
  // vercel.json must pass the host's own published rules (https://openapi.vercel.sh/vercel.json, read 2026-12-24),
  // or the host refuses to build. These are its rules for rewrites and headers, copied here: no network needed.
  const RULES = {
    rewrite: { keys: ["source", "destination", "transforms", "has", "missing", "statusCode", "env", "respectOriginCacheControl"], required: ["source", "destination"] },
    transform: { keys: ["type", "op", "args", "env", "fallback"], required: ["type", "op", "args"], type: ["request.path"], op: ["set"], args: /^\/(?!\/)(?![\s\S]*[?#\s\x00-\x1F\x7F])[\s\S]*$/ },
    header: { keys: ["source", "headers", "has", "missing"], required: ["source", "headers"] },
  };
  const shape = (o, rule, what) => {
    for (const k of Object.keys(o)) if (!rule.keys.includes(k)) bad(what + " has '" + k + "', which the host does not allow (vercel.json)");
    for (const k of rule.required) if (!(k in o)) bad(what + " is missing '" + k + "' (vercel.json)");
  };
  if (!Array.isArray(host.rewrites) || host.rewrites.length > 2048) bad("vercel.json rewrites is not a list the host accepts");
  host.rewrites.forEach((r, i) => {
    const what = "rewrite " + (r.source || i);
    shape(r, RULES.rewrite, what);
    if (typeof r.source !== "string" || r.source.length > 4096) bad(what + ": source must be a short text");
    if (typeof r.destination !== "string" || r.destination.length > 4096) bad(what + ": destination must be a short text");
    if ("transforms" in r) {
      if (!Array.isArray(r.transforms) || !r.transforms.length) bad(what + ": transforms must be a non-empty list");
      else r.transforms.forEach((t) => {
        shape(t, RULES.transform, what + " transform");
        if (!RULES.transform.type.includes(t.type)) bad(what + ": a rewrite transform can only be of type request.path, not " + t.type + " (vercel.json)");
        if (!RULES.transform.op.includes(t.op)) bad(what + ": a rewrite transform can only 'set', not " + t.op + " (vercel.json)");
        if (typeof t.args !== "string" || t.args.length > 2048 || !RULES.transform.args.test(t.args)) bad(what + ": a rewrite transform's args must be a plain path (vercel.json)");
      });
    }
  });
  (host.headers || []).forEach((h, i) => shape(h, RULES.header, "header rule " + (h.source || i)));
  if (matches("/api/app") === false) bad("the host does not stamp noindex on /api/app asked for directly (vercel.json)");
  // a file in web/ would be served instead of the server's answer
  for (const f of ["robots.txt", "sitemap.xml", "terms.html", "privacy.html", "rules.html", "help.html", "credits.html"]) if (fs.existsSync(path.join(__dirname, "../web", f))) bad("web/" + f + " exists, so the host would serve it instead of following SITE_OPEN");

  console.log(problems.length ? problems.join("\n") : "SEO OK");
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error("FAILED", e); process.exit(1); });
