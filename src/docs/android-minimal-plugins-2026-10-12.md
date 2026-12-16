# Minimal Plugins store and Float polish — 12 October 2026

## Changes

- Ask Oxyyra remains left-aligned with an extra 10dp inset (14dp inside its tappable area).
- Both plugin catalogs now use existing website artwork, name/category/price and Active/Owned state only. Featured products remain pinned; smaller category rows and popular cards remain. Descriptions, preview replies, examples, features, promotion details and purchase/activation controls appear only after opening a plugin.
- The website's search/currency/category toolbar stays below the fixed navigation with a black-to-transparent background. The native toolbar is fixed over the scrolling catalog with the same fade treatment. Search and custom selectors remain functional; USD stays the display default and KES settlement is unchanged.
- Our checkout wording no longer names Paystack. Subscription checkout says `Pay <verified amount>`; Android's plugin handoff confirms the KES amount. Hosted payment-provider pages and required legal/privacy disclosures are not altered or concealed.
- Float has no `REPLY IDEAS · TAP TO COPY` heading. Swipe a reply horizontally towards the docked edge to dismiss that visible idea; other replies and the rail anchor remain. Vertical scrolling and copy taps remain, and accessibility exposes a Dismiss action. This does not delete saved reply history or send any message.
- Float's green orb continuously rotates slowly while visible/idle (10-second cycle) and faster during generation (1.8-second cycle). It pauses off-screen/detached and respects disabled system animations. Workspace/voice orbs keep their existing behavior.
- Existing generation limits, screen-reading consent, foreground-app approval, payment verification, Supabase catalog/ownership and uploaded JSON files are unchanged. No database migration or new permission is required.

## Verification

- Dashboard and Pay TypeScript and production builds passed (Next.js 16.3.8).
- Actual store component tested with mocked services at 1440/768/390/320px: no horizontal page overflow, minimal listings, custom currency selection, search, featured order, details, ownership, confirmation/cancel/activation/error states.
- Server-rendered checkout/header tests passed at 1440/390/320px, including provider-free amount wording, actual KES quote, retained auto-renewal disclosure, fixed headers and invalid-session fallback. No real payment was taken.
- Android: 104 unit tests passed, 0 failures/errors; lint: 0 errors, 94 warnings. Directional swipe policy is covered; dummy-data phone tests include actual swipe-to-dismiss and slow/fast orb checks.
- Final APK: `artifacts/android/oxyyra-chat-android-debug.apk`, 1,998,525 bytes; SHA256 `570E7217E2DB1B0653D68B6B427E572CE4357E757163946FC81A2D76D728EBC7`.
- First phone installation after the environment recovered was cancelled by Redmi (`INSTALL_FAILED_USER_RESTRICTED`). A user-approved retry installed the main APK. The helper was cancelled once, then installed successfully on its separately approved retry. No app data was cleared.
- The first physical dummy test passed the catalog/settings/navigation checks but exposed a swipe touch-target bug in Float. The handler now detects gestures whether events start on the container or a child, and short reply lists are bounded during measurement rather than resized inside layout.
- The corrected final build passed all 104 unit tests and lint (0 errors, 94 warnings) and was installed successfully on Redmi Note 11. Final `polishOnly` dummy-data instrumentation **PASSED** (instrumentation code -1), including the actual swipe gesture (dismisses without copying/generating), idle/working orb cycle checks, native Plugins listings/details, USD default, settings/cache, navigation and preserved consent. No accessibility permission, microphone recording, real chat read, payment or AI request was used.
- Final phone preview copies are retained in `artifacts/android/minimal-plugins-qa-2026-10-12/welcome-qa`. The temporary `com.oxyyra.chat.test` helper was uninstalled successfully, and its 15 verified dummy phone-preview PNGs were removed. The updated `com.oxyyra.chat` app remains installed; account data/customer files were not cleared. Local preview copies remain available.

## Deploy Result

| Target | URL | Exact production deployment | Status | Framework | Remote build |
| --- | --- | --- | --- | --- | --- |
| Website | https://chat.oxyyra.com | `dpl_4Niy6bPGeWSG17vahuSQMWFb2FMA` | READY, promoted | Next.js 16.3.8 | 13 seconds |
| Checkout | https://pay.oxyyra.com | `dpl_AB2PVKEYd5M4tVZtMkR1CEXFP7wf` | READY, promoted | Next.js 16.3.8 | 10 seconds |

Source: tested local working tree; this workspace root has no Git commit metadata. Pay was staged using the isolated release helper to include shared UI without changing project links or exposing environment files.

Both exact staged builds and both public domains passed read-only deployed listing/assets/gradient and invalid payment-session checks before/after promotion. Deployment Protection remains enabled. No real customer mutation, AI request, payment or permission grant was used.

Post-deploy observability: each exact deployment returned 0 error-log records in a bounded 15-minute scan (maximum 100 results). Drains and ongoing monitoring were not inspected or changed. Existing dependency advisories remain outside this UI update: remote installation reports 15 across the dashboard graph and one high finding in the isolated Pay graph. No dependencies/lockfiles were upgraded.

Web dummy previews: `.qa/automatic-shop-1440.png`, `.qa/automatic-shop-768.png`, `.qa/automatic-shop-390.png`, `.qa/automatic-shop-320.png`.
