// Publishes HyMeta's teaser pictures: the general adverts only (promo/promo.config.js GENERAL), never a playpack's.
//   node scripts/publish-teasers.js           copy them to web/media/<shape>/<id>.jpg, run the media check, publish its report
//   node scripts/publish-teasers.js --check   only check what is published (npm test runs this; it changes nothing)
// make-promo.js runs the first form after every drawing, so the weekly run keeps the published copies current.
// The poster reads https://hymeta.vercel.app/media/check/report.json and posts a picture only if its item passed.
const path = require("path"), fs = require("fs"), crypto = require("crypto");
const ROOT = path.join(__dirname, ".."), config = require("../promo/promo.config.js");
const OUT = path.join(ROOT, "promo", "out"), STAGE = path.join(ROOT, "promo", "teasers", "out"), PUB = path.join(ROOT, "web", "media");
const ids = config.GENERAL.map((g) => g.id), shapes = Object.keys(config.brand.shapes);
const SKIP = new Set(require("../promo/teasers/promo.config.js").skip || []), wanted = (sh, id) => !SKIP.has(sh + "/" + id);
const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");

function publish() {
  const manifest = JSON.parse(fs.readFileSync(path.join(OUT, "manifest.json"), "utf8")), pictures = {};
  for (const dir of [STAGE, ...shapes.map((sh) => path.join(PUB, sh))]) fs.rmSync(dir, { recursive: true, force: true });
  for (const sh of shapes) for (const id of ids) {
    const rel = sh + "/" + id + ".jpg", from = path.join(OUT, rel);
    if (!fs.existsSync(from) || !wanted(sh, id)) continue; // not drawn in this shape, or left out of the teaser set
    for (const to of [path.join(STAGE, rel), path.join(PUB, rel)]) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); }
    if (manifest.pictures[rel]) pictures[rel] = manifest.pictures[rel];
  }
  fs.writeFileSync(path.join(STAGE, "manifest.json"), JSON.stringify({ ...manifest, pictures }, null, 1) + "\n");
  return require("../promo/tool/media-check").load(path.join(ROOT, "promo", "teasers", "promo.config.js")).all();
}

// What is in web/media must be exactly the passing general pictures, the same files as promo/out, and the report must say so.
function check() {
  const problems = [], bad = (m) => problems.push(m), general = new Set(ids), published = [];
  if (!fs.existsSync(PUB)) return ["web/media is missing. Run node scripts/publish-teasers.js"];
  for (const entry of fs.readdirSync(PUB)) {
    const d = path.join(PUB, entry);
    if (entry === "check") continue;
    if (!shapes.includes(entry) || !fs.statSync(d).isDirectory()) { bad("web/media holds something that is not a teaser picture: " + entry); continue; }
    for (const f of fs.readdirSync(d)) {
      const id = f.replace(/\.jpg$/, ""), rel = entry + "/" + f;
      if (!general.has(id) || !f.endsWith(".jpg")) { bad("web/media/" + rel + " is not a general advert; a playpack's advert goes out only in its own week"); continue; }
      if (!wanted(entry, id)) { bad("web/media/" + rel + " is left out of the teaser set (promo/teasers/promo.config.js skip) but was published"); continue; }
      published.push("web/media/" + rel);
      const src = path.join(OUT, rel);
      if (!fs.existsSync(src) || sha(src) !== sha(path.join(d, f))) bad("web/media/" + rel + " is not the same as promo/out/" + rel + ". Run node scripts/publish-teasers.js");
    }
  }
  for (const sh of shapes) for (const id of ids) if (wanted(sh, id) && fs.existsSync(path.join(OUT, sh, id + ".jpg")) && !published.includes("web/media/" + sh + "/" + id + ".jpg")) bad("the general advert " + sh + "/" + id + " is not published in web/media");
  // a teaser may show playpacks that are already out, never one that is still to come
  const weeks = require("../lib/weeks"), catalog = require("../lib/catalog"), out = new Set(weeks.schedule().released), manifest = JSON.parse(fs.readFileSync(path.join(OUT, "manifest.json"), "utf8"));
  for (const p of published) { const texts = (manifest.pictures[p.replace("web/media/", "")] || {}).texts || []; for (const id of Object.keys(catalog.packs)) if (!out.has(id) && texts.includes(catalog.packs[id].name)) bad(p + " shows " + catalog.packs[id].name + ", a playpack that is not out yet"); }
  const rf = path.join(PUB, "check", "report.json");
  if (!fs.existsSync(rf)) { bad("web/media/check/report.json is missing"); return problems; }
  const items = JSON.parse(fs.readFileSync(rf, "utf8")).items || [];
  for (const it of items) {
    if (!it.published || !published.includes(it.published)) bad("the report lists " + it.file + " without a published teaser picture");
    else if (fs.existsSync(path.join(ROOT, it.published)) && sha(path.join(ROOT, it.published)) !== it.sha256) bad("the report's fingerprint for " + it.published + " does not match the published file");
    if (it.pass !== true) bad("the report says " + it.file + " did not pass: " + (it.problems || []).join("; "));
  }
  for (const p of published) if (!items.some((it) => it.published === p)) bad("the report does not cover " + p);
  for (const f of fs.readdirSync(path.join(PUB, "check"))) { const m = /^promo-out-([a-z]+)-(.+)-sheet\.png$/.exec(f); if (f.endsWith(".png") && (!m || !general.has(m[2]) || !wanted(m[1], m[2]))) bad("web/media/check holds a contact sheet that is not a general advert: " + f); }
  return problems;
}

module.exports = { publish, check };
if (require.main === module) {
  try {
    if (process.argv[2] !== "--check") { const r = publish(); console.log("teasers: " + r.items.filter((i) => i.pass).length + " of " + r.items.length + " general pictures passed the media check and are in web/media"); if (r.problems.length) { console.log("TEASER MEDIA PROBLEMS\n" + r.problems.join("\n")); process.exit(1); } }
    const problems = check();
    if (problems.length) { console.log("TEASER PROBLEMS\n" + problems.join("\n")); process.exit(1); }
    console.log("teasers: web/media holds only general adverts, each the same as promo/out, and every one passed the media check");
  } catch (e) { console.error(String(e.message || e)); process.exit(1); }
}
