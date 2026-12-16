# Mobile headers, subscriptions and setup picker

Implemented October 9, 2026. Prices, promotions, payment eligibility and subscription limits are unchanged.

## Interface

- Shared dashboard phone headers place credits immediately left of the far-right Oxyyra logo. The header remains fixed while page content scrolls.
- The mobile settings list ends with Oxyyra Chat branding, privacy policy and help links. The footer is hidden in desktop settings and mobile section-detail views.
- Billing uses dark rounded vertical plan cards, Oxyyra green, prominent prices, muted features and aligned actions. No decorative glows or outlines were added to the cards.
- Phone billing includes a current-plan card and real shortcuts to subscription management, receipts, usage and support. No unsupported pause-subscription feature was added.
- Workspace setup selection is an icon beside the input. Its custom popup opens above the composer and supports keyboard selection, Escape and outside click. The active name appears beside it.
- Purchased setups display their store names. A saved personal profile can now be named; imported JSON fills the name before the user saves. Earlier unnamed profiles use `Personal setup`, since the original name was not stored. Re-import or rename and save to label an existing profile.
- There is still one editable personal profile, plus all owned store setups and the administrator's default. This update does not create multiple independent uploaded personal profiles.

## Supabase

Applied `20261009005002_named_personal_ai_setup.sql` and deployed `ai-setups`.

The migration adds `user_ai_voice_profiles.setup_name` and a SECURITY INVOKER save wrapper. It preserves existing validation, paid-length checks and row security. Names and profile contents save in the same transaction. Existing save RPCs remain compatible and preserve a previously saved name.

## Verification

| Boundary | Evidence |
| --- | --- |
| UI rendering | Actual components exercised in headless Edge at 1440, 390 and 320 pixels; screenshots inspected. |
| Client requests | Billing request payloads retain currency, plan and manage flags; mock tests send no payments. |
| Database | Pre-install and post-install rollback tests passed name validation, failed-save atomicity, legacy compatibility, anonymous denial and cross-account isolation. |
| Live API | Isolated account saved a named profile, read it through deployed `ai-setups`, switched to default and restored the named profile. No AI or payment calls. |
| Cleanup | Live fixture removed; database confirmed zero named-setup test accounts remain. |
| Regression | Support/history, setup switching, unsaved draft protection, paid-length clamp, all paid-plan Longer saves and mobile keyboard layout passed. |

## Deployment

- Team/project: `oxyyra-rgbs-projects/oxyyra-chat`.
- Framework: Next.js 16.3.8, Node 24.
- Source: local workspace; no Git commit available.
- Production-target build: `dpl_BQRjeaDGTz5GEqKwgb5RGTkEKY8x`.
- Staged URL: https://oxyyra-chat-gfvxe4eby-oxyyra-rgbs-projects.vercel.app.
- Build status: Ready; build duration 36 seconds.
- Homepage staged smoke check: HTTP 200 via protected-deployment access.
- Promoted this exact build successfully to https://chat.oxyyra.com (no rebuild).
- Public homepage: HTTP 200; all five stylesheets returned HTTP 200 and contained the mobile billing summary, settings footer, composer setup picker and credit/logo group styles.
- Bounded deployment runtime-log scan: last 15 minutes, error level, maximum 100 entries; command succeeded with zero error entries. This is a limited spot check, not a guarantee of future error-free operation.

Known build warnings: 15 existing dependency audit findings (1 low, 2 moderate, 9 high, 3 critical), Node major-version range and unreviewed package install scripts. No unrelated dependency upgrades were performed. Recurring monitoring was not configured; log drains were not audited.
