# Rebuild status

Last updated: 14 December 2026, Europe/London. Milestones 0 and 1 are on `master`. Milestones 2–4 are not started. Founder tasks are not done. Nothing here was deployed, and no live payment or email was sent.

The build sheet describes a reversible US pilot. A later instruction changed the geography: the product is worldwide. City, IANA timezone, and ISO currency are collected on each brief. None of them default to the United States or to US dollars. The first category hypothesis is still event photography. The public offer stays off until three switches are on: `PILOT_ENABLED=true`, the `worldwide` market row is enabled, and someone has marked the queue as staffed.

## Milestone 0 — map

### What stays

| Area | Where | Decision |
|------|--------|----------|
| App | `apps/web` Next.js 16, React 19, Tailwind 4 | Keep |
| Database | `packages/database` Prisma 7 + Postgres | Keep. Pilot tables are additive |
| Auth | Clerk, `apps/web/src/lib/auth.ts`, `apps/web/src/middleware.ts`, `apps/web/src/app/api/webhooks/clerk/route.ts` | Keep. Submit requires a verified email. `DEV_AUTH_BYPASS` still works only outside production |
| Payments | `apps/web/src/lib/fees.ts` (10%), `apps/web/src/actions/payments.ts`, `apps/web/src/app/api/webhooks/stripe/route.ts`, `apps/web/src/lib/stripe.ts` | Keep. Not called by the pilot. The pilot does not describe funds as escrow |
| Contracts, proposals, milestones, reviews | `packages/database/prisma/schema.prisma` models `Job`, `Proposal`, `Contract`, `Milestone`, `Review` | Keep. Booking onto a contract is milestone 2 |
| Public directory | `apps/web/src/actions/talents.ts`, `apps/web/src/app/(marketplace)/talents/page.tsx`, `/freelancers/[username]`, `/jobs` | Keep. Browsing is not replaced by the pilot |
| Email transport today | `apps/web/src/lib/email.ts` (Resend, direct send) | Keep for existing marketplace mail. Pilot invitations do not use it |
| Files | `apps/web/src/lib/blob.ts` | Keep. Not used by the pilot yet |
| Design tokens | `apps/web/src/app/globals.css`, Fraunces + Inter in `apps/web/src/app/layout.tsx` | Keep |
| Legacy trees | `application/`, `server/`, `client/` | Do not extend |

### Public profile eligibility

A freelancer appears in the directory only when `User.role` is `TALENT`, `TalentProfile.verified` is true, and, in production, the email does not end in `@demo.freelancenearme.com`. That rule is `listTalents` in `apps/web/src/actions/talents.ts`, using `hideDemoListings` from `apps/web/src/lib/listing-visibility.ts`.

`verified` is set when Stripe payouts are enabled (`apps/web/src/actions/stripe-connect.ts` and `apps/web/src/app/api/webhooks/stripe/route.ts`). Email confirmation alone sets `verificationTier` to `EMAIL` in `apps/web/src/lib/clerk-sync.ts` and does not by itself make a profile public. The pilot does not change this rule. Portfolio images are shown on the pilot page only when `PortfolioItem.creditPermitted` is true. The default is false, so nothing already in the database is treated as permitted.

There is no tenant or organisation model. Staff access is `UserRole.ADMIN`, checked on the server in `apps/web/src/actions/pilot.ts` and the `/pilot/staff` pages.

### Search, analytics, SEO

Search is Prisma `contains` plus `apps/web/src/lib/near-filter.ts` and `apps/web/src/lib/geocode.ts`. Typesense is listed as not built in `TASKS.md`. Geocoding no longer assumes the United States: a UK postcode is recognised by shape, a US ZIP is used only when the country says so, and every other place is sent to Nominatim as written.

Analytics for the previous 28 days are **unknown**. The app has `@vercel/speed-insights` in `apps/web/src/app/layout.tsx` and no event table for impressions, clicks, searches, signups, replies, or bookings. Search Console is not connected in this repo. No numbers were invented.

SEO that exists:

- `apps/web/src/app/robots.ts` allows `/` and disallows account, contract, and `/pilot/` paths. Sitemap URL is `https://www.freelancenearme.com/sitemap.xml`.
- `apps/web/src/app/sitemap.ts` lists `/`, `/jobs`, `/talents`, `/categories`, marketing pages, category slugs, skill slugs, and open jobs. Pilot URLs are absent.
- `apps/web/src/app/layout.tsx` sets `metadataBase` to `SITE_URL` in `apps/web/src/lib/site.ts`.
- Pilot routes set `robots: { index: false, follow: false }`.
- Canonicals and status codes for the live site were not fetched. High-performing URLs were not changed. `/jobs`, `/talents`, `/freelancers/[username]`, `/categories`, and `/hire/[skill]` stay.

### What changed for the pilot

- Flag: `apps/web/src/lib/pilot/offer.ts`. `PILOT_ENABLED` must be the string `true`. Any other value, including unset, is off.
- Market row: migration `packages/database/prisma/migrations/20251214190000_pilot_local_requests/migration.sql` inserts `worldwide` / event photography with `enabled` and `queueStaffed` false.
- Homepage link: `getPilotHomepageOffer` in `apps/web/src/lib/pilot/public-offer.ts`, rendered from `apps/web/src/app/page.tsx` only when the flag, the market, and the staffed queue are all on. The page calls `headers()` so the link is not baked into a static build.
- Rollback: new briefs are refused when the flag is off (`savePilotBriefAction`). A buyer can still open, edit, and cancel `/pilot/requests/[id]`. Staff can still open `/pilot/staff`. Domain coverage is in `apps/web/src/lib/pilot/pilot.test.ts`.

### Baseline

Before this branch, `apps/web` had no `test` script and no `*.test.ts` files. On 14 December 2026, `npm test` passed 15 tests and `npx tsc --noEmit -p apps/web/tsconfig.json` exited 0. A dev server with `PILOT_ENABLED=true` and no database returned HTTP 200 for `/pilot/event-photography` after a render crash was fixed (`useActionState` had no state yet). With the queue unstaffed, the page does not use the “we’ll check with photographers” headline, and the homepage does not link to the pilot. `npm run build -w web` passes after pilot pages were made dynamic and the action state moved out of the `"use server"` file. The Aikido scan was not completed: the scanner required a sign-in that this run does not have.

## Milestone 1 — request flow, no AI

| Sheet item | Where |
|------------|--------|
| Dedicated URL | `/pilot/event-photography` |
| Homepage link only when the offer is open | `apps/web/src/app/page.tsx` |
| Directory stays available | Existing `/talents` and `/jobs` |
| No forced geolocation | The form asks for a city and a timezone. It does not call the Geolocation API |
| Hero only while the queue is staffed | `apps/web/src/app/pilot/event-photography/page.tsx` |
| No example people, no US clock | Example portraits and `timezone-band.tsx` removed. Empty directory copy says no one is listed |
| Free text or guided fields | `apps/web/src/components/pilot/brief-form.tsx` |
| Structured brief, conflicts, private venue and contact | `apps/web/src/lib/pilot/brief.ts` |
| Copyable provider-visible brief before signup | Same form. Emails and phone numbers are stripped from the shared text |
| Email verification before submit | `apps/web/src/lib/pilot/verified.ts` plus Clerk. Dev bypass counts as verified |
| Draft restored after sign-in | Cookie `fnm_pilot_draft`, `/pilot/requests/continue` |
| Share approval, max 3, not public | Checkbox and `SHARE_MAX`. Jobs are not created |
| Status, edit, cancel | `/pilot/requests` and `/pilot/requests/[id]` |
| Material edit drops approval and stale quotes | `applyBrief` in `apps/web/src/lib/pilot/flow.ts` |
| Staff queue | `/pilot/staff`, `/pilot/staff/[id]`. Owner, age, status and city filters, shortlist with a reason, invitation preview, manual reply with provenance, no-match that does not change city, date, or radius |
| Zero supply | `zeroSupplyNextStep`. No photographer is invented and no 24-hour promise is shown |
| Outbox | `apps/web/src/lib/pilot/outbox.ts`. Sandbox records an intent and sends nothing. `PILOT_EMAIL_TRANSPORT=live` is refused. Milestone 1 does not enqueue invitations |

AI extraction is not implemented. Free text is stored and shown. Missing fields stay missing.

## Environment

| Name | Meaning |
|------|---------|
| `PILOT_ENABLED` | `true` turns the public page on. Anything else keeps acquisition off |
| `PILOT_EMAIL_TRANSPORT` | `sandbox` (default) or refused `live` |
| `DEV_AUTH_USER=admin` | Local bypass only. Uses seed user `seed_admin_1` after `npm run db:seed` |

Migration `20251214190000_pilot_local_requests` was applied to the production database on 14 December 2026 with `prisma migrate deploy`. It added `PortfolioItem.creditPermitted` (default false) and the pilot tables, and inserted the `worldwide` market row with `enabled` and `queueStaffed` false. The database held 4 users and 0 portfolio items at the time. Use `npm run db:migrate:deploy` for any other database.

## Sync with GitHub (14 December 2026)

Local `master` was fast-forwarded from `59e6288` to `7686e24`. Four commits by the founder landed after the pilot merge: a homepage rebuilt around a multi-service brief planner, a shared skills catalogue used by the marketplace, workspace and task planner, integration-boundary and webhook changes, navigation tests, and indexing restricted to the live project. The pilot routes, the homepage `getPilotHomepageOffer` hook, and the `/pilot/` robots rule are all still present. After the sync, `npx tsc --noEmit -p apps/web/tsconfig.json` exited 0 and `npm test` passed 35 tests (15 before). The branches `feature/multi-service-briefs`, `feature/task-workspace` and `maintenance/initialise-empty-fnm` also exist on GitHub and were not reviewed. Neon preview-branch cleanup was not done: the Vercel-managed Neon project is not visible to the Neon connector.

## Rollback

1. Set `PILOT_ENABLED` to anything other than `true`, or remove it.
2. Redeploy is not part of this task. On a running server the next request reads the env var. The homepage also reads the database flags, so unchecking “Someone is staffing the queue” on `/pilot/staff` hides the homepage link even if the env flag is on.
3. Existing rows in `PilotRequest` remain. Buyers open them at `/pilot/requests/[id]`. Staff open `/pilot/staff`.
4. Do not drop the new tables to roll back. They are unused when the flag is off.

## Not done

- Milestones 2, 3, and 4 (provider opt-in, real invitations, buyer comparison, AI extract, city landing page, funnel events).
- Founder interviews, photographer recruitment, and any claim that a reply time has been measured.
- A browser pass against a database with Clerk and the migration applied. Domain tests cover create, edit, refresh, single submit on retry, staff visibility, the other buyer’s denial, flag-off cancel, quote invalidation, and no-match.
- Search Console exclusions and 28-day traffic. Unknown.
- Counsel review of the terms sentence that no longer limits the service to the United States.

## Commands

```bash
npm test
npx tsc --noEmit -p apps/web/tsconfig.json
```
