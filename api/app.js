// Serves the app to signed-in visitors and the sign-in screen to everyone else.
const { authed, isOpen, cookies, query } = require("../lib/gate");
const seo = require("../lib/robots");
module.exports = (req, res) => {
  // The host's rewrites (vercel.json) say which public address was asked for in a request header they set
  // themselves (x-hymeta-route). A visitor's own ?query can never choose a page, and a direct request to
  // /api/app, which carries no such header from the host, is never listed by search engines.
  const route = String(req.headers["x-hymeta-route"] || ""), open = isOpen();
  if (route === "robots" || route === "sitemap") {
    const body = route === "robots" ? seo.robots(req) : seo.sitemap(req);
    res.statusCode = body === null ? 404 : 200;
    res.setHeader("Content-Type", body !== null && route === "sitemap" ? "application/xml; charset=utf-8" : "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    res.setHeader("X-Robots-Tag", seo.NOINDEX);
    return res.end(body === null ? "Not found" : body);
  }
  const doc = route.startsWith("doc-") ? route.slice(4) : null;
  if (doc !== null) {
    const page = seo.DOC_FILES.includes(doc) && require("../lib/docs")[doc];
    res.statusCode = page ? 200 : 404;
    res.setHeader("Content-Type", page ? "text/html; charset=utf-8" : "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    res.setHeader("X-Robots-Tag", page && open ? seo.INDEX : seo.NOINDEX);
    return res.end(page ? require("../lib/shell").shell(page[0], page[1], "", open ? seo.canonical(req, "/" + doc + ".html") : "", open) : "Not found");
  }
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Content-Security-Policy", "default-src 'self'; img-src 'self' data: https://media.forgecdn.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  // A shared playpack link (/p/<playpack>) is a public page of its own.
  const shared = query(req).get("p");
  if (shared !== null) { const out = require("../lib/sharepage").page(req, shared, open && route === "pack"); res.statusCode = out.status; if (out.index) res.setHeader("X-Robots-Tag", seo.INDEX); return res.end(out.html); }
  // Private: the app after the password, the front door before it.
  // Open: the front door on a first visit, the app once the visitor has chosen "Come in".
  // Adding ?door=1 shows the front door to anyone, for a preview.
  const wantDoor = query(req).get("door") === "1";
  const inside = open ? cookies(req).hymeta_in === "1" : authed(req);
  // Once open, search engines may list the front door at / (only there). The app itself (after "Come in") keeps noindex.
  const listed = open && route === "home" && !(inside && !wantDoor) && !wantDoor;
  if (listed) res.setHeader("X-Robots-Tag", seo.INDEX);
  res.end(inside && !wantDoor ? require("../lib/page") : require("../lib/front")(open, listed, listed ? seo.canonical(req, "/") : ""));
};
