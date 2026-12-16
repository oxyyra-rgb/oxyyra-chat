# Five-generation shared trial (24 October 2026)

Each confirmed, non-anonymous account has five lifetime successful generations
shared across website/Android Workspace, Windows Mini, browser extension, devices
and workspaces. One Workspace answer or request for reply ideas is one generation;
copying/inserting a suggestion is not another. Idea counts remain plan-controlled.
Failed attempts consume no generation credit; known provider tokens/costs are
still recorded. The existing used counter is retained, not reset or re-backfilled:
someone who used three now has two left, not five new credits.

Workspace text generation is included in the free trial. Exhaustion blocks all
generation sources server-side until a plan is active. Attachment capabilities
remain plan-controlled. Paid prices, allowances, testing passes, admin overrides,
devices, session revocation and suspension controls are preserved.

The header shows remaining generation credits. Overview retains the connection
banner until extension setup is confirmed; afterwards its slot offers an upgrade
at <=2 free credits or <=10% of paid period credits. Workspace uses inline upgrade
copy after exhaustion, not an automatic modal/banner, and keeps history readable.
Mini/extension keep their final replies and link to the existing subscription picker.
Checkout uses the existing signed billing endpoint; no payment is taken without
the customer completing checkout. USD is a display currency; checkout is KES.

## Enforcement

`ai_free_credits` is a server-only RLS-protected ledger. Quota reservations lock
organization then user, including pending requests, before admitting a request.
The client cannot choose its user ID or reset the allowance using another tool.
The authenticated `credit-balance` function uses the validated session identity.
Refreshes show cross-client consumption; server checks remain authoritative.

## Verification and deployment

- `scripts/shared-trial-rollout.mjs --test` / `--installed-test`: rollback-only SQL.
- `scripts/test-five-trial-ui.mjs`: upgrade and admin UI, 1440/390/320px.
- `scripts/verify-workspace-streaming-browser.mjs`: real Workspace flow, free access,
  exhausted controls, readable history, no new-chat bypass, streamed reply handling.
- `scripts/test-overview-extension-banner.mjs`: confirmed-account connection slot.
- Migration: `20261023224713_shared_five_generation_trial_usage.sql`.
- Deploy `generate-replies`, `workspace-chat`, `credit-balance`, `admin-console`.
- Extension 0.1.16 updates trial wording; readers/permissions are unchanged.
- Admin → AI usage: search accounts, remaining shared allowance, per-account
  all-time tokens, requests, estimated USD provider cost and paginated event ledger.
  Cached tokens are included in input; reasoning is included in output. There is
  no invented token balance: plans meter generations, not a fixed token pool.

Old client builds remain server-limited but need an update for the new counter
and subscription prompts. Never log service credentials or customer tokens.

## Historical release — 8 October 2026 (superseded above)

- Supabase migration applied and recorded; the three trial Edge Functions are
  deployed to `ikeenymyngipvdraievw` with JWT verification enabled.
- Vercel production deployment `dpl_6YZedCx9RyFE7GV1A6KP1FYXfAcb` is READY
  at https://chat.oxyyra.com (Next.js build completed successfully).
- Downloads publish extension 0.1.5 and Mini 0.6.0. Both public ZIP checksums
  matched the locally built archives; the download labels match these versions.
- Live database rollback checks passed, including permanent unlimited AI and
  device exceptions for the two approved accounts. Their counter shows Unlimited.
- `scripts/verify-free-trial-live.mjs --website` passed using a temporary confirmed
  account: mobile sign-in, counter, subscription-only workspace, three successful
  real generations shared across two devices, fourth request denied, automatic
  subscription popup, responsive layouts at 1440/390/320px, checkout redirect,
  and credits persisting after sign-out/sign-in. Payment navigation was intercepted;
  no payment was initialized. Temporary accounts and test data were removed.
- The credit endpoint uses the documented `data` context result, and the three
  functions pin `@supabase/server` to 1.9.1 to avoid dependency API drift.
- A bounded check of the final deployment's runtime error logs returned no entries.

This verifies the trial rollout, not a complete launch security audit. Existing
dependency audit warnings and unrelated Supabase advisor warnings remain outside
this release. Mini compiled and published successfully; Windows Application
Control prevented automated native app execution on this machine, so native
cross-app interaction still needs a manual check. Mini requires .NET 10 Desktop
Runtime. Existing installations need the updated download to show the new UI.
