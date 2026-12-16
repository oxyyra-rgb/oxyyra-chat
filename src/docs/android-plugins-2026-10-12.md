# Android AI Plugins and Float update

## Delivered behavior

- The Android and website interface uses **AI Plugins**. Existing `oxyyra-ai-setup` JSON, Supabase `ai-setups/packages` paths, saved library keys, product IDs and old links remain compatible. No uploaded configuration or admin default was rewritten.
- Android has a native catalog with search, categories, USD/KES display, featured products, popular purchases and an owned collection. It reads published products, personalized promotion quotes and the current user's purchases from the same Supabase data as the website. Account-scoped memory avoids unnecessary repeat loading; refresh and return from checkout check purchases again.
- Purchased plugins can be activated through the existing entitlement-checked `ai-setups` service. Switching starts a fresh workspace conversation without deleting the existing conversation or current draft.
- Checkout and JSON downloads use the existing website. The Android account ID is an expected recipient, not authorization. The website checks it against fresh authenticated identity again inside purchase/activation actions; mismatched accounts cannot buy or activate through this handoff. No native bearer token goes into a URL. Paystack remains KES settlement; USD display is the existing 130 KES/USD policy.
- Google sign-in/sign-up starts the existing branded website login in a trusted external browser, completes any required adult registration, asks to connect the displayed account, and returns to Android. It does not use an embedded OAuth WebView or require new Google client secrets in the APK.
- Settings includes Log out. Local session and account-scoped memories clear even if remote logout fails; saved server chats and plugins remain intact.
- Compact Ask Oxyyra is left-aligned. In Tabs only, Plus is first/far left. Existing one-shot entry stroke and slide-out navigation remain.
- Float controls have a rail anchor independent of result-list height. Replies expand above or below according to available space instead of moving the rail toward the chat input. Left-edge alignment is retained on expansion and drag.
- Explicit Generate capture includes the qualified chat title when exposed and up to eight earlier visible messages, oldest first, plus the latest incoming message. Left/right bubble edges infer incoming/own roles. Ambiguous sides, oversized context, a latest outgoing message, private fields or unsupported screens fall back to paste. Limits remain 350 visible nodes, 4,000 characters per message and 8,000 total captured characters. No screenshots, background message collection or automatic sending.
- The updated Float disclosure requires consent again once for the broader capture scope. Approved app choices are retained, but capture cannot resume until the new disclosure is accepted.

## Browser handoff security

- Each attempt has a random 256-bit state, a ten-minute expiry and an ephemeral RSA-2048 public key.
- The phone's ephemeral private key is AES-GCM encrypted at rest by a non-exportable Android Keystore wrapping key, bound to the attempt state. Explicit software RSA OAEP uses SHA-256 and MGF1-SHA256 to match the website across older Android crypto providers.
- The website rechecks authenticated identity, session revocation, suspension, password-reset requirements and Google onboarding before calling the existing authenticated one-use token issuer. It does not issue a connection token during page rendering.
- The fixed `oxyyra-chat://auth/callback` carries only state and ciphertext, never a raw password, Google ID token, access/refresh token or plaintext one-use token hash. Android checks exact callback origin/path, duplicate fields, ciphertext length, challenge and expiry before decrypting and consuming the attempt once. Supabase verifies the one-use hash and creates a distinct session stored through the existing encrypted session store.
- No service-role or payment secret is embedded in the app. These remain on the existing servers. Invalid callbacks do not switch an already signed-in account.

## Verification / rollout

- Native unit tests cover context roles/bounds, rail placement, encrypted callback parsing, replay/expiry, catalog price/quote parsing and account-pinned handoff links.
- Mocked website tests cover Google nonce/registration, Android authenticated issuance and blocked accounts, checkout account matching, catalog UI across four viewports, JSON compatibility and generation prompt isolation. No live AI request, payment or customer mutation is part of these tests.
- The `generate-replies` context-label addition was deployed to `ikeenymyngipvdraievw`; authentication and quota settings were preserved.
- Production website deployment `dpl_GTBeCMAS4xXswV6zvQhvzR8Sfp1k` was staged, checked through existing protected access and promoted. A final product-count wording correction was also staged/checked/promoted as `dpl_HWxatXsaQG2k9YbKXMGYoD7w2efn` (9-second remote build). Live `/download`, `/download/ai-setups` and Android login-gate checks passed.
- Real third-party chat accessibility compatibility and a real Google account sign-in/payment remain manual acceptance checks. Automated phone tests use only dummy data; they do not grant accessibility/mic permissions or read real chats.
- This is a development/sideload APK. A Google Play release needs a separate review of digital-goods billing and accessibility disclosures; this update does not claim Play Store publication readiness.

Official implementation references: [Android cryptography](https://developer.android.com/privacy-and-security/cryptography), [Supabase Google Auth](https://supabase.com/docs/guides/auth/social-login/auth-google).

## Deploy result

- URL: https://chat.oxyyra.com/download/ai-setups
- Target: production; status: READY.
- Source: local working tree (workspace root has no Git commit metadata).
- Framework: Next.js 16.3.8; final remote build: 9 seconds.
- Post-deploy error scan: 0 error-log records for the final deployment over the checked 15-minute interval (also 0 for the preceding deployment's 30-minute scan). External drains/ongoing monitoring were not inspected or altered.
- Production dependency audit: 1 existing high-severity transitive `source-map-js` warning, 0 critical findings. No dependencies or lockfiles were upgraded in this UI/auth update; separate dependency maintenance is still needed.
- Android main APK installed successfully. 99 native unit tests passed with 0 failures/errors; lint: 0 errors, 92 warnings. APK size: 1,312,529 bytes; SHA256: `A5403BDC8BC28AB59046B576BE8A8053EBC305E9D58FE092B99988ED2AE57346`.
- Temporary phone helper: first run stopped on the old “Download JSON setup” label. Main app behavior was correct; the helper expectation was updated for the Plugins rename. Redmi then cancelled two streaming update attempts. A normal non-streaming installation succeeded without weakening security settings.
- Final Redmi dummy-data checks **PASSED** (`polishOnly`, instrumentation code -1): native Plugins catalog/owned detail buttons, USD display, far-left Tabs Plus, Settings logout entry, grouped AI editing/cache, pinned overview, history layout, Float layouts/one-shot motion and actual Android AES-GCM/RSA-OAEP handoff/replay tests. No real Google account, payment, AI request, microphone recording, permission grant or chat-screen read was used.
- Dummy preview copies were saved under `artifacts/android/plugins-qa-2026-10-12`. The temporary `com.oxyyra.chat.test` helper was uninstalled successfully, and its 15 verified dummy phone-preview PNGs were removed; local copies are retained. The main `com.oxyyra.chat` app remains installed. No account data or customer files were cleared.
