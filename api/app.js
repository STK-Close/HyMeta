// Serves the app to signed-in visitors and the sign-in screen to everyone else.
const { authed, isOpen, cookies, query } = require("../lib/gate");
const seo = require("../lib/robots");
module.exports = (req, res) => {
  // Which public address was asked for comes only from the path the visitor asked for: the host keeps it in
  // req.url when vercel.json rewrites to this function. A visitor's ?query or headers can never pick a page.
  // If that path is missing (a direct request to /api/app, or the host ever passing the rewritten path), the
  // visitor gets the front door as before, and nothing is listed by search engines.
  const at = (() => { try { return decodeURIComponent(new URL(req.url, "http://localhost").pathname); } catch (e) { return ""; } })();
  const open = isOpen();
  const route = at === "/robots.txt" ? "robots" : at === "/sitemap.xml" ? "sitemap" : "";
  if (route) {
    const body = route === "robots" ? seo.robots(req) : seo.sitemap(req);
    res.statusCode = body === null ? 404 : 200;
    res.setHeader("Content-Type", body !== null && route === "sitemap" ? "application/xml; charset=utf-8" : "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    res.setHeader("X-Robots-Tag", seo.NOINDEX);
    return res.end(body === null ? "Not found" : body);
  }
  const doc = (at.match(/^\/([a-z]+)\.html$/) || [])[1] || null;
  if (doc !== null) {
    const page = seo.DOC_FILES.includes(doc) && require("../lib/docs")[doc];
    res.statusCode = page ? 200 : 404;
    res.setHeader("Content-Type", page ? "text/html; charset=utf-8" : "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    res.setHeader("X-Robots-Tag", page && open ? seo.INDEX : seo.NOINDEX);
    return res.end(page ? require("../lib/shell").shell(page[0], require("../lib/plan").words(page[1]), "", open ? seo.canonical(req, "/" + doc + ".html") : "", open) : "Not found");
  }
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Content-Security-Policy", "default-src 'self'; img-src 'self' data: https://media.forgecdn.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  // A shared playpack link (/p/<playpack>) is a public page of its own.
  // Listed only when asked for at /p/<playpack> itself; ?p= (kept from before) is never listed.
  const atPack = (at.match(/^\/p\/([^/]+)$/) || [])[1], shared = atPack !== undefined ? atPack : query(req).get("p");
  if (shared !== null) { const out = require("../lib/sharepage").page(req, shared, open && atPack !== undefined); res.statusCode = out.status; if (out.index) res.setHeader("X-Robots-Tag", seo.INDEX); return res.end(out.html); }
  // Private: the app after the password, the front door before it.
  // Open: the front door on a first visit, the app once the visitor has chosen "Come in".
  // Adding ?door=1 shows the front door to anyone, for a preview.
  const wantDoor = query(req).get("door") === "1";
  const inside = open ? cookies(req).hymeta_in === "1" : authed(req);
  // Once open, search engines may list the front door at / (only there). The app itself (after "Come in") keeps noindex.
  const listed = open && at === "/" && !(inside && !wantDoor) && !wantDoor;
  if (listed) res.setHeader("X-Robots-Tag", seo.INDEX);
  res.end(inside && !wantDoor ? require("../lib/page") : require("../lib/front")(open, listed, listed ? seo.canonical(req, "/") : ""));
};
