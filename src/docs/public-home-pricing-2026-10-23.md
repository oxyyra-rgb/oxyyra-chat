# Public home pricing and extension-first downloads

The unauthenticated home now renders the public monthly Solo / Pro / Team
catalogue and public USD/KES prices from Supabase using the existing anonymous
client and a fixed-column, parameterless read-only catalogue function. Existing
table RLS/grants remain unchanged. No service-role key or private customer promotion is sent to the
home component. Failed/incomplete price reads show an unavailable message, not
invented or stale fallback prices. USD remains the default illustrative display;
each card also states the exact base KES charge. Checkout still obtains the
current account quote server-side and requires a signed session and explicit
payment confirmation. No exchange-rate, base-price or allowance changes.

Home navigation and Downloads now feature Browser extensions first. The shared
green download card includes the custom browser selector, the existing versioned
extension ZIP, unpacked installation instructions and a connect link. Firefox and
Android remain Coming soon. The plugin store still exists at its original route;
only its home/download promotion was replaced. Extension binaries/readers/feeds
are unchanged.

`/billing?plan=solo|pro|team&currency=USD|KES` preserves the selected subscription
through password login, retries, sign-up errors, immediate sign-up sessions,
confirmation-email callbacks and existing Google onboarding. Billing validates
the navigation intent, reviews the selected plan at the top, and does not call
checkout automatically. The button uses the existing billing-session API.
Existing recurring subscriptions and already-active selected plans cannot create
a second checkout. Automatic welcome/trial pickers no longer cover Billing;
manual credit-counter subscription access remains available.

## KSh2,000 payment diagnosis and approved operation

The successful 2026-10-23 Solo transaction and its checkout both recorded
KES 200,000 minor units. Its linked, enabled, 20% new-user promotion (scope
`both`) reduced the KSh2,500 base price to KSh2,000. This was not an exchange-rate
loss: the public US$19.23 estimate represents KSh2,500 at the existing illustrative
KSh130/USD rate. A provider plan at KSh2,000 correctly matched the discounted
subscription price. The promotion applies a recurring rate, not just the first
payment.

The user explicitly approved disabling this promotion for future purchases.
`scripts/disable-confirmed-new-user-promotion.mjs --apply` backed up the exact
row privately under `artifacts/billing-backups/`, then disabled that one row with
a revision check. A new Solo quote is KES 250,000 minor units; the original
payment remains KES 200,000. No old payments, subscription rates, provider plans,
refunds or customer records were changed. Existing initialized payment links and
existing renewal prices are not retroactively rewritten. Because this was a
`both` promotion, new store purchases no longer receive this discount either.
Disabling the offer required no schema change. The separate public pricing
function is in `20261023191729_public_subscription_catalogue.sql`.

## Verification

- `node scripts/test-home-pricing.mjs`: actual components, desktop / 390 / 320 /
  landscape, currency buttons, three safe plan links, custom browser selector,
  instructions, featured ordering, selected-plan review, explicit checkout body,
  existing-subscription protection, catalogue error, sign-up hidden return path.
- `node scripts/test-pricing-auth-intent.mjs`: actual server-action logic with
  mocked Auth boundaries, password and registration return paths, email
  confirmation, age/field validation, rejected external redirect, Billing gate.
- Existing Google-auth, billing-display and Overview-extension regressions.
- Dashboard TypeScript and staged production build.
- Source comparison and dry upload guard permit only the 17 reviewed website
  inputs; private backups, environment and native artifacts excluded. The pay
  workspace source is included by the existing monorepo upload, checked unchanged;
  only the dashboard build is deployed, not the separate payment service.

Tests use dummy data and make no live sign-ins, AI requests or payment attempts.

The existing Proxy sign-in gate now preserves validated path + query for protected
pages instead of dropping Billing's selected plan. Its authentication, revoked
session, suspension and account-onboarding checks remain in place. The OTP
confirmation route also uses the shared local-only redirect validator and keeps
the return path when a confirmation link is expired.

## Live release

- Production READY: `dpl_DYMaQ3rfg4E6qn85jFxG2KZR4AVX`,
  `https://oxyyra-chat-kyoz12drw-oxyyra-rgbs-projects.vercel.app`, promoted to
  `https://chat.oxyyra.com` after staged source/page checks.
- Next.js 16.3.8; build completed in 16 seconds. Local reviewed source snapshot;
  Git commit metadata was unavailable in this workspace.
- Public catalogue migration applied and recorded as `20261023191729` via linked
  Management API fallback (the migration connector was unavailable). Actual-anon
  rollback tests passed before application, including hidden-plan filtering,
  exact 11-field output and unchanged private table access.
- `node scripts/verify-home-pricing-public.mjs`: real anonymous browser checks at
  1440 / 390 / 320px passed, with all POSTs blocked. Live prices and quotas render;
  chosen Pro survives login → sign-up → login; green featured extension and
  installation guide appear; no overflow or browser page errors.
- Extension release 0.1.15, beta/versioned ZIPs and feed unchanged. SHA-256:
  `28b7d8accccaac20cdcb67cc0619369d38c78e6d3f2ec52147a4057cb2c00d43`.
- Bounded runtime scan: zero error entries in the preceding 10 minutes.
  Continuous monitoring/drains were not configured or audited in this task.
- No dependencies changed; the build still reports the same 16 pre-existing
  dependency advisories. This release is not a dependency-security remediation.

The previous custom-domain release was `dpl_DSVpP93PiRgfZnCDS3dVJjW33bgh`.
If a website rollback is needed, keep the additive public catalogue function and
the explicitly disabled promotion in place; neither requires reverting customer
payments or changing existing renewals.
