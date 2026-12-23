// Checks the app icon, "Hex on gold" (Jade, 2026-12-23): Hex's face on the gold tile, every size the right size and
// opaque, and her face still readable on a dark iPhone home screen. In dark mode iOS darkens the tile but keeps the
// drawing on it, so the test paints the gold over with #1c1c1e and needs most of Hex's face (60%, her skin; the eyes
// and mouth are meant to be dark) to stand out from it at 3 to 1.
// Also checks web/icon.svg carries the same picture, the manifest's icons exist at their stated sizes, and the brand
// kit copies match the site's.
// Run: node tests/icon.test.js
const fs = require("fs"), path = require("path"), zlib = require("zlib");
const root = path.join(__dirname, ".."), problems = [], bad = (m) => problems.push(m);
const GOLD = "#f2b94b", DARK_TILE = "#1c1c1e";

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const near = (a, b, t = 8) => a.every((v, i) => Math.abs(v - b[i]) <= t);

// A small PNG reader (8-bit RGB or RGBA, not interlaced), enough for the icons make-hex-icon.py saves.
function readPng(b, name) {
  let p = 8, w, h, type, idat = [];
  while (p < b.length) { const len = b.readUInt32BE(p), t = b.toString("ascii", p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (t === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9]; if (d[8] !== 8 || d[12] !== 0) throw new Error(name + ": unexpected PNG format"); }
    if (t === "IDAT") idat.push(d); p += 12 + len; }
  const bpp = type === 6 ? 4 : type === 2 ? 3 : 0; if (!bpp) throw new Error(name + ": not RGB or RGBA");
  const raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) { const f = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) { const a = i >= bpp ? out[y * stride + i - bpp] : 0, up = y ? out[(y - 1) * stride + i] : 0, c = y && i >= bpp ? out[(y - 1) * stride + i - bpp] : 0;
      const pr = () => { const q = a + up - c, pa = Math.abs(q - a), pb = Math.abs(q - up), pc = Math.abs(q - c); return pa <= pb && pa <= pc ? a : pb <= pc ? up : c; };
      out[y * stride + i] = (src[i] + [0, a, up, (a + up) >> 1, f === 4 ? pr() : 0][f]) & 255; } }
  const at = (x, y) => [...out.subarray(y * stride + x * bpp, y * stride + x * bpp + bpp)];
  return { w, h, at, opaque: () => { if (bpp === 3) return true; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y)[3] !== 255) return false; return true; } };
}

// Hex's face (cheeks, eyes, nose and mouth), as a share of the icon: x from 30% to 66%, y from 50% to 78%.
const FACE = [0.30, 0.50, 0.66, 0.78];
function checkIcon(name, png, size) {
  if (png.w !== size || png.h !== size) { bad(`${name} is ${png.w} by ${png.h}, not ${size}`); return; }
  if (!png.opaque()) bad(`${name} is not opaque (Apple and home screens need a solid tile)`);
  const e = Math.max(1, Math.round(size / 64));
  // The gold tile: gold at the top corners.
  for (const [x, y] of [[e, e], [size - 1 - e, e]])
    if (!near(png.at(x, y).slice(0, 3), rgb(GOLD))) bad(`${name} has no gold tile: ${hex(png.at(x, y).slice(0, 3))} at ${x},${y}, wanted ${GOLD}`);
  // No darker bottom band (removed 2026-12-23, Jade's call): the bottom rows, edge to edge, are the same gold as the top
  // left corner. Checked across the full width of the bottom 12% (the old band was the bottom 16%), a few pixels in.
  const top = png.at(e, e).slice(0, 3);
  let off = null;
  for (let y = Math.floor(size * 0.88); y < size - e && !off; y++) for (let x = e; x < size - e; x++)
    if (!near(png.at(x, y).slice(0, 3), top, 3)) { off = [x, y]; break; }
  if (off) bad(`${name} has a bottom band: ${hex(png.at(off[0], off[1]).slice(0, 3))} at ${off[0]},${off[1]}, wanted the top's gold ${hex(top)}`);
  if (size < 64) return; // the favicon is too small to measure a face in; the larger sizes cover the drawing
  // iPhone dark mode: the gold tile turns dark, the drawing stays. Paint tile pixels #1c1c1e, then read the face.
  let green = 0, standsOut = 0, n = 0;
  for (let y = Math.floor(FACE[1] * size); y < Math.ceil(FACE[3] * size); y++) for (let x = Math.floor(FACE[0] * size); x < Math.ceil(FACE[2] * size); x++) {
    let c = png.at(x, y).slice(0, 3); n++;
    if (near(c, rgb(GOLD), 12)) c = rgb(DARK_TILE);
    if (c[1] > c[0] + 10 && c[1] > c[2] + 30) green++;
    if (ratio(c, rgb(DARK_TILE)) >= 3) standsOut++;
  }
  const g = green / n, s = standsOut / n;
  if (size === 180) console.log(`  ${name}: face region ${Math.round(g * 100)}% Hex green; on a dark tile ${Math.round(s * 100)}% of it stands out at 3 to 1 or more`);
  if (g < 0.4) bad(`${name} does not show Hex's face: only ${Math.round(g * 100)}% of the face region is her green (needs 40%). Run node scripts/make-icons.js`);
  if (s < 0.6) bad(`${name} fails on a dark home screen: with the tile at ${DARK_TILE}, only ${Math.round(s * 100)}% of Hex's face stands out at 3 to 1 (needs 60%)`);
}
const file = (f) => fs.readFileSync(path.join(root, f));
for (const [f, size] of [["store/app-icon-1024.png", 1024], ["web/icon-512.png", 512], ["web/icon-192.png", 192], ["web/apple-touch-icon.png", 180], ["web/favicon-32.png", 32]])
  checkIcon(f, readPng(file(f), f), size);

// web/icon.svg, the tab icon, carries the same picture as a PNG inside it.
const svg = file("web/icon.svg").toString("utf8");
const data = /href="data:image\/png;base64,([A-Za-z0-9+/=]+)"/.exec(svg);
if (!data || !/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(svg)) bad("web/icon.svg is not an SVG with Hex's picture inside: run node scripts/make-icons.js");
else checkIcon("web/icon.svg", readPng(Buffer.from(data[1], "base64"), "web/icon.svg"), 128);

// The manifest's icons exist at the sizes it states.
const manifest = JSON.parse(file("web/manifest.webmanifest"));
for (const i of manifest.icons) { const png = readPng(file("web/" + i.src), i.src); if (`${png.w}x${png.h}` !== i.sizes) bad(`web/manifest.webmanifest says ${i.src} is ${i.sizes}, it is ${png.w}x${png.h}`); }

// The brand kit keeps exact copies of the site's icons.
for (const f of ["icon.svg", "apple-touch-icon.png", "favicon-32.png", "icon-192.png", "icon-512.png"])
  if (!file("web/" + f).equals(file("brand/hymeta/png/icons/" + f))) bad(`brand/hymeta/png/icons/${f} is not the same as web/${f}: run node scripts/make-icons.js`);

console.log(problems.length ? problems.join("\n") : "ICON OK");
process.exit(problems.length ? 1 : 0);
