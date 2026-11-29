// CurseForge's file fingerprint, worked out on the player's computer by the copy in src/app.html and on the
// server side by lib/fingerprint.js. The two must agree. Checked once by hand against real CurseForge files
// (6 of 6 matched, 29 November 2026); here, against each other and against the rules of the method.
// Run: node tests/fingerprint.test.js
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { fingerprint } = require("../lib/fingerprint");
const src = fs.readFileSync(path.join(__dirname, "../src/app.html"), "utf8"), at = src.indexOf("function fingerprint(bytes) {");
const inApp = at < 0 ? null : new Function(src.slice(at, src.indexOf("\n}\n", at) + 2) + "; return fingerprint;")();
const problems = [], bad = (m) => problems.push(m);
if (!inApp) bad("the app has no copy of the fingerprint method");
else for (let n = 0; n < 300; n++) {
  const b = crypto.randomBytes(n < 40 ? n : 1 + Math.floor(Math.random() * 20000));
  if (inApp(b) !== fingerprint(b)) { bad("the app and the server disagree for a " + b.length + "-byte file"); break; }
}
const t = (s) => fingerprint(Buffer.from(s));
if (t("ab c\td\r\ne") !== t("abcde")) bad("tabs, line breaks and spaces are not left out, as CurseForge's method requires");
if (t("abcde") === t("abcdf")) bad("two different files give the same number");
if (t("") !== fingerprint(Buffer.alloc(0)) || typeof t("x") !== "number" || t("x") < 0 || t("x") > 4294967295) bad("the number is not a whole number between 0 and 4294967295");
console.log(problems.length ? problems.join("\n") : "FINGERPRINT OK");
process.exit(problems.length ? 1 : 0);
