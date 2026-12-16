# No-payment testing plans and support spacing

## Behaviour

The confirmed existing owners morganwashialialex@gmail.com, oxyyra@gmail.com and suleimancaleb39@gmail.com can activate no-payment plans in their original workspaces. Identity, ownership, fresh Auth session, suspension and registration/reset requirements are checked on the server. The third account was added on 20 October 2026, bound to its verified Auth UUID and owned workspace.

Choosing a plan in Billing or the subscription popup activates its ordinary subscription row without visiting Paystack. The old unlimited-AI, 25-action testing and device-cap bypass metadata was removed for these two accounts only. No plan was automatically selected during rollout.

Plan capabilities, action allowances and administrator usage overrides still apply. Separate device-cap exceptions are now enabled for these three approved accounts; they do not grant unlimited AI or admin rights. The configured plans at original release had 40 / 400 / 1,000 / 2,500 actions for the day pass / Solo / Pro / Team; current admin-configured allowances remain authoritative. Daily and monthly test cycles expire normally; switching within an unexpired cycle does not reset its start or discard consumed usage. Test plans do not auto-renew or auto-charge. Select a plan again after its cycle expires.

Billing identifies these as no-payment test plans. They do not create payment transactions, checkouts or receipts. Existing provider-backed subscriptions cannot be overwritten by this flow. Other customers retain the existing Paystack checkout.

## Reply settings

The existing paid-access policy includes every active non-free plan: the day pass, Solo, Pro and Team. Short allows up to 22 words, Medium up to 50, and Longer up to 100. Longer is a maximum, not a promise of exactly 100 words. Saved preferences, generation prompts and output checks remain in use. Expired/free access falls back to Short.

The settings UI and real database save function were tested for Longer on all four plans. The actual generation-preference loader and workspace formatter were checked for all three word limits without calling the AI provider.

## Support UI

Status records, including “Request closed by support,” now retain 15px vertical / 18px horizontal padding. Message bubbles cannot shrink into clipped content when the chat scroll area fills. Timestamp wrapping and line height are explicit. Desktop, 390px and 320px popup checks passed.

## Verification

20 October addition: `scripts/manage-caleb-testing-exceptions.mjs --test`, `--apply` and `--verify` check all three exact identities, wrong-workspace/ordinary-user denial, private privileges, the new device metadata and unchanged existing metadata/subscriptions. Migration: `20261020150201_add_caleb_testing_exceptions.sql`. No plan was selected for the new account, no admin role was granted, and no payment or AI request was made. `scripts/manage-device-limit-exceptions.mjs` now includes the third approved account. The verification/release notes below describe the original two-account rollout.

The migration is live and recorded. A direct post-apply check confirmed payment-free plan eligibility and the device exception for suleimancaleb39@gmail.com, with platform-admin access false. Device-gate regression tests passed. The security advisor still returned 19 warnings; none mention the changed private eligibility function. These pre-existing warnings were not modified by the account grant.

- scripts/manage-testing-plan-pass.mjs --test and --verify: rollback tests passed for both owners, ordinary-user denial, invalid sessions, all four plans, save-settings, quota exhaustion, expiry/renewal and paid-provider protection.
- scripts/verify-test-plan-settings.mjs: actual settings component, paid/free gates, Longer save, billing route and reply-policy tests passed. Private boundaries were mocked; no payments or AI calls.
- scripts/verify-conversation-panels-browser.mjs: status padding, popup scroll layout and support/history regression checks passed.
- scripts/verify-billing-workspace-browser.mjs: ordinary checkout request, plan alignment and responsive workspace checks passed.
- Production dashboard build passed.
- scripts/verify-support-panels-live.mjs: live status-message padding at three widths, ordinary-account no-payment denial, and ordinary paid-checkout response passed along with support/history regressions. Temporary QA account, workspace, messages and sessions were removed. No payments or AI calls.

## Deploy result

- URL: https://chat.oxyyra.com
- Target: production
- Status: READY
- Deployment: dpl_AoB6QifjDtVT9NSzGy6DchuQ4M7i
- Source: local workspace; no Git repository available.
- Framework: Next.js 16.3.8.
- Remote build output completed in 15 seconds.
- Exact staged deployment returned HTTP 200 before promotion.
- The public domain was inspected and resolves to this READY deployment.
- Migration: supabase/migrations/20261008211443_testing_plan_pass.sql, installed and recorded atomically.
- No Edge Function code changes were necessary; existing gates read current metadata/subscription records.

### Post-deploy observability

Zero runtime error records were returned in the bounded 15-minute check of this deployment. Drains were not inspected or changed; no recurring monitoring was installed.

The existing 19 Supabase security warnings and 15 dependency vulnerabilities (including three critical) remain. None of the new functions/tables generated an advisor warning. This scoped release does not replace a launch security audit.
