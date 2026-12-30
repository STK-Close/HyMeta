// Tells the app whether live CurseForge data is available, and which week it is.
const { guard, json, isOpen } = require("../lib/gate");
const { hasKey } = require("../lib/cf");
const { schedule } = require("../lib/weeks");
const { selling } = require("../lib/plan");
module.exports = (req, res) => { if (guard(req, res)) json(res, 200, { ok: true, live: hasKey(), open: isOpen(), selling: selling(), week: schedule() }); };
