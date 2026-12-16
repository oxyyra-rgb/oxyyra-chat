# Support launcher fix — 24 October 2026

## Scope

The floating green Support chat button on Help previously opened request history without a way to create a request. It now opens the shared request form for accounts with no requests, and provides New request / Your requests controls for all accounts.

- Reused the existing authenticated support-ticket insert and conversation view; no database, permission, email configuration, customer data or billing changes.
- Retained draft text across popup close/reopen, history switching and failed submissions.
- Added a submit lock and finally cleanup so rejected network requests do not leave the button pending forever.
- Kept custom selectors inside a native modal's top layer; Escape closes an open selector before the dialog.
- Kept the original Help-page form available, using the same form component and draft.
- Improved popup padding, mobile field text sizes, readable labels and privacy guidance.

## Support lifecycle (existing)

1. Ticket creation saves the customer's request and opens their account-scoped conversation.
2. The ticket appears in Admin → Support inbox.
3. Existing transactional email hooks enqueue a customer acknowledgement and a team notification to support@oxyyra.com.
4. An admin reply in Support inbox appears in the customer conversation and queues an email notification. Customer follow-ups notify the team.
5. Replies sent directly from an email mailbox are not automatically imported into the in-app conversation. Reply in Admin → Support inbox to keep both channels aligned.
6. Admin → Email delivery shows delivery status. SMTP acceptance is not proof of inbox placement or opening.

## Verification

- Dashboard TypeScript check passed.
- `scripts/test-support-launcher.mjs` passed against actual components with mocked data: empty/existing history, new-request entry, custom modal selectors/Escape, 1440/390/320px layouts, native validation, draft retention, rejected-network recovery, ownership fields, and a single conversation popup after success.
- Existing isolated email-system tests passed; no emails sent.
- Deployment privacy guard passed: credentials and QA artifacts excluded.
- Production comparison against dpl_BJtBcWHzQCSAF9nkkBhshqxsg8Ct identified only four reviewed support UI files.
- Production-mode staged deployment dpl_5LjoiunDipagvBC9Ftm4Ce1JAogA completed READY, Next.js 16.3.8, build output 14s. Source is local working-tree input, not a recorded Git commit.
- Staged URL: https://oxyyra-chat-lhpqv96fo-oxyyra-rgbs-projects.vercel.app
- Exact deployed website inputs verified against tested local source. Protected staged Help route returned the expected application login redirect.
- Promoted the same tested build to https://chat.oxyyra.com. Public Help route returned `/login?next=%2Fhelp` for an anonymous request.

## Deploy result

- URL: https://chat.oxyyra.com
- Target: production
- Status: READY / promoted
- Commit: local working-tree release; no recorded Git commit
- Framework: Next.js 16.3.8
- Build duration: 14s

Post-deploy observability: bounded 10-minute Vercel error-log scan; no persistent monitoring or drain configuration was added by this change.

No real requests, customers, chat text, accounts, permissions, recordings, payments or test emails were used in the UI checks.
