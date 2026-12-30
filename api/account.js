// Everything about a member's account. GET returns who is signed in and what they have kept.
// POST takes { op: "signup" | "login" | "logout" | "delete" | "keep" | "news" | "vote" | "password", ... }.
const { guard, json } = require("../lib/gate");
const db = require("../lib/db");
const accounts = require("../lib/accounts");
const billing = require("../lib/billing");
const { selling } = require("../lib/plan"), { schedule } = require("../lib/weeks");
const mail = require("../lib/mail"), news = require("../lib/news");
const openPoll = () => require("../lib/catalog").poll;

const publicUser = (u) => ({ name: u.name, email: u.email, tier: u.tier, news: !!u.news, hold: u.tier !== "member" && !!u.sub_id });

module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  if (!db.enabled()) return json(res, 200, { enabled: false, user: null, selling: selling() });
  try {
    if (req.method === "GET") {
      const user = await accounts.currentUser(req);
      const paid = billing.enabled(); // once payments are on, membership is real and comes from the account
      const flags = { enabled: true, poll: await accounts.tally(openPoll(), user), billing: paid, selling: selling(), mail: mail.enabled() && !!mail.siteUrl(req), news: news.enabled() && !!mail.siteUrl(req) };
      return json(res, 200, user ? { ...flags, user: { ...publicUser(user), tier: (await accounts.opensAll(user)) ? "member" : "free", owner: await accounts.isOwner(user) }, ...(await accounts.lists(user)) } : { ...flags, user: null });
    }
    if (req.method !== "POST" || !/application\/json/i.test(String(req.headers["content-type"] || ""))) return json(res, 405, { error: "method" });
    const body = req.body && typeof req.body === "object" ? req.body : {};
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
    // Stripe first: if the membership cannot be ended, nothing is deleted
    if (body.op === "delete") {
      const ended = await billing.forget(user, req);
      const remove = () => accounts.deleteAccount(user); // safe to repeat
      try { res.setHeader("Set-Cookie", await remove().catch(remove)); }
      catch (e) { if (!ended) throw e; console.error("account not deleted after its membership ended", e && e.message); return json(res, 503, { error: "kept", message: billing.HALF }); }
      return json(res, 200, { ok: true });
    }
    if (body.op === "vote") { await accounts.vote(user, openPoll(), String(body.idea || "")); return json(res, 200, { ok: true, counts: (await accounts.tally(openPoll(), user)).counts }); }
    if (body.op === "news") { await accounts.setNews(user, body.on === true && news.enabled()); return json(res, 200, { ok: true }); }
    if (body.op === "password") {
      // a wrong current password waits half a second, like a wrong sign-in, to slow down guessing
      try { res.setHeader("Set-Cookie", await accounts.changePassword(req, body)); }
      catch (e) { if (e.code === "signedout") return json(res, 401, { error: "signedout", message: e.message });
        if (e.code === "toomany") { await new Promise((r) => setTimeout(r, 500)); res.setHeader("Set-Cookie", await accounts.signOut(req)); return json(res, 401, { error: "toomany", message: e.message }); }
        if (e.field) { if (e.field === "current") await new Promise((r) => setTimeout(r, 500)); return json(res, 400, { error: "invalid", field: e.field, message: e.message }); } throw e; }
      return json(res, 200, { ok: true });
    }
    // saving is paused while nothing is sold; removing something always works, and so does the waiting list, for our own playpacks only: no mod id is ever stored
    if (body.op === "keep" && !selling() && body.on !== false && !(body.list === "upnext" && schedule().released.includes(body.id))) return json(res, 403, { error: "paused", message: "Saving is coming soon." });
    if (body.op === "keep") { await accounts.keep(user, body); return json(res, 200, { ok: true }); }
    return json(res, 400, { error: "unknown" });
  } catch (e) {
    if (e.code === "invalid") return json(res, 400, { error: "invalid", message: e.message });
    if (e.code === "kept") return json(res, 503, { error: "kept", message: e.message });
    console.error("account error", e && e.message);
    return json(res, 500, { error: "server", message: "Something went wrong on our side. Try again in a moment." });
  }
};
