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
  const closedRobots = await get("robots.txt");
  if (closedRobots.body !== "User-agent: *\nDisallow: /\n") bad("private: robots.txt is not the same block-everyone file as before: " + JSON.stringify(closedRobots.body));
  if ((await get("sitemap.xml")).status !== 404) bad("private: a sitemap is served while the site is private");
  if (!/noindex/.test((await get("api/health")).robots)) bad("private: /api/health is not noindex");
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
  for (const [src, dest] of [["/robots.txt", "/api/app?file=robots"], ["/sitemap.xml", "/api/app?file=sitemap"], ["/terms.html", "/api/app?doc=terms"], ["/help.html", "/api/app?doc=help"]])
    if (!host.rewrites.some((r) => r.source === src && r.destination === dest)) bad("the host is not told where " + src + " goes (vercel.json)");
  // a file in web/ would be served instead of the server's answer
  for (const f of ["robots.txt", "sitemap.xml", "terms.html", "privacy.html", "rules.html", "help.html", "credits.html"]) if (fs.existsSync(path.join(__dirname, "../web", f))) bad("web/" + f + " exists, so the host would serve it instead of following SITE_OPEN");

  console.log(problems.length ? problems.join("\n") : "SEO OK");
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error("FAILED", e); process.exit(1); });
