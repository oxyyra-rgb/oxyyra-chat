# Subscription welcome and consistent checkout

New email accounts and completed Google registrations receive a display-only
`oxyyra_billing_welcome_pending` Auth metadata flag. At their first eligible
signed-in platform page, the Billing picker opens after their balance loads.
Continue free for now, close, Escape, or continuing to checkout dismisses it.
Dismissal is saved to their Auth metadata, with a local per-account fallback.
Existing users are not retroactively prompted. Onboarding, login, reset,
admin, and Mini/extension pairing screens do not show this welcome dialog.

The choice does not grant access, reset allowances, or consume credits.
The three lifetime free generations remain shared by Mini and the extension;
the website AI Workspace remains subscription-only. Exhausted-trial prompts
and manual credit-counter prompts still work. Token refresh does not dismiss
an open picker.

Billing, credit-counter/welcome dialogs, and verified subscription checkout
use `packages/shared/ui/subscription-plan-card.tsx` and its stylesheet. All
features and device allowances are shown, with flat backgrounds and no glows.
Checkout retains signed-session validation, the server quote in KES, explicit
renewal information, and user-initiated Paystack checkout. No prices, billing
rules, or subscription records were changed. No SQL migration was required.

Downloads/Store navigation and the organized checkout header stay at the top
while their content scrolls. History initially focuses its close button rather
than its search input; explicit search and rename still accept keyboard input.

## Verification

- Both Next.js production builds and TypeScript passed.
- `scripts/verify-subscription-welcome-browser.mjs`: actual shared components,
  first-login welcome/dismissal, returning/paid/onboarding exclusions, manual
  credits, token-refresh stability, no free access changes, aligned actions,
  correct checkout payload, and computed Billing/popup style equality.
- `scripts/verify-checkout-headers-browser.mjs`: actual server checkout and
  Downloads/Store navigation at 320, 390, and 1440 pixels; fixed headers, no
  horizontal overflow, complete card, price and renewal disclosures. Private
  services are isolated mocks, not a live payment test.
- Existing subscription/workspace/history browser regressions passed.
- Payment payload, signature and billing-currency tests passed with mocked
  fetch. No payments were taken or real customer accounts changed.

## Deployment targets

Dashboard: `oxyyra-rgbs-projects/oxyyra-chat` → https://chat.oxyyra.com.
Payment: `oxyyra-rgbs-projects/oxyyra-pay` → https://pay.oxyyra.com.

Pay now shares source with the monorepo. Prepare a fresh, isolated release with
`scripts/prepare-pay-release.ps1`, then run the Vercel CLI from the returned
directory. It copies only Pay and shared source, package manifests and a verified
Pay project link; no .env files, credentials or browser traces are included.
`vercel.pay.json` becomes that release's actual `vercel.json`, building only
`@oxyyra/pay` and publishing `apps/pay/.next`. Project-wide settings and the
dashboard link remain unchanged. Stage with `--prod --skip-domain`, test the
exact deployment and promote that tested build. Do not upload only the standalone
`apps/pay` folder: that would omit shared UI. Passing `--local-config` against the
original monorepo still allowed the remote build to read its dashboard config,
so the first staged Pay attempt failed and was not promoted.

No Git commit is available: this checkout is not a Git repository. Local CLI
source releases are verified by exact deployment IDs and build output instead.
Existing dependency security warnings are not resolved by this UI work. Drains
and continuous production monitoring have not been audited or configured here.

## Production release — 9 October 2026

| Target | Public URL | Verified deployment | Status | Framework | Vercel build duration |
| --- | --- | --- | --- | --- | --- |
| Production dashboard | https://chat.oxyyra.com | `dpl_8t3Lm7o7RJSXBQ7hPwab6bi8RpDh` | READY | Next.js 16.3.8 | 21 seconds |
| Production checkout | https://pay.oxyyra.com | `dpl_6EtHsR8EJBmUL8N9vU6FnCbRszXH` | READY | Next.js 16.3.8 | 37 seconds |

The exact production builds were staged, checked through authenticated Vercel
curl with protection still enabled, and promoted without rebuilding. Inspecting
both public domains resolved to these same deployment IDs. The local checkout
has no Git commit; the source is the tested local working copy.

`scripts/verify-subscription-release.mjs` passed against the staged URLs.
`scripts/verify-subscription-public.mjs` passed against the public homepage,
Downloads, Store, and checkout; their actual CSS/JS assets include the new shared
cards, fixed headers, welcome preference, and Continue free for now choice.
`scripts/verify-payment-public.mjs` confirmed configured payment credentials,
denial of invalid payment sessions and unsigned webhooks, and authenticated
Billing routing. No signup, real user change or payment was made by these tests.

The final bounded 15-minute, maximum-100-result error scan returned zero dashboard
entries and one Pay entry: `/api/paystack/initialize` logged
`billing_session_invalid` from the deliberate invalid-session security test,
which correctly returned HTTP 400. No unexpected error was found in that scan.
This is not ongoing monitoring or a guarantee of no future errors. Drains remain
unaudited. Installation reported existing dependency
findings: 15 for the dashboard dependency graph (including 3 critical) and 1 high
for the isolated Pay dependency graph. Resolving them requires separate reviewed
dependency updates; they were not altered by this UI release.
