# Native Google sign-in and streamlined Plugins — 12 October 2026

## Scope

Android and website catalog lists use photographs only for Chat Moderation and Your own setup, stacked separately. Other products are compact icon/name rows with a plus affordance opening existing details. Prices, examples and checkout/activation stay in details. Uploaded plugin files, purchases and payment verification are unchanged. Two optimized, EXIF-stripped JPEGs were derived from the supplied originals; originals remain untouched.

Android currency selection is a custom anchored overlay and must not move Explore. The website retains its custom currency control and fixed gradient header.

## Google configuration

- Android package: `com.oxyyra.chat`.
- Debug SHA-1: `B5:11:8F:92:2C:3D:D7:DB:0F:48:37:3E:CC:4F:F1:72:DC:58:68:51`.
- New Android client (user confirmed): `503039838869-bjpmho4faatksh6d50a6si95vmpqqfr4.apps.googleusercontent.com`.
- Existing Web/server client (verified against current authorization redirect): `503039838869-gnbkbf88c054d2969as4k765l0fv32lq.apps.googleusercontent.com`.

The Web ID is the Credential Manager server-client ID and Google token audience. It is public; no client secret belongs in the APK. No existing provider configuration was replaced. Future release/Play signing certificates require their own Android OAuth client.

Android uses official Credential Manager 1.6.0 and Google ID 1.2.1, locked in Gradle. The explicit Google button opens Android's account chooser. Every attempt gets a fresh 256-bit nonce; Google receives its SHA-256 hash and Supabase receives the raw nonce for verification. Supabase verifies tokens and returns the session; local JWT claims never grant permissions. Only the refresh token goes through the existing encrypted session store. No Google ID token is logged or persisted. Sign-out clears credential-provider selection as well as the local session.

New Google users complete name/workspace and the existing server-enforced 18+ date-of-birth self-declaration. DOB is checked, not stored. Restored sessions are validated and pending registration is checked before entering workspace. Existing linked accounts retain their settings. No database migration or privilege expansion is included.

## Entry flow

Fresh installation: existing logo loader → onboarding → sign-in/sign-up choice. Completing onboarding alone does not turn a fresh user into a returning guest. After a successful account sign-in, returning logged-out users can open the guest workspace. Guest UI never grants AI access or changes credit limits. Updates preserve app preferences/account data; testing must not clear the user's installed app.

## Verification status

- Final Android build passed: 111 unit tests, zero failures/errors; lint zero errors, 145 warnings. Unused transitive biometric/fingerprint permissions are removed from the merged manifest. APK size 6,291,230 bytes; SHA-256 `EE09365A3845182D32B8C70353EC05036765EC135796E33FC7A7ECEFDD120AA5`. Its certificate SHA-1 matches the user's Android OAuth client configuration above.
- Website TypeScript and production build passed. Actual component mocked browser checks passed at 1440/768/390/320px, including stacked photos, compact icon rows, no listing prices, plus affordances, search/currency, detail/ownership/activation/error behavior and no page overflow. Mobile screenshot visually reviewed.
- Website staged and exact deployment/asset checks passed before promotion. Live `https://chat.oxyyra.com` then passed the same read-only checks. Production deployment: `dpl_Ba1iYgSfkTdS5qDb1UFxfvwkFENs`, `https://oxyyra-chat-dll6fiioo-oxyyra-rgbs-projects.vercel.app`, READY, Next.js 16.3.8, remote build 32 seconds. Source is the tested local working tree (workspace has no root Git commit metadata). Payment site is unchanged.
- Bounded 15-minute deployment error-log scan returned no error records (limit 100). Protection remains enabled. Drains/ongoing monitoring were not changed or inspected. Existing web dependency audit findings remain outside this UI/auth update (15 reported by remote install); no unrelated packages were upgraded.
- Main phone install was attempted, then retried with explicit user approval. Both streamed attempts returned `INSTALL_FAILED_USER_RESTRICTED`; the owner confirmed no prompt appeared. Read-only checks then showed an intermittent offline USB connection, followed by no attached device. A normal `--no-streaming` install could not start because serial `3ee06944` was absent. The installed app's read-only last-update timestamp remained 2026-10-12 06:09:14, so the new build is **not yet installed**. No security setting was changed, no main data was cleared, and no new helper was installed. Reconnection was requested before further installation.
- Physical dummy-data checks remain pending. Real Google chooser/Google Cloud configuration acceptance requires a user-driven sign-in on the updated phone. Automated checks do not open the user's chooser, read real chats, enable permissions, record audio, call AI or take payments. No app data is cleared to simulate a fresh install; first-install routing is covered by isolated unit tests.
- After a later explicit retry, serial `3ee06944` was online and the verified APK transferred successfully using normal `--no-streaming` installation. Redmi still returned `INSTALL_FAILED_USER_RESTRICTED: Install canceled by user`. Read-only package inspection again showed the old 06:09:14 update timestamp and no installed helper. The remaining blocker is now phone-side installation approval/restriction, not absence of USB connectivity. No further automatic retries or security-policy changes were made.
- Manual-install diagnosis: both newly downloaded Oxyyra APKs on the phone are exactly 6,291,230 bytes and match the verified SHA-256. Android API 33 is supported and `/data` has about 11 GB free. APK Signature Scheme v2 verification passes specifically for API 33. System logs show the owner uninstalled the earlier app at 18:23:35; no Oxyyra package is currently installed. The manual install session `490911155` passed its integrity check but failed at 18:24:43 with `INSTALL_FAILED_VERIFICATION_FAILURE: Install not allowed`. The required verifier is `com.android.vending`; Google verifier warning-mode activity appeared during that session. The specific on-screen warning/rejection reason is still needed before attributing it to Play Protect malware detection versus developer-verification policy. No protections were disabled. One further diagnostic installation was explicitly authorized and returned `INSTALL_FAILED_USER_RESTRICTED` at 18:32:02; no additional installs are being retried automatically. These are phone-side verification/approval failures, not a truncated APK, API-level incompatibility or a signature-verification failure.
