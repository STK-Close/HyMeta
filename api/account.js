// Everything about a member's account. GET returns who is signed in and what they have kept.
// POST takes { op: "signup" | "login" | "logout" | "delete" | "keep" | "news" | "vote", ... }.
const { guard, json, cookies } = require("../lib/gate");
const AGE_NOTE = "hymeta_agecheck=1; Path=/; Secure; SameSite=Lax; Max-Age=86400";
const db = require("../lib/db");
const accounts = require("../lib/accounts");
const billing = require("../lib/billing");
const mail = require("../lib/mail"), news = require("../lib/news");
const openPoll = () => require("../lib/catalog").poll;

const publicUser = (u) => ({ name: u.name, email: u.email, tier: u.tier, news: !!u.news });

module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  if (!db.enabled()) return json(res, 200, { enabled: false, user: null });
  try {
    if (req.method === "GET") {
      const user = await accounts.currentUser(req);
      const paid = billing.enabled(); // once payments are on, membership is real and comes from the account
      const flags = { enabled: true, poll: await accounts.tally(openPoll(), user), billing: paid, mail: mail.enabled() && !!mail.siteUrl(req), news: news.enabled() && !!mail.siteUrl(req) };
      return json(res, 200, user ? { ...flags, user: { ...publicUser(user), tier: (await accounts.isMember(user)) ? "member" : "free", owner: await accounts.isOwner(user) }, ...(await accounts.lists(user)) } : { ...flags, user: null });
    }
    if (req.method !== "POST" || !/application\/json/i.test(String(req.headers["content-type"] || ""))) return json(res, 405, { error: "method" });
    const body = req.body && typeof req.body === "object" ? req.body : {};
    // A device just turned away by the age question is turned away again for a day, without asking
    // the question a second time. The note holds no birth date.
    if (body.op === "signup" && cookies(req).hymeta_agecheck) return json(res, 403, { error: "young", message: accounts.YOUNG });
    if (body.op === "signup" || body.op === "login") {
      let cookie;
      try { cookie = await (body.op === "signup" ? accounts.signUp(body) : accounts.signIn(body)); }
      catch (e) { if (e.code === "invalid" && body.op === "login") await new Promise((r) => setTimeout(r, 500)); throw e; }
      res.setHeader("Set-Cookie", cookie);
      return json(res, 200, { ok: true });
    }
    if (body.op === "logout") { res.setHeader("Set-Cookie", await accounts.signOut(req)); return json(res, 200, { ok: true }); }
    const user = await accounts.currentUser(req);
    if (!user) return json(res, 401, { error: "signedout", message: "Sign in first." });
    if (body.op === "delete") { res.setHeader("Set-Cookie", await accounts.deleteAccount(user)); return json(res, 200, { ok: true }); }
    if (body.op === "vote") { await accounts.vote(user, openPoll(), String(body.idea || "")); return json(res, 200, { ok: true, counts: (await accounts.tally(openPoll(), user)).counts }); }
    if (body.op === "news") { await accounts.setNews(user, body.on === true && news.enabled()); return json(res, 200, { ok: true }); }
    if (body.op === "keep") { await accounts.keep(user, body); return json(res, 200, { ok: true }); }
    return json(res, 400, { error: "unknown" });
  } catch (e) {
    if (e.code === "young") { res.setHeader("Set-Cookie", AGE_NOTE); return json(res, 403, { error: "young", message: e.message }); }
    if (e.code === "invalid") return json(res, 400, { error: "invalid", message: e.message });
    if (e.code === "stopbilling") return json(res, 502, { error: "billing", message: "We could not stop your membership payments, so your account has not been deleted. Try again in a moment, or write to hello@luminaarthouse.com." });
    console.error("account error", e && e.message);
    return json(res, 500, { error: "server", message: "Something went wrong on our side. Try again in a moment." });
  }
};
