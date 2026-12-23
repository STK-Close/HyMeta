// Checks the app icon stays readable on a dark iPhone home screen. In dark mode iOS darkens the gold tile but keeps
// the drawing on it, so the backpack must be light, with a dark edge that still shows against the gold.
// Needs at least 3 to 1 contrast: backpack against a dark tile (#1c1c1e and #000) and against its edge, edge against gold.
// Also checks the shipped PNGs carry the same light backpack, and that the brand kit copies match the site's.
// Run: node tests/icon.test.js
const fs = require("fs"), path = require("path"), zlib = require("zlib");
const root = path.join(__dirname, ".."), problems = [], bad = (m) => problems.push(m);
const GOLD = "#f2b94b", TILES = ["#f2b94b", "#e0a431"];

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// Paint web/icon.svg's rectangles onto a 1024 grid, in order, the way a browser would.
const svg = fs.readFileSync(path.join(root, "web/icon.svg"), "utf8");
const N = 1024, grid = new Array(N * N).fill(null);
for (const m of svg.matchAll(/<rect ([^>]*)\/>/g)) {
  const a = (k, d) => { const v = new RegExp("\\b" + k + '="([^"]*)"').exec(m[1]); return v ? Number(v[1]) : d; };
  const fill = /fill="(#[0-9a-fA-F]{6})"/.exec(m[1])[1].toLowerCase();
  const x0 = Math.max(0, Math.round(a("x", 0))), y0 = Math.max(0, Math.round(a("y", 0)));
  const x1 = Math.min(N, Math.round(a("x", 0) + a("width", N))), y1 = Math.min(N, Math.round(a("y", 0) + a("height", N)));
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) grid[y * N + x] = fill;
}
const isTile = (f) => TILES.includes(f);
// The backpack's body: the commonest colour drawn on the tile.
const counts = {};
for (const f of grid) if (f && !isTile(f)) counts[f] = (counts[f] || 0) + 1;
const body = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
// The edge: the colour that meets the gold tile all round the drawing.
const edges = {};
for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
  const f = grid[y * N + x]; if (f === null || isTile(f)) continue;
  if ([grid[y * N + x - 1], grid[y * N + x + 1], grid[(y - 1) * N + x], grid[(y + 1) * N + x]].some(isTile)) edges[f] = (edges[f] || 0) + 1;
}
const edge = Object.keys(edges).sort((a, b) => edges[b] - edges[a])[0];
if (!body || !edge) bad("the icon has no drawing on its tile");
else {
  const checks = [["the backpack against a dark tile (#1c1c1e)", body, "#1c1c1e"], ["the backpack against a black tile", body, "#000000"],
    ["the backpack against its dark edge", body, edge], ["the dark edge against the gold tile", edge, GOLD]];
  for (const [what, a, b] of checks) { const r = ratio(rgb(a), rgb(b)); console.log(`  ${what}: ${r.toFixed(1)} to 1 (${a} on ${b})`); if (r < 3) bad(`the icon fails on a dark home screen: ${what} is only ${r.toFixed(1)} to 1 (needs 3)`); }
  if (lum(rgb(body)) <= lum(rgb(edge))) bad(`the backpack (${body}) is not lighter than its edge (${edge})`);
}

// A small PNG reader (8-bit RGB or RGBA, not interlaced), enough for the icons make-icons.js saves.
function readPng(file) {
  const b = fs.readFileSync(file); let p = 8, w, h, type, idat = [];
  while (p < b.length) { const len = b.readUInt32BE(p), t = b.toString("ascii", p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (t === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9]; if (d[8] !== 8 || d[12] !== 0) throw new Error(file + ": unexpected PNG format"); }
    if (t === "IDAT") idat.push(d); p += 12 + len; }
  const bpp = type === 6 ? 4 : type === 2 ? 3 : 0; if (!bpp) throw new Error(file + ": not RGB or RGBA");
  const raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) { const f = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) { const a = i >= bpp ? out[y * stride + i - bpp] : 0, up = y ? out[(y - 1) * stride + i] : 0, c = y && i >= bpp ? out[(y - 1) * stride + i - bpp] : 0;
      const pr = () => { const q = a + up - c, pa = Math.abs(q - a), pb = Math.abs(q - up), pc = Math.abs(q - c); return pa <= pb && pa <= pc ? a : pb <= pc ? up : c; };
      out[y * stride + i] = (src[i] + [0, a, up, (a + up) >> 1, f === 4 ? pr() : 0][f]) & 255; } }
  return { w, h, at: (x, y) => [...out.subarray(y * stride + x * bpp, y * stride + x * bpp + bpp)] };
}
// Middle of the backpack's body in the 1024 drawing (row 4, column 5 of the 10 by 10 backpack at 232, 212, 56 a cell).
const MID = [232 + 5 * 56 + 28, 212 + 4 * 56 + 28];
for (const [file, size] of [["web/apple-touch-icon.png", 180], ["web/icon-192.png", 192], ["web/icon-512.png", 512]]) {
  const png = readPng(path.join(root, file));
  if (png.w !== size || png.h !== size) { bad(`${file} is ${png.w} by ${png.h}, not ${size}`); continue; }
  const px = png.at(Math.floor(MID[0] * size / N), Math.floor(MID[1] * size / N)), corner = png.at(2, 2);
  if (px.length === 4 && px[3] !== 255 || corner.length === 4 && corner[3] !== 255) bad(`${file} is not opaque`);
  if (ratio(px.slice(0, 3), rgb("#1c1c1e")) < 3) bad(`${file} still has a dark backpack (${hex(px.slice(0, 3))}): run node scripts/make-icons.js`);
}

// The brand kit keeps exact copies of the site's icons.
for (const f of ["icon.svg", "apple-touch-icon.png", "favicon-32.png", "icon-192.png", "icon-512.png"])
  if (!fs.readFileSync(path.join(root, "web", f)).equals(fs.readFileSync(path.join(root, "brand/hymeta/png/icons", f)))) bad(`brand/hymeta/png/icons/${f} is not the same as web/${f}`);

console.log(problems.length ? problems.join("\n") : "ICON OK");
process.exit(problems.length ? 1 : 0);
