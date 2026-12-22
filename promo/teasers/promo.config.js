// The teaser set: HyMeta's general adverts only, published on the site for the launch posts.
// Teasers show the site and what membership gets you, never a playpack before its own week, so no playpack
// advert is ever copied here or into web/. scripts/publish-teasers.js fills promo/teasers/out/ with the general
// pictures from promo/out/ (and their lines from promo/out/manifest.json), copies them to web/media/<shape>/<id>.jpg
// and runs the shared media check (promo/tool/media-check.js, unchanged) on this settings file. The check writes its
// report to promo/teasers/check/ and publishes it at web/media/check/ (https://hymeta.vercel.app/media/check/report.json).
const main = require("../promo.config.js");

module.exports = {
  ...main,
  root: "../..",
  // General adverts left out of the teaser set, as shape/id. The square pick, everyone and monday adverts put the screenshot,
  // the grid or the cards right under the logo with no room to breathe; only a promo-maker change can move it.
  skip: ["square/pick", "square/everyone", "square/monday"],
  media: { report: "promo/teasers/check", publishReport: "web/media/check", picturesPublished: "web/media", videos: [] },
};
