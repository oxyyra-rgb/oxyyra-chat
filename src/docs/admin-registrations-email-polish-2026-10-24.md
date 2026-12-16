# Admin registrations and email polish — 24 October 2026

## Delivered

- Removed the outline from the shared transactional email's inner card. Receipt detail separators remain unchanged.
- All seven transactional templates use explicitly black CTA text, including an inline text span. This affects newly generated emails, not messages already delivered.
- Added Admin → New registrations, using the existing admin PIN session and account directory. #1 is the newest account in the current results. Includes search, 25-account pagination, email pills, EAT signup/confirmation dates, provider, last sign-in and confirmed/pending status.
- Confirmation counts are labelled as current-page counts; no fabricated global signup statistics or spending leaderboard.
- Registration data is explicitly whitelisted; passwords, tokens, identity blobs, metadata blobs and private admin notes are never returned.
- No new tables, migrations, grants, policies, signup rules, email providers, payments or AI defaults changed.

## Existing email confirmation

A read-only request to the live Auth settings returned email enabled, signups enabled and `mailer_autoconfirm: false`. Confirmation is already required before first email/password sign-in. Existing signup code redirects users without a session to the check-your-email message and includes the selected destination in its confirmation redirect. Google sign-in is a separate verified-identity flow.

No live signup, confirmation-email delivery or new outbound email was tested. The transactional welcome/receipt/support sender and Supabase Auth confirmation sender are separate flows; this release does not claim to have verified Auth inbox delivery or changed its SMTP settings.

## Checks

- All-template email style assertions, escaping, real-amount/currency handling and isolated delivery/route tests passed.
- Actual admin Edge handler tested with mocked services: anonymous, ordinary user, unverified admin, missing PIN, expired session, search length, data whitelist, page position and lookup-failure behavior. Existing PIN, store, usage and security tests passed.
- Actual AdminClient UI tested with dummy services: PIN unlock and tab navigation, search, pagination, verified/pending rows, error recovery and lock clearing private data; 1440/390/320px layouts. Email card/button styles inspected at 600/320px. Visual screenshots reviewed after mobile navigation transitions settled.
- Live rollback-only aggregate directory checks passed: service-only execution, at most 25 rows, newest-first order. No account names/emails printed.
- Dashboard TypeScript check passed. Existing Auth requirements were inspected, not modified.
- Supabase CLI download preserved the deployed main handler, then failed to unpack a cross-root dependency. It is an entry-file rollback reference, not a full function backup. Removing the new registrations branch from local source exactly matched that downloaded main handler before deployment.
- Website comparison against dpl_9MVbR6FHo3ZuX4uM73kzarduuzV8 found only the five reviewed website files. Privacy guard and exact staged source verification passed.
- Staged and live `/admin` require login; anonymous registrations reads through `/api/admin` return 401 without rows. Live Edge endpoint also returns the expected 401. An initial direct Node request timed out; the system HTTP client check succeeded.

## Deploy result

- URL: https://chat.oxyyra.com
- Target: production
- Status: READY / promoted
- Deployment: dpl_3k6jvdF9jeY99w95EnDLHeyQ131f
- Exact URL: https://oxyyra-chat-5hy82t2x0-oxyyra-rgbs-projects.vercel.app
- Commit: local working-tree release; no recorded Git commit
- Framework: Next.js 16.3.8
- Build duration: 22s
- Supabase: additive registrations read action deployed to existing `admin-console`, project ikeenymyngipvdraievw; JWT/verified-admin/live-session/PIN checks retained.

### Post-deploy observability

- Website error scan: zero entries in bounded last-10-minute Vercel error-log scan.
- Drains: not inspected or changed.
- Monitoring: immediate source, HTTP, database aggregate and UI checks completed; no recurring monitor added.
