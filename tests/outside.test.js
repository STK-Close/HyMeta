// Checks that a visit to HyMeta contacts no other company: the fonts are HyMeta's own files, and mod
// pictures come through HyMeta's own picture route, which only fetches from CurseForge's picture host,
// passes on pictures only, caps their size and saves nothing. Uses the pretend CurseForge.
// Run: node tests/outside.test.js
const fs = require("fs"), path = require("path");
const { start, pictureCalls } = require("../scripts/dev-server");
const root = path.join(__dirname, "..");
(async () => {
  const problems = [], bad = (m) => problems.push(m);
  const server = await start({ pretend: true, password: "gate-pass-1", key: "pretend-key" });
  const jar = {};
  const get = async (p, opts) => {
    let r; try { r = await fetch(server.url + p, { ...opts, headers: { Cookie: Object.entries(jar).map(([k, v]) => k + "=" + v).join("; "), "User-Agent": "visitor-browser/1.0", ...((opts && opts.headers) || {}) } }); } catch (e) { return { status: 0, headers: new Headers(), body: Buffer.alloc(0), broke: true }; }
    (r.headers.getSetCookie ? r.headers.getSetCookie() : []).forEach((c) => { const [k, v] = c.split(";")[0].split("="); jar[k] = v; });
    let body = Buffer.alloc(0), broke = false;
    try { body = Buffer.from(await r.arrayBuffer()); } catch (e) { broke = true; }
    return { status: r.status, headers: r.headers, body, broke };
  };

  // ----- pictures -----
  if ((await get("api/mods?pic=%2Fpretend%2F1001.png")).status !== 401) bad("the picture route works for a visitor who has not entered the site");
  await fetch(server.url + "api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: "gate-pass-1" }) })
    .then((r) => r.headers.getSetCookie().forEach((c) => { const [k, v] = c.split(";")[0].split("="); jar[k] = v; }));
  const ok = await get("api/mods?pic=" + encodeURIComponent("/pretend/1001.png"));
  if (ok.status !== 200 || ok.headers.get("content-type") !== "image/png" || ok.body.length < 60 || ok.body.slice(1, 4).toString() !== "PNG") bad("a mod picture did not come through: " + ok.status + " " + ok.headers.get("content-type"));
  const cache = String(ok.headers.get("cache-control"));
  if (!/private/.test(cache) || !/max-age=\d+/.test(cache) || /public|s-maxage/.test(cache)) bad("the picture's cache setting lets a shared cache keep it, or sets none: " + cache);
  if (ok.headers.get("x-content-type-options") !== "nosniff") bad("pictures are sent without nosniff");
  const call = pictureCalls[pictureCalls.length - 1] || { headers: {} };
  if (call.path !== "/pretend/1001.png" || call.redirect !== "manual") bad("the picture was fetched from the wrong place or follows redirects: " + JSON.stringify(call));
  if (Object.keys(call.headers).some((h) => /cookie|user-agent|forwarded|referer|x-real-ip/i.test(h))) bad("a visitor's details were passed on to CurseForge: " + Object.keys(call.headers).join(", "));
  for (const [what, p] of [["a page that is not a picture", "/pretend/page.png"], ["an SVG drawing", "/pretend/drawing.svg"], ["a redirect to another host", "/pretend/moved.png"], ["a missing picture", "/pretend/missing.png"]]) {
    const r = await get("api/mods?pic=" + encodeURIComponent(p));
    if (r.status === 200) bad("the picture route passed on " + what);
  }
  const huge = await get("api/mods?pic=" + encodeURIComponent("/pretend/huge.png"));
  if (!huge.broke && huge.body.length > require("../api/mods").PIC_MAX) bad("a picture over the size cap was passed on whole (" + huge.body.length + " bytes)");
  const before = pictureCalls.length;
  for (const p of ["https://evil.example/x.png", "//evil.example/x.png", "@evil.example/x.png", "/../secret.png", "/a/%2e%2e/b.png", "/x.png?y=1", "/x.png#y", "", "/" + "a".repeat(400) + ".png", "\\\\evil.example\\x.png",
    "/a/%2E%2E/b.png", "/a%2fb.png", "/a%5Cb.png", "/a\\b.png", "/a/./b.png", "/a b/../c [1].png", "/a/%00.png", "/a/%zz.png", "/a/b.png/", "/a/\n.png"]) {
    const r = await get("api/mods?pic=" + encodeURIComponent(p));
    if (r.status !== 400) bad("the picture route accepted an odd address: " + JSON.stringify(p) + " (" + r.status + ")");
  }
  if (pictureCalls.length !== before) bad("an odd address still made a request to the picture host");
  // a picture whose name holds spaces or brackets comes through, written either way, and is asked for properly encoded
  for (const p of ["/pretend/My Mod [1] (new).png", "/pretend/My%20Mod%20%5B1%5D%20(new).png"]) {
    const r = await get("api/mods?pic=" + encodeURIComponent(p)), asked = (pictureCalls[pictureCalls.length - 1] || {}).path;
    if (r.status !== 200 || r.body.slice(1, 4).toString() !== "PNG") bad("a picture with spaces or brackets in its name did not come through: " + JSON.stringify(p) + " (" + r.status + ")");
    else if (asked !== "/pretend/My%20Mod%20%5B1%5D%20(new).png") bad("a picture with spaces or brackets was asked for under the wrong name: " + asked);
  }
  // other sites cannot show HyMeta's pictures through this route: a request that says it comes from another site is refused
  const pic = "api/mods?pic=" + encodeURIComponent("/pretend/1001.png"), here = server.url.replace(/\/$/, ""), asked = pictureCalls.length;
  for (const [what, headers] of [["another site (Sec-Fetch-Site)", { "Sec-Fetch-Site": "cross-site" }], ["a sister site (Sec-Fetch-Site)", { "Sec-Fetch-Site": "same-site" }], ["an address typed elsewhere (Sec-Fetch-Site)", { "Sec-Fetch-Site": "none" }],
    ["another site (Origin)", { Origin: "https://evil.example" }], ["a hidden origin", { Origin: "null" }], ["another site (Referer)", { Referer: "https://evil.example/page.html" }],
    ["a look-alike address (Referer)", { Referer: here + ".evil.example/" }], ["another site, with a same-site claim beside it", { "Sec-Fetch-Site": "same-origin", Origin: "https://evil.example" }]]) {
    const r = await get(pic, { headers });
    if (r.status !== 403 || r.body.length) bad("the picture route served a picture to " + what + " (" + r.status + ")");
  }
  if (pictureCalls.length !== asked) bad("a request from another site still made a request to the picture host");
  for (const [what, headers] of [["HyMeta's own page", { "Sec-Fetch-Site": "same-origin", Referer: here + "/" }], ["HyMeta's own page (Origin)", { Origin: here }]]) {
    const r = await get(pic, { headers });
    if (r.status !== 200) bad("the picture route refused " + what + " (" + r.status + ")");
  }
  const page = require("../lib/page");
  if (!/function picUrl/.test(page) || /logo:safeUrl\(m\.logo/.test(page)) bad("the app still points its mod pictures straight at CurseForge");

  // ----- fonts -----
  const sources = { "the app": page, "the legal pages": require("../lib/shell").shell("x", ""), "the front door": require("../lib/front")(false) };
  for (const [name, html] of Object.entries(sources)) {
    if (/fonts\.googleapis|fonts\.gstatic|https:\/\/[^"' ]*\.(woff2?|ttf|css)\b/.test(html)) bad(name + " still loads fonts from another company");
    if (!html.includes('href="/fonts/fonts.css"')) bad(name + " does not load HyMeta's own fonts");
  }
  const css = await get("fonts/fonts.css");
  if (css.status !== 200) bad("the font stylesheet is missing");
  const files = [...css.body.toString().matchAll(/url\((\/fonts\/[^)]+\.woff2)\)/g)].map((m) => m[1]);
  if (files.length < 8 || !/Grandstander/.test(css.body) || !/Atkinson Hyperlegible/.test(css.body)) bad("the font stylesheet does not cover both fonts: " + files.length + " files");
  for (const f of new Set(files)) { const r = await get(f.slice(1)); if (r.status !== 200 || r.body.slice(0, 4).toString() !== "wOF2" || r.headers.get("content-type") !== "font/woff2") bad("font file missing or not a font: " + f); }
  for (const lic of ["OFL-Grandstander.txt", "OFL-AtkinsonHyperlegible.txt"]) if (!/SIL Open Font License/.test(fs.readFileSync(path.join(root, "web/fonts", lic), "utf8"))) bad("the font licence is missing: " + lic);
  // the page's own rules allow nothing from another company
  for (const f of ["api/app.js", "api/mail.js"]) { const csp = (fs.readFileSync(path.join(root, f), "utf8").match(/Content-Security-Policy", "([^"]+)"/) || [])[1] || ""; if (/https?:/.test(csp)) bad(f + " still allows another company's address: " + csp); }

  server.close();
  console.log(problems.length ? problems.join("\n") : "OUTSIDE OK");
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error("FAILED", e); process.exit(1); });
