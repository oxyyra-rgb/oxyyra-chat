# Personal account setup — 24 October 2026

Removed the organisation-name field from website email signup and first-time Google account completion. The existing workspace-based billing/data model remains unchanged: the server generates a personal workspace name from the validated display name, bounded to the existing database limit. Existing accounts/workspace names are not renamed. Native Android source/APKs were not changed by this website release.

## Reviewed change

- `apps/dashboard/app/signup/signup-flow.tsx`: one full-width name field, with the existing 100-character limit; organisation field removed. Email/password and the age step remain.
- `apps/dashboard/app/onboarding/page.tsx`: organisation field removed; Google name, date of birth and sign-out remain.
- `apps/dashboard/app/auth-actions.ts`: signup and Google completion generate the workspace name, accept forms without organisation input, and retain name/age/authentication validation and safe selected-plan redirects. No database function, auth provider, email trigger, price, plan or default AI edits.

Authentication/Supabase guidance kept server-side validation and existing verified registration gates intact. The React checklist kept the existing labels, keyboard progression and pending-submit behavior; no new hooks or client data fetching were added.

## Tests

- `test-pricing-auth-intent.mjs`: signup without organisation, automatic workspace metadata, long/empty name rejection, Google completion without organisation, required live-user check, age gate, existing email confirmation and selected-plan redirect behavior. Auth mocked; no accounts/emails created.
- `test-personal-signup.mjs`: actual form components at 1440/390/320px, no organisation input in either flow, keyboard progression, age validation and submitted selected-plan fields. Auth/framework boundaries mocked; no Google chooser, payments or mail sends.
- Dashboard TypeScript and remote production build passed.
- The older broad `verify-google-auth-browser.mjs` fixture cannot bundle the unchanged Vortex CSS/Next-specific scene directly; focused form coverage above was used instead. Its organisation assertions and the older auth-navigation fixture were updated for the new form.
- Release comparison allowed only the three reviewed production files. Private-file exclusion and exact staged source checks passed. The real staged anonymous `/signup` response has name/date-of-birth fields and no organisation field.
- Email worker verification on the staged build checks login only; the previously approved four-test-email allowance is exhausted and was not reused.

## User testing without making a payment

1. Open an incognito/private window and register with a new address you can read. Complete age verification and email confirmation if requested. A welcome email is queued once for a new verified account; repeatedly signing into an existing account does not resend it. New Google accounts must finish the registration screen first.
2. Create a Help & support request labelled `TEST — please ignore`. Check the customer's acknowledgement and `support@oxyyra.com` for the staff notification. Reply through Admin → Support inbox and check the customer's inbox for the reply notification.
3. Inspect Admin → Email delivery. Accepted means Truehost accepted the message, not that it reached the inbox. Check spam/junk and allow a short queue/SMTP delay. Email replies reach the support mailbox but do not automatically sync into the in-app conversation.
4. The labelled dummy receipt from the earlier four-message test is in the internal test mailbox. Do not make a payment just to see the template. The next genuine successful payment produces the real receipt using the recorded amount/currency; no-payment testing-plan activations do not create fake paid receipts.

## Deploy result

- URL: https://chat.oxyyra.com
- Target: Production
- Deployment: `dpl_BJtBcWHzQCSAF9nkkBhshqxsg8Ct`
- Build URL: https://oxyyra-chat-cp1v5ecoi-oxyyra-rgbs-projects.vercel.app
- Source: reviewed local workspace (no Git commit recorded)
- Framework: Next.js 16.3.8
- Vercel build output: 15 seconds
- Delivery records and minute scheduler remain enabled; no new log drain provisioned.
