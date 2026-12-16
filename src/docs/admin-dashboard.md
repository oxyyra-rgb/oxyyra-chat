# Oxyyra admin dashboard

Entry point: `/admin`. The Overview sidebar includes an admin link for the two permitted accounts only.

## Access and PINs

- `morganwashialialex@gmail.com` — Auth ID `16b1fed5-405e-4a8f-842a-72bb9cb8d51a`
- `oxyyra@gmail.com` — Auth ID `1e23672a-de97-457d-9631-6e71bd6e52f5`

Both identities must retain their verified email and fixed Auth ID. User-editable metadata is never used for admin authorization.

Each admin enrolls their own 8–12 digit PIN in the website. No PIN was preconfigured. PINs are hashed with PBKDF2-SHA256 (600,000 iterations), a random per-account salt and a separate Edge-only pepper. Five failed attempts cause a 15-minute cooldown; rapid attempts are also throttled.

An admin PIN session is bound to the current Auth session. Every protected API request checks that the Auth session still exists, checks the fixed allowlist and requires the PIN session. Sessions expire after three minutes without server activity, with a separate browser lock after three minutes without user input. Heartbeats are triggered by actual user input, not by an always-running background poll. A PIN session also has an 8-hour absolute lifetime. Refreshing the admin page requires the PIN again. Lock and PIN changes revoke the relevant PIN sessions.

The PIN-session token is stored in a Secure, HttpOnly, SameSite=Strict cookie, scoped to `/api/admin`. Browser JavaScript never receives it. The same-origin proxy rejects cross-origin requests. PINs and tokens are never logged, placed in localStorage, or included in audit records.

If a PIN is forgotten, project ownership must be verified and the account's PIN state reset through a trusted Supabase administrator. There is deliberately no public PIN reset endpoint or shared recovery PIN. Do not rotate `ADMIN_PIN_PEPPER` as a routine deploy step; rotation requires PIN re-enrollment.

## Campaigns

Create a draft, upload a PNG/JPG/WebP image (maximum 3 MB), edit the title/message and optional button, select the audience and schedule, then publish. New campaigns start unpublished. HTTPS and safe site-relative button links are accepted; arbitrary HTML and JavaScript links are not.

Public images are stored in Supabase `campaign-images/uploads/`. Only the admin API can upload them. The public campaign endpoint exposes currently active published marketing fields only. Drafts, private notes, credentials and default AI profiles never appear in that endpoint.

Popups are not displayed on login, password recovery, desktop connection, suspended-access or admin pages. Dismissal is remembered for 24 hours per browser and campaign revision. Revising a campaign gives it a new dismissal identity. Pausing or ending a campaign prevents it appearing on subsequent page loads.

## Clients, subscriptions and purchases

Client search is paginated by name/email. Private notes are stored in `admin_client_notes`. Suspend/reactivate changes `client_access_controls`. Suspension blocks the Oxyyra website and new AI generation calls in the website, extension and Mini; it does not delete data, cancel billing, revoke all underlying Supabase access tokens, or erase an existing chat history. The two admins cannot be suspended through this dashboard.

Subscriptions and setup/subscription payment records are read-only. Refunds, deletion, price changes and Paystack cancellations are not implemented as admin dashboard controls. Handle provider billing separately. A setup checkout marked initialized is not a completed purchase.

## Default AI setup

The editor supports every field of the version 1 Oxyyra JSON setup format: reply preferences, voice/instructions/business facts, phrases, sign-off and active/inactive examples. Import/download JSON is supported.

The canonical active revision is stored in protected `platform_ai_defaults`. Each saved JSON file is an immutable private file in Supabase `admin-config/defaults/`, referenced by the row's `storage_path`. Concurrent saves use revision checks and cannot silently overwrite another admin's edits.

The shared generation-preferences loader uses this default only when a user has no customized AI preferences, voice profile or examples. Existing bought/imported/personal profiles retain precedence. The initial default preserves the existing short/context-aware/minimal-emoji baseline. Paid message-length restrictions and subscription checks still apply. This is prompt configuration, not fine-tuning.

## Storage and database security

Protected admin tables have RLS enabled and no anon/authenticated privileges. The exception is a self-only read policy for the user's own suspension flag; clients cannot modify it. Privileged RPCs are service-only. The few private Auth-directory/session helpers run in an unexposed schema with explicit service-role checks and restricted execution grants.

The dashboard uses its existing publishable Supabase client. No service-role key was added to the dashboard Vercel project. Privileged operations run only in Supabase's `admin-console` Edge Function. The existing generation functions also enforce suspension and resolve the platform default.

Admin mutations and audit entries commit in one database transaction. Audit logs record the actor, action, target and time, without private notes, PINs or complete default profile contents.

## Verification

- `scripts/test-admin-console.mjs`: hashing, input validation, default/personal precedence, paid lengths and suspended-generation denial.
- `scripts/verify-admin-database.sql`: real database permissions, Auth-session/PIN-session binding, exact idle boundary, attempt limits, private notes/suspend/reactivate, audit records, default revision conflicts and campaign scheduling. All fixtures and changes are rolled back.
- `scripts/verify-admin-edge.mjs`: real Edge-handler source against mocked service boundaries.
- `scripts/verify-admin-proxy.mjs`: real Next proxy source against mocked Auth/Edge; CSRF, cookie properties and browser token removal.
- `scripts/verify-admin-browser.mjs`: actual React components, mocked APIs, desktop/mobile interaction, idle locks and private-data removal. It never creates a real admin PIN, charges a customer or suspends a real account.

Supabase security advisors still report pre-existing public SECURITY DEFINER function grants and disabled leaked-password protection outside this admin feature. They need a separate compatibility/security review; this implementation did not broaden those grants or change unrelated Auth configuration.
# Admin store, receipts and account controls

The Store files section validates complete setup JSON and its `store` metadata before uploading unchanged content to the private `ai-setups/packages` folder. The existing protected importer publishes immutable snapshots, reports import status and retries transient failures. Updating a published file requires an increased `store.package_version`. File size is limited to 1 MB; package folders are resolved server-side. Only an unlocked approved admin can upload. No service key reaches the browser.

Client management now includes a confirmed **Require password reset** action. It writes an administrator-only gate and audit entry; the next website visit redirects to password reset, and AI calls (including extension/Mini) reject the request while the gate is active. The user chooses their own password; admins neither choose nor see it. A private Auth trigger clears the gate only when `auth.users.encrypted_password` actually changes, not when editable user metadata changes. Existing JWTs and direct Data API read access are not globally revoked by this application-level gate. Forgotten passwords continue through the existing email recovery flow. No reset email is sent merely by requiring a reset.

Campaign audience **New users · first 7 days** uses the freshly verified Auth user's creation timestamp, never user metadata. Visitors and older accounts do not receive these campaigns.

`payment_receipts` records successful verified setup and subscription ledger entries transactionally and idempotently, including monthly renewals. Existing successful payments are backfilled. Receipt ownership is enforced through RLS: the payer or an active workspace owner/admin can read subscription receipts; other users cannot. Success pages link to receipts, and Billing lists them with a print/save-PDF page. These are payment receipts, not tax invoices; receipt emails are not implemented. Pending, failed, free-template downloads do not create paid receipts.

Purchase totals aggregate all verified setup/subscription receipts by currency, for today, current Monday-based week, current month and all time in Africa/Nairobi. These are gross receipts before fees; refunded/reversed subscription transactions are excluded. No live charges or refunds are made for verification.

Additional verification: `scripts/verify-admin-expansion-database.sql` uses rollback-only fixtures for reset gates, paid-only/idempotent receipts, owner isolation, refund exclusions, and new audiences. Receipt rendering is checked with `scripts/verify-receipt-browser.mjs`; upload UI and source-handler validations extend the admin browser/Edge tests.

