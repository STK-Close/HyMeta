// Draws the HyMeta app icon (a pixel backpack, for "playpack") and saves every size the web and Apple need.
// The backpack is cream with a thin dark edge, so it still reads when an iPhone in dark mode darkens the gold
// tile (Ligia, December 2026). tests/icon.test.js checks the colours.
// web/mark.svg is the earlier dark backpack, kept byte for byte: the front page header, the doc pages and the
// adverts (promo/promo.config.js) still show it, and web/og.png was drawn with it. This script leaves those alone;
// `--og` redraws og.png from web/mark.svg.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const MARK = ["...####...","..#....#..",".########.","##########","##########","##oooooo##","##o####o##","##oooooo##","##########",".########."];
const GOLD = "#f2b94b", GOLD_DEEP = "#e0a431", CREAM = "#fff4dc", EDGE = "#1d1503", POCKET = "#7a5200";
const EDGE_W = 16;   // the dark edge, in the 1024 drawing: about 3 px on a 180 px home screen icon
const each = (x0, y0, s, f) => MARK.flatMap((row, y) => [...row].map((c, x) => c === "." ? "" : f(x0 + x * s, y0 + y * s, c))).join("");
const cells = (x0, y0, s) =>
  each(x0, y0, s, (x, y) => `<rect x="${x - EDGE_W}" y="${y - EDGE_W}" width="${s + 2 * EDGE_W}" height="${s + 2 * EDGE_W}" fill="${EDGE}"/>`) +
  each(x0, y0, s, (x, y, c) => `<rect x="${x}" y="${y}" width="${s + 0.5}" height="${s + 0.5}" fill="${c === "o" ? POCKET : CREAM}"/>`);
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" shape-rendering="crispEdges">
<rect width="1024" height="1024" fill="${GOLD}"/><rect y="860" width="1024" height="164" fill="${GOLD_DEEP}"/>${cells(232, 212, 56)}</svg>`;
fs.writeFileSync(path.join(root, "web/icon.svg"), icon);
(async () => {
  const b = await chromium.launch();
  const png = async (file, w, h, html) => {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await p.setContent(`<body style="margin:0;background:#f2b94b">${html}</body>`); await p.waitForTimeout(150);
    await p.screenshot({ path: path.join(root, file), omitBackground: false }); await p.close();
  };
  const sq = (n) => `<div style="width:${n}px;height:${n}px">${icon.replace("<svg ", `<svg width="${n}" height="${n}" `)}</div>`;
  await png("store/app-icon-1024.png", 1024, 1024, sq(1024));
  await png("web/icon-512.png", 512, 512, sq(512));
  await png("web/icon-192.png", 192, 192, sq(192));
  await png("web/apple-touch-icon.png", 180, 180, sq(180));
  await png("web/favicon-32.png", 32, 32, sq(32));
  if (process.argv.includes("--og")) await png("web/og.png", 1200, 630, `<div style="width:1200px;height:630px;background:#0e1223;color:#eef1fb;display:flex;align-items:center;gap:56px;padding:0 96px;box-sizing:border-box;font-family:'Trebuchet MS',system-ui,sans-serif">
    <div style="width:260px;height:260px;border-radius:48px;overflow:hidden;flex:none">${fs.readFileSync(path.join(root, "web/mark.svg"), "utf8").replace("<svg ", '<svg width="260" height="260" ')}</div>
    <div><div style="font-size:112px;font-weight:900;line-height:1">HyMeta</div><div style="font-size:40px;margin-top:20px;color:#b9c1de">Playpacks for every way you play</div></div></div>`);
  await b.close(); console.log("Icons saved");
})();
