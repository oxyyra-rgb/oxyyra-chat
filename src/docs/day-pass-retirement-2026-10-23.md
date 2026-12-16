# 24-hour pass retired — 23 October 2026

The `day` plan is no longer offered. Billing, the welcome/credits subscription
picker and admin plan editing omit it. The remaining three paid plans fill a
three-column desktop grid and keep the existing responsive phone layout.

Migration: `20261023135550_retire_24_hour_pass.sql`.

- Sets only the old pass's `is_public` flag to false, increments its admin
  revision and updates its timestamp.
- A validated check constraint prevents a stale admin form from re-publishing it.
- Existing server-side Billing, Oxyyra Pay and test-plan activation paths already
  require a public plan; old checkout links cannot start new pass purchases.
- Keeps the historical plan, prices, payments and entitlement/fulfilment logic.
- Leaves Solo/Pro/Team pricing, limits, renewals, free credits and saved AI
  defaults/examples unchanged. Android opens the same website Billing flow, so
  no APK change is needed for this removal.

An immutable catalogue backup is stored locally under
`artifacts/billing-backups/before-day-pass-retirement-2026-10-23.json` (excluded
from website uploads). There were no day-plan subscriptions at inspection.

Verification completed:

- Dashboard TypeScript check and production builds.
- Actual-component dummy-data browser checks for Billing and both subscription
  popup entry points at 320/390/1440 pixels, including stale day-plan responses.
- Admin list/promotion regression check; no admin writes.
- Live transaction-rollback checks and atomic migration application: unavailable
  direct quote, correct signed-in plan catalogue, re-publication blocked, no
  changes to monthly plans/prices, subscriptions, provider renewals, payments,
  checkout counts or saved AI defaults.
- Source comparison against the previous production deployment: only three UI
  components and the two related grid styles changed.
- Final staged production source matched local checked website inputs exactly.
  Login and Billing sign-in protection passed before promotion.
- Anonymous production verification passed after promotion: new subscription
  wording, three-column grid, login HTTP 200 and Billing-to-login HTTP 307.
- Bounded runtime error scan found zero error entries in the last ten minutes.

Production build: `dpl_6D5LFyyn3HSFAUkEiYtb7UBToRkp` (Next.js 16.3.8,
11-second Vercel build), promoted to `https://chat.oxyyra.com`.
Previous production rollback point: `dpl_4av237wb4aznbYkdttqBziNJgBCj`.
Rolling the website back does **not** undo the database retirement; restoring
the pass would require separate explicit authorization and a new migration.

Runners:

```text
node scripts/manage-retired-day-pass.mjs --verify
node scripts/verify-day-pass-public.mjs
node scripts/verify-retired-day-pass-admin.mjs
node scripts/verify-subscription-welcome-browser.mjs
node scripts/verify-subscription-ui-browser.mjs billing
```

No payments or AI requests were made. No dependency versions were changed;
the build continues to report the pre-existing dependency audit advisories.
