# Transactional email — 24 October 2026

## Current status

**Live and enabled.** Four approved, clearly labelled internal test emails were accepted by Truehost: three to `info@oxyyra.com` and one to `support@oxyyra.com`. Inbox arrival/opening was not inspected; no real customer emails, payments or support requests were used for testing.

- SMTP: `mail.oxyyra.com:465`, implicit TLS, certificate validation enforced.
- Production secrets confirmed by name only: `OXYYRA_SMTP_INFO_PASSWORD`, `OXYYRA_SMTP_SUPPORT_PASSWORD`.
- Dedicated `OXYYRA_EMAIL_WORKER_SECRET` configured on the website and in Supabase Vault. SMTP passwords never leave Vercel.
- Installed migration: `20261024005829_transactional_email_outbox.sql`. `private.email_config.enabled` is now true. Queue was empty at activation; there was no historical backfill.
- New admin-console action deployed: `emails`, behind the existing verified-admin identity, live session and PIN guards.
- Current live website: `dpl_HcNsAE17iSdR3MeyMUTPkeTbeyUL`, https://oxyyra-chat-9l3syy9yo-oxyyra-rgbs-projects.vercel.app . Promoted to https://chat.oxyyra.com after staging and checks.
- Both SMTP accounts verified on the updated staged build and again on the live custom domain. Original `smtp_info / EAUTH` was resolved after the user updated the Production Secret.
- Database-origin HTTP verification request 35 returned 200 with `smtp: verified` and `enabled: true`, without sending additional messages. Cron `oxyyra-email-outbox` is active every minute; latest observed run succeeded.

## Credentials

The user corrected `OXYYRA_SMTP_INFO_PASSWORD` securely on Vercel and both accounts now authenticate. Use the mailbox password, not the cPanel/Truehost dashboard password. Do not request passwords in chat or copy them into source/local environment files.

Future secret rotations require a fresh deployment: updating Vercel secrets does not update an existing deployment.

## Implemented flow

Database event → private durable outbox → authenticated Next.js worker → Truehost SMTP → delivery acknowledgement. A private cron wake runs every minute, with an additional debounced wake for new events. No SMTP work blocks a payment or support request.

- One welcome for newly registered, verified email accounts. Google accounts wait for completion of the existing registration/age gate. No welcome backfill for old accounts.
- Customer receipt and internal payment-success notification from **new** `payment_receipts` rows issued by the existing verified payment flow. Actual recorded currency/amount/date are used; no price recalculation or fake paid receipts for testing-plan activation.
- New support ticket: acknowledgement to the customer and notification to `support@oxyyra.com`.
- Customer support reply: notification to `support@oxyyra.com`.
- Admin support reply/status change: email to the customer.
- Email replies go to the support mailbox, **not** automatically into in-app support threads. Templates explicitly say to use the conversation button to keep replies together. No IMAP mailbox reading/import was added.
- Payment processor, checkout/fulfillment, AI settings/defaults, prices and historic receipts unchanged. Supabase Auth verification/password-reset SMTP was not changed.

## Safety and delivery semantics

- Outbox/config are private, RLS-enabled, and unavailable to ordinary users. No SMTP secrets or service-role key in browser code.
- The one anonymous-callable worker RPC is intentionally a SECURITY DEFINER adapter into a private function. It requires the dedicated 256-bit machine credential (stored hashed in private config) before any operation; it cannot choose arbitrary recipients or create mail. No additional anonymous access to the private schema was granted. The Supabase advisor warning for this adapter was reviewed as an intentional machine-authentication boundary, not ignored as an open endpoint.
- Server endpoint validates that same credential before reading a bounded request; exact path is exempted from cookie-session proxy checks, with no prefix exemption.
- Escaped HTML/plain-text templates, fixed sender identities, fixed internal test recipients, no file/URL attachment loading, no SMTP debug logging or raw exception messages.
- Atomic leases and bounded retries with backoff for definite temporary failures. Interrupted DATA/expired leases become `uncertain` and are not automatically resent. SMTP cannot provide exactly-once delivery; deterministic Message-ID is additional correlation, not a guarantee.
- `sent` means accepted by the SMTP server, not delivered/opened. No bounce or open tracking is claimed.
- Delivery records include metadata/outcome, not passwords. Support excerpts are removed from the outbox payload after accepted delivery. Failed/pending excerpts remain private for delivery/review.
- The ignored file `supabase/private/email-worker-token` is used only by the local deployment-check script. Temporary SQL used to configure Vault was removed immediately. It is excluded from Vercel uploads.

## Verification completed

- Rollback-only SQL fixture tests before and after installation: welcome idempotence, email/Google gates, no legacy welcome, exact historical receipt amount, support events, access restrictions, invalid credential/PIN, disabled worker, leases, retries and ambiguous-delivery hold. No fixture records or network jobs committed.
- Isolated tests: HTML escaping, amount/currency validation, fixed test recipients, header-injection rejection, request size/authentication checks, no-send SMTP verification and SMTP outcome classification.
- Desktop/mobile browser fixtures: branded email at 320/600px and admin delivery page at 390/1200px; pagination, overflow and client-bundle isolation checked.
- Dashboard TypeScript and remote production build passed.
- Existing admin Edge/proxy and pricing/auth-intent regression tests passed using mocked services only.
- Exact staged website source check passed for first stage; second stage changes only safe diagnostic codes/steps. Re-run exact-source verification before promotion.
- Database security advisors run. Existing warnings remain; intentional worker adapter described above. Not a full pre-existing security audit. Existing dependency audit findings remain unchanged by the SMTP client addition in the remote install.

## Release verification and operations

1. Project confirmed: `oxyyra-rgbs-projects/oxyyra-chat`; exact source and private-file exclusion checks passed. Only reviewed email inputs differed from the previous public-pages deployment.
2. Staged with `--skip-domain`, received corrected Production Secrets, passed TypeScript/build and exact-source checks. Tested build was promoted without rebuilding.
3. Staged and live unauthorized worker calls returned 401; authorized verification returned 200 for queue health and both SMTP accounts.
4. **The full four-email allowance has now been used. Do not repeat `--test` without new user approval.** These direct internal template/transport tests do not create real purchases or support tickets, and are not production outbox entries.
5. Public home, pricing, how-it-works and selected-plan login redirect checks passed. Public extension page, release metadata and both v0.1.16 ZIP hashes remained unchanged and passed after release.
6. Delivery enabled with zero queued records, database-to-worker network verified, and minute scheduler observed succeeding. No old-event backfill added.
7. New delivery records appear in Admin → Email delivery. SMTP acceptance is not a guaranteed inbox delivery/open. Replies to support email are mailbox-only; in-app support reply sync is not implemented.

### Deploy result

- URL: https://chat.oxyyra.com
- Target/status: Production / READY
- Deployment: `dpl_HcNsAE17iSdR3MeyMUTPkeTbeyUL`
- Source: reviewed local workspace; no Git commit recorded
- Framework: Next.js 16.3.8
- Inspected build duration: 21 seconds
- Monitoring: private durable delivery records plus cron execution status; no bounce/open tracking or new log drain provisioned

`email-rollout.mjs --configure` is a one-time step already completed. Do not rerun it blindly: it would attempt a duplicate environment variable/Vault entry. No live customers, payment attempts, AI requests, recordings or mailbox reads were used in these checks.
