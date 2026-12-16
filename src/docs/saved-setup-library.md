# Saved setup library and billing currency

The Workspace composer expands into an inline selection area. Its icon matches
the 29 × 29 attachment button. Six choices fit each page; further pages remain
available without an internal scrollbar. Selection closes after a successful
switch, preserves the message draft and starts a fresh conversation context.

Settings uploads remain drafts until **Save settings**. Each different setup
name creates a private library entry. Re-uploading the same name updates that
entry. Ordinary edits update the selected personal setup. Each entry contains
its own preferences, instructions and complete examples, including empty example
lists. Default and purchased setups stay available; plan permissions still apply.

The existing personal profile is preserved by the migration. Files overwritten
before this library existed cannot be recovered automatically; upload them again
and save them to add them to the list.

Billing defaults to USD. The current-plan amount uses the verified paid amount
and its recorded currency where available, preserving discounts. No-payment test
plans use the matching currency price row and seat add-ons. USD/KES conversion is
display-only at the existing 130 KES/USD rate. Paystack still charges KES. No
plan prices, customer subscriptions or payment records were changed.

## Verification

- Production build and TypeScript passed locally and on Vercel.
- UI tests: 320, 390 and 1440 pixels; matching button dimensions, inline selection,
  pagination, no internal scrollbar, auto-close and currency switching.
- Settings test: three uploads, default and purchased switching, isolated examples,
  free-length clamp, draft protection and failed-switch recovery.
- Workspace/history regression and all-plan Longer/free-trial lock tests passed.
- SQL rollback tests: three independent saved profiles, same-name replacement,
  selected edits, invalid input, cross-account RLS, session ownership and cleanup.
- Live isolated-account test: authenticated saves/API selection/restore and paid
  length denial passed; the temporary account and workspace were removed.
- Supabase advisors: 19 pre-existing security warnings remain; no findings on the
  new saved-setup table/functions. No unrelated auth or function grants changed.
- Vercel build reports 15 pre-existing dependency vulnerabilities (3 critical).
  Dependency/security remediation is a separate task, not implied by these UI tests.

## Deployment

Supabase migration: `20261009062522_saved_personal_setup_library.sql` installed
atomically with migration history. Updated authenticated `ai-setups` Edge Function
deployed to `ikeenymyngipvdraievw` without disabling JWT verification.

Vercel project: `oxyyra-rgbs-projects/oxyyra-chat`.
Deployment: `dpl_2rjQiE41FgB7twYnjENqPNuq8uvj`.
Exact URL: https://oxyyra-chat-7m03xr6ui-oxyyra-rgbs-projects.vercel.app
Target: production; framework Next.js 16.3.8; source local workspace (no Git repo).
Ready build: 25 seconds (12 seconds for the framework build). Exact-build
promotion succeeded; `chat.oxyyra.com` was inspected and resolves to this same
Ready production deployment. Deployment protection remains enabled.

Staged check passed through authenticated `vercel curl`: homepage, all five CSS
assets including the inline selector, and protected Billing redirect to login.
Public post-promotion check passed: homepage 200, five stylesheets 200, new inline
selector styles present, and unauthenticated Billing redirects to login (200).
A bounded 15-minute/100-entry runtime error query returned zero entries.
The live test cleanup was also independently checked: zero remaining accounts
matching this test harness’s unique email prefix.

No recurring monitor was installed. Bounded runtime logs only; log drains were
not audited, so ongoing monitoring coverage is not asserted.
