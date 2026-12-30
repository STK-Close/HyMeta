// What search engines and AI crawlers are told (owner's decision, 2026-12-24, errand H11).
// While the site is private: nobody may list anything (robots.txt blocks everyone, every page says noindex).
// Once the site is open (SITE_OPEN=1): search engines may list the public pages. AI crawlers stay blocked
// either way, and the data routes (/api/, which includes sign-in, password reset, unsubscribe and billing)
// are never listed.
const { isOpen } = require("./gate");
const weeks = require("./weeks"), mail = require("./mail");

const NOINDEX = "noindex, nofollow", INDEX = "index, follow";
// Today's file, word for word. Used whenever the site is private.
const CLOSED = "User-agent: *\nDisallow: /\n";
// AI crawlers and AI training tokens. They may not read any of HyMeta, open or not.
const AI_CRAWLERS = ["GPTBot", "ChatGPT-User", "OAI-SearchBot", "ClaudeBot", "Claude-User", "Claude-SearchBot", "anthropic-ai",
  "Google-Extended", "Applebot-Extended", "CCBot", "PerplexityBot", "Perplexity-User", "Bytespider", "meta-externalagent",
  "Meta-ExternalFetcher", "cohere-ai", "cohere-training-data-crawler", "Diffbot", "Amazonbot", "DuckAssistBot", "MistralAI-User",
  "YouBot", "AI2Bot", "Timpibot", "ImagesiftBot", "omgili"];
// The legal pages, served by api/app.js from lib/docs.js at these addresses.
const DOC_FILES = ["terms", "privacy", "rules", "help", "credits"];

function robots(req) {
  if (!isOpen()) return CLOSED;
  const site = mail.siteUrl(req);
  return "# Search engines may list HyMeta's public pages. The data routes under /api/ (sign-in, accounts,\n" +
    "# password reset, unsubscribe and billing) are never listed.\nUser-agent: *\nDisallow: /api/\nAllow: /\n\n" +
    "# AI crawlers may not read any of HyMeta.\n" + AI_CRAWLERS.map((a) => "User-agent: " + a + "\n").join("") + "Disallow: /\n" +
    (site ? "\nSitemap: " + site + "/sitemap.xml\n" : "");
}
// The public pages, at full addresses. Only playpacks already released: never one before its week.
function sitemap(req) {
  const site = mail.siteUrl(req);
  if (!isOpen() || !site) return null;
  const paths = ["/"].concat(DOC_FILES.map((f) => "/" + f + ".html"), weeks.schedule().released.map((id) => "/p/" + id));
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    paths.map((p) => "<url><loc>" + (site + p).replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</loc></url>\n").join("") + "</urlset>\n";
}
// The one address a listed page is known by, so a copy reached another way (?door=1, ?p=) is not listed twice.
function canonical(req, p) { const site = mail.siteUrl(req); return site ? '<link rel="canonical" href="' + (site + p).replace(/&/g, "&amp;").replace(/"/g, "&quot;") + '">' : ""; }
module.exports = { robots, sitemap, canonical, CLOSED, AI_CRAWLERS, DOC_FILES, NOINDEX, INDEX };
