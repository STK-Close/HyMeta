// Details for specific mods, used for saved mods and for playpacks a member built.
// POST { op: "have", fingerprints: [numbers] } says which mods a player already has, from the fingerprints
// their own browser worked out from their Mods folder. Nothing about it is stored.
const { guard, json, query } = require("../lib/gate");
const { byIds, byFingerprints, shape, fail } = require("../lib/cf");
module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  try {
    if (req.method === "POST") {
      const body = req.body && typeof req.body === "object" ? req.body : {};
      if (!/application\/json/i.test(String(req.headers["content-type"] || "")) || body.op !== "have" || !Array.isArray(body.fingerprints) || body.fingerprints.length > 500) return json(res, 400, { error: "invalid" });
      return json(res, 200, { found: await byFingerprints(body.fingerprints) });
    }
    const ids = String(query(req).get("ids") || "").split(",").map((s) => s.replace(/^cf/, ""));
    json(res, 200, { mods: (await byIds(ids)).map(shape) });
  } catch (e) { fail(res, json, e); }
};
