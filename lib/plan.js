// Whether HyMeta sells memberships. Off unless MEMBERSHIP_OPEN=1 is set in the host's settings.
// Off: nothing can be bought, one playpack a week is open to everyone and the rest can be read about but not
// opened, and saving and building are paused, on the server as well as on the page. Having a Stripe key does not change this.
const selling = () => process.env.MEMBERSHIP_OPEN === "1";
// Words marked data-cost="paid" or data-cost="free" (the legal pages) show only in that mode.
const words = (html, paid = selling()) => html
  .replace(new RegExp('<(span|div) data-cost="' + (paid ? "free" : "paid") + '">.*?</\\1>', "g"), "")
  .replace(/<(span|div) data-cost="(?:paid|free)">(.*?)<\/\1>/g, "$2");
module.exports = { selling, words };
