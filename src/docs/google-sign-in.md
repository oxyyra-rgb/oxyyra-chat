# Google sign-in

Google sign-in/signup now use Google Identity Services directly on `chat.oxyyra.com`, not the Supabase OAuth browser redirect. The official Google button opens Google's identity popup and sends its credential to an Oxyyra Server Action. The server exchanges it through `signInWithIdToken` and writes the existing Supabase cookie session. No paid custom-domain feature is needed. Google controls the exact site/app-name wording; the Supabase callback is no longer part of this website sign-in handoff.

The server discovers only the public Google Web client ID from the already configured provider's authorize response (manual redirect; five-minute client-ID-only cache). It never forwards that URL/state to the browser or reads the Google secret. The secret stays in Supabase provider configuration. Only basic identity is requested, not offline Google API access.

Each attempt uses a random 32-byte challenge in a ten-minute, host-only `__Host-` Secure HttpOnly SameSite=Strict cookie. Google receives its SHA-256 hash; Supabase verifies the raw challenge against the signed Google ID token. The challenge is consumed on every completion attempt. Server Actions additionally require the production Oxyyra Origin and bounded credential input. No unverified JWT/email is used for identity or permissions. No direct OAuth fallback is offered if the Google script is blocked: email sign-in remains available. Concurrent tabs can invalidate an earlier challenge; retry creates a fresh one.

## Console configuration

In the existing Google Web OAuth client, preserve existing entries and add:

- Authorized JavaScript origin: `https://chat.oxyyra.com`
- Preserve the existing redirect URI `https://ikeenymyngipvdraievw.supabase.co/auth/v1/callback` for provider compatibility. It is not used by the new website's direct Google popup. No new redirect URI is needed for the JavaScript callback mode.

In Supabase → Authentication → Sign In / Providers → Google, enable the provider and enter the Web Client ID and Client secret. In Authentication → URL Configuration, allow `https://chat.oxyyra.com/auth/callback` (with query parameters accepted by Supabase redirect matching). Keep existing email recovery and website URL entries. Ensure the Google OAuth audience is published for external users, not limited to test users, and basic scopes/branding/privacy configuration are appropriate.

## Registration

New Google accounts get a server-created, read-only `google_registrations` row. After Google login they complete name, organisation and the same self-declared 18+ date check used by email signup. Only an authenticated, own-account, database-validated completion RPC can clear the gate. The birth date is not persisted in application tables. This is self-declared age assurance, not government-ID verification. Website navigation and both AI functions reject pending registration. Existing email accounts and previously completed registration are not renamed or re-registered on each sign-in. Identity linking is Supabase-managed; no client email matching or manual admin grants are added.

Local destinations are validated against open redirects, and Mini pairing parameters are retained. Admin accounts still require the fixed allowlist, a live Auth session and their own PIN; Google login does not waive these protections. Suspension/password-reset and subscription/device limits remain enforced.

## Checks

- `scripts/inspect-google-auth.mjs`: public provider status and Google authorization redirect; no secrets or OAuth state printed.
- `scripts/verify-google-identity-config.mjs`: safe client-ID discovery/cache validation and the live public provider configuration.
- `scripts/verify-google-auth.mjs`: mocked actual direct Server Actions, nonce/cookie/Origin validation, replay/expiry rejection, fresh identity, onboarding and preserved email callback.
- `scripts/verify-google-auth-browser.mjs`: actual components at desktop/mobile widths, pending state and unchanged email age step.
- `scripts/verify-google-registration.sql`: real rollback-only registration/RLS/RPC tests.
- `scripts/verify-live-google-auth.mjs`: fresh Edge context; official Google SDK buttons, secure nonce cookie, responsive 1440/390/320px layout and direct Google popup referencing Oxyyra without a Supabase callback or hostname. It stops before login/consent and never uses saved Google credentials. Latest production check passed on `dpl_9MvQ7Z1tBBA1A1Asygbxy3dSWTvb`.

A real consent/login must be completed manually using a Google account; automated checks do not access someone’s Google account or prove their console publishing/consent settings.
