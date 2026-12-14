// Details for specific mods, used for saved mods and for playpacks a member built.
// Also hands out mod pictures (?pic=<path>): HyMeta's server fetches each one from CurseForge's picture
// host and passes it straight on, so a visitor's browser never contacts CurseForge. Nothing is saved.
// Only HyMeta's own pages may ask: a request coming from another site is refused.
// (One route for both, because the host's plan allows a set number of routes.)
const { guard, json, query } = require("../lib/gate");
const { byIds, shape, fail } = require("../lib/cf");
const PIC_HOST = "https://media.forgecdn.net", PIC_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"], PIC_MAX = 2 * 1024 * 1024;

// Only a plain path on CurseForge's picture host: no other host, no tricks with dots, slashes or odd characters.
// A name may hold spaces, brackets and the like. Each part of the path is read once (whether it arrived
// encoded or not), checked, and written out again properly encoded. Returns null for anything else.
function picPath(path) {
  if (typeof path !== "string" || path.length > 300 || path[0] !== "/" || /[?#\\\u0000-\u001f\u007f]/.test(path)) return null;
  const parts = [];
  for (const raw of path.slice(1).split("/")) {
    let name; try { name = decodeURIComponent(raw); } catch (e) { return null; }
    if (!name || name === "." || name === ".." || /[\/\\\u0000-\u001f\u007f]/.test(name)) return null;
    parts.push(encodeURIComponent(name));
  }
  const built = "/" + parts.join("/");
  try { const u = new URL(PIC_HOST + built); if (u.origin !== PIC_HOST || u.pathname !== built || u.search || u.hash) return null; } catch (e) { return null; }
  return built;
}
// Pictures are for HyMeta's own pages. A browser says where a request comes from (Sec-Fetch-Site, Origin,
// Referer); whichever of these is present must name this same site, so no other site can show pictures through here.
function sameSite(req) {
  const h = req.headers || {}, host = String(h.host || "").toLowerCase();
  const from = (v) => { try { return new URL(String(v)).host.toLowerCase(); } catch (e) { return ""; } };
  if (h["sec-fetch-site"] !== undefined && h["sec-fetch-site"] !== "same-origin") return false;
  if (h.origin !== undefined && (!host || from(h.origin) !== host)) return false;
  if (h.referer !== undefined && (!host || from(h.referer) !== host)) return false;
  return true;
}

async function picture(req, res, asked) {
  const no = (status) => { res.statusCode = status; res.setHeader("Cache-Control", "no-store"); res.end(); };
  if (!sameSite(req)) return no(403);
  const path = picPath(asked);
  if (!path) return no(400);
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 8000);
  try {
    // no visitor details are passed on: no cookies, no address, no browser name
    const r = await fetch(PIC_HOST + path, { redirect: "manual", signal: stop.signal, headers: { Accept: PIC_TYPES.join(",") } });
    const type = String(r.headers.get("content-type") || "").split(";")[0].trim().toLowerCase(), size = +r.headers.get("content-length") || 0;
    if (r.status !== 200 || !PIC_TYPES.includes(type) || size > PIC_MAX || !r.body) return no(502);
    res.statusCode = 200;
    res.setHeader("Content-Type", type);
    if (size) res.setHeader("Content-Length", String(size));
    // kept by the visitor's own browser for a day, never by the host's shared cache
    res.setHeader("Cache-Control", "private, max-age=86400");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    let sent = 0;
    for await (const chunk of r.body) {
      sent += chunk.length;
      if (sent > PIC_MAX) { stop.abort(); res.destroy(); return; } // too big: cut off, never passed on whole
      res.write(chunk);
    }
    res.end();
  } catch (e) {
    if (!res.headersSent) no(502); else res.destroy();
  } finally { clearTimeout(timer); }
}

module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  const pic = query(req).get("pic");
  if (pic !== null) return picture(req, res, pic);
  try {
    const ids = String(query(req).get("ids") || "").split(",").map((s) => s.replace(/^cf/, ""));
    json(res, 200, { mods: (await byIds(ids)).map(shape) });
  } catch (e) { fail(res, json, e); }
};
module.exports.PIC_MAX = PIC_MAX;
