// Makes the HyMeta app icon, "Hex on gold" (approved by Jade on 2026-12-23), in every size the web and Apple need,
// and copies the site's icons into the brand kit (brand/hymeta/png/icons/).
// The drawing itself is scripts/make-hex-icon.py: Hex's head cut from her approved waving pose (promo/hex/hex-wave.png)
// on the gold tile. tests/icon.test.js checks the result, including that her face still shows on a dark iPhone tile.
// web/mark.svg is the earlier backpack, kept byte for byte: the front page header, the doc pages and the adverts
// (promo/promo.config.js) still show it, and web/og.png was drawn with it. This script leaves those alone;
// `--og` redraws og.png from web/mark.svg.
// Run: node scripts/make-icons.js
const { execFileSync } = require("child_process");
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
execFileSync("python3", [path.join(__dirname, "make-hex-icon.py")], { stdio: "inherit" });
for (const f of ["icon.svg", "apple-touch-icon.png", "favicon-32.png", "icon-192.png", "icon-512.png"])
  fs.copyFileSync(path.join(root, "web", f), path.join(root, "brand/hymeta/png/icons", f));
console.log("Icons saved");
if (process.argv.includes("--og")) (async () => {
  const { chromium } = require("playwright");
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await p.setContent(`<body style="margin:0"><div style="width:1200px;height:630px;background:#0e1223;color:#eef1fb;display:flex;align-items:center;gap:56px;padding:0 96px;box-sizing:border-box;font-family:'Trebuchet MS',system-ui,sans-serif">
    <div style="width:260px;height:260px;border-radius:48px;overflow:hidden;flex:none">${fs.readFileSync(path.join(root, "web/mark.svg"), "utf8").replace("<svg ", '<svg width="260" height="260" ')}</div>
    <div><div style="font-size:112px;font-weight:900;line-height:1">HyMeta</div><div style="font-size:40px;margin-top:20px;color:#b9c1de">Playpacks for every way you play</div></div></div></body>`);
  await p.waitForTimeout(150);
  await p.screenshot({ path: path.join(root, "web/og.png") });
  await b.close(); console.log("og.png saved");
})();
