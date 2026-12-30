# Before the site is opened to everyone

The site is private until `SITE_OPEN` is set to `1` in the host's settings. Setting it takes the
password away: strangers see the front door, tap "Come in", and are in. Tick these off first.

## Only Jade can do these
- [x] Finish Stripe's business questions and put the live key in `STRIPE_SECRET_KEY`. Done 2026-12-24: a restricted live
      key is in place, and checkout was tested without a charge.
- [ ] In Stripe, set the statement descriptor to **LUMINA ART HOUSE** and the shortened descriptor to **LUMINA**. Stripe insists the main one resembles the business name. HyMeta adds its own name to each charge, so statements should read along the lines of "LUMINA* HYMETA". Check a real statement after the first live payment.
- [x] Legal review of the privacy policy, the terms, the community rules and the 13-and-up rule. Closed 2026-12-13 by the
      owner's decision. This was not a review by a paid lawyer.
- [x] Sales tax on memberships. Decided 2026-12-24: no tax registrations for now; Stripe Tax alerts are on, so Stripe
      emails if any state comes close to needing tax.
- [x] A support email address, added to the Help and contact page (done 2026-12-23: hello@luminaarthouse.com).
- [x] Connect an email service so password reset and the weekly email switch on (see "Email" below). Done 2026-12-24:
      Brevo is connected and a password reset email was tested.
- [x] Stripe customer portal: nothing to set. HyMeta makes and uses its own settings (cancelling at the end of the paid
      period, no refund for unused time) and ignores any others saved in Stripe. The key needs Customer portal: Write.
- [ ] In Vercel, under Settings, Environment Variables, confirm that access to system environment variables is switched on.
      Without it nobody can start a membership, on purpose, because HyMeta cannot tell the real site from a preview.
- [ ] In Vercel, confirm that previews hold neither the live Stripe key (`STRIPE_SECRET_KEY`) nor the production database
      address (`DATABASE_URL`, `POSTGRES_URL`, or either with a prefix). Both belong to Production only.
- [ ] In Vercel, confirm that `BREVO_API_KEY` is set for Production. If it is missing, password reset and the weekly email stop.
- [ ] Check Perplexity's terms allow commercial use of the eight original pictures. The four newer ones were made with fal, which allows it.
- [x] Check Hypixel Studios' rules for fan sites (done 2026-12-23, see docs/rights-check-2026-12-23.md). The "Hy" name goes to the trademark lawyer.

## Opening free (decided 2026-12-30)
- HyMeta opens on January 13 as a free site. One playpack a week is open, the others can be read about, and saving and
  building say "Coming soon". Nothing can be bought.
- One switch controls it: `MEMBERSHIP_OPEN` in the host's settings (`lib/plan.js`). It is off unless it is set to 1. Leave it
  unset until CurseForge agrees in writing. `tests/free-launch.test.js` proves a Stripe key alone sells nothing.
- The membership settings above matter only once that switch is on.

## Waiting on CurseForge
- [ ] Their written answer on a paid site, on storing mod details, and on not being treated as a competitor.
      So far the yes was spoken only (noted 2026-12-13). Written confirmation was asked for on 2026-12-24.
- [ ] Opening to the public means many more requests to CurseForge with one key. Ask them about usage limits.

## Claude can build these
- [x] Privacy policy and terms readable from the front door, without entering the site
      (`/terms.html`, `/privacy.html`, `/rules.html`, `/help.html`, `/credits.html`).
- [x] Password reset and the weekly email. Built and tested, waiting for an email service to be connected.
- [x] The weekly switch: a brand-new free playpack every Monday at 09:00 UTC, twelve weeks' worth, starting
      16 November 2026 (`WEEKLY` in `src/app.html`, recipes in `lib/recipes.js`, the calendar in `lib/weeks.js`).
      Nothing is stored, so it does not wait on CurseForge. **The list runs out after the week of 1 February 2027.**
      After that every playpack takes a turn at being free until more are written.
- [x] The weekly run: every Thursday a scheduled session writes next Monday's playpack from the players' vote
      and the newest mods, with new art (`docs/weekly-run.md`). The twelve written in advance are now the reserve.
- [ ] A record of exactly which mods were in each past week (needs CurseForge's answer).
- [x] Decide whether search engines may list the site. Decided 2026-12-24 (errand H11, the owner's decision): yes, once
      the site is open. Built: with `SITE_OPEN` on, the front door, the legal pages and the shared-playpack pages may be
      listed, and `/sitemap.xml` lists them. The app itself, the email pages and everything under `/api/` (sign-in,
      accounts, password reset, unsubscribe, billing) stay unlisted. AI crawlers are blocked by name in `robots.txt`
      either way (`lib/robots.js`). While the site is private nothing changes: every page says noindex and there is no sitemap.
- [x] A way to be told when a playpack is waiting for review: an email to the owner, at most one an hour (needs the email service).

## Pages anyone can see, even while the site is private
- The front door (`/`), the legal pages, and one page per playpack for shared links (`/p/<playpack>`).
- A shared-link page shows only HyMeta's own picture and words for that playpack, so link previews work in
  Discord and Messages. It never shows mods, and never a playpack before its week.
- While the site is private, all of them tell search engines not to list them. Once it is open, search engines may
  list them (see the search-engine decision above); AI crawlers stay blocked.

## Email
Off until these are added under Settings, Environment Variables in Vercel, followed by a redeploy.
- `BREVO_API_KEY`: the key from a free Brevo account (300 emails a day, checked November 2026). `RESEND_API_KEY` works instead.
- `MAIL_FROM`: the address the emails come from. It must be verified with the email service.
- `MAIL_ADDRESS`: Lumina Art House's postal address. United States law (CAN-SPAM) requires one on every
  newsletter, so the weekly email stays off without it. Password reset works without it.
- HyMeta stops itself at 280 emails a day with Brevo (90 with Resend), and the weekly email stops 20 short of
  that so password resets always get through. `MAIL_DAILY_CAP` changes the number.
- The weekly email goes out once a day at 16:00 UTC to anyone who asked for it and has not had the current issue.
  An issue is the playpack that is free right now (`FREE_PACK` in `lib/recipes.js`), so nobody is emailed again
  until that changes.

## How to open, and how to close again
- Open: add `SITE_OPEN` = `1` under Settings, Environment Variables in Vercel, then redeploy.
- Close: delete `SITE_OPEN`, then redeploy. The password is needed again at once.
- Preview the front door any time, signed in or not, by adding `?door=1` to the address.
