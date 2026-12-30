// The mods in one playpack, fetched live from CurseForge.
const { guard, json, query } = require("../lib/gate");
const { fail } = require("../lib/cf");
const { resolve } = require("../lib/recipes");
const { schedule } = require("../lib/weeks");
const db = require("../lib/db"), accounts = require("../lib/accounts"), billing = require("../lib/billing"), { selling } = require("../lib/plan");
module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  try {
    const id = String(query(req).get("id") || ""), week = schedule();
    if (!week.released.includes(id)) return json(res, 404, { error: "unknown" }); // also keeps next week's playpack a secret
    // every other playpack stays closed, checked here on the server: always while nothing is sold, and for
    // everyone but members once payments are on. The owner can always check them
    if (id !== week.free && (!selling() || (billing.enabled() && db.enabled()))) {
      const user = db.enabled() ? await accounts.currentUser(req) : null;
      if (!user || !(await accounts.opensAll(user))) return json(res, 403, { error: "members" });
    }
    const pack = await resolve(id, Date.now(), db.enabled() ? await require("../lib/broken").benched() : new Set());
    if (!pack) return json(res, 404, { error: "unknown" });
    json(res, 200, pack);
  } catch (e) { fail(res, json, e); }
};
