// Makes the HyMeta app icon, "Hex on gold" (approved by Jade on 2026-12-23), in every size the web and Apple need,
// and copies the site's icons into the brand kit (brand/hymeta/png/icons/).
// The drawing itself is scripts/make-hex-icon.py: Hex's head cut from her approved waving pose (promo/hex/hex-wave.png)
// on the gold tile. tests/icon.test.js checks the result, including that her face still shows on a dark iPhone tile.
// The front page header, the doc pages and the adverts (promo/promo.config.js) show web/icon.svg too, and the link
// preview web/og.png is redrawn here from the same icon, so every place shows Hex on gold.
// Run: node scripts/make-icons.js
const { execFileSync } = require("child_process");
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
execFileSync("python3", [path.join(__dirname, "make-hex-icon.py")], { stdio: "inherit" });
const copy = (f) => fs.copyFileSync(path.join(root, "web", f), path.join(root, "brand/hymeta/png/icons", f));
["icon.svg", "apple-touch-icon.png", "favicon-32.png", "icon-192.png", "icon-512.png"].forEach(copy);
console.log("Icons saved");
// the link preview: the icon at 512, so it stays sharp at 260 px
const icon512 = "data:image/png;base64," + fs.readFileSync(path.join(root, "web/icon-512.png")).toString("base64");
(async () => {
  const { chromium } = require("playwright");
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await p.setContent(`<body style="margin:0"><div style="width:1200px;height:630px;background:#0e1223;color:#eef1fb;display:flex;align-items:center;gap:56px;padding:0 96px;box-sizing:border-box;font-family:'Trebuchet MS',system-ui,sans-serif">
    <img src="${icon512}" alt="" style="width:260px;height:260px;border-radius:48px;flex:none;display:block">
    <div><div style="font-size:112px;font-weight:900;line-height:1">HyMeta</div><div style="font-size:40px;margin-top:20px;color:#b9c1de">Playpacks for every way you play</div></div></div></body>`);
  await p.waitForTimeout(150);
  await p.screenshot({ path: path.join(root, "web/og.png") });
  await b.close(); copy("og.png"); console.log("og.png saved");
})();
