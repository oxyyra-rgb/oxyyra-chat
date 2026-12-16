# Support chats and workspace history

## Behaviour

- Help & support has a fixed chat launcher. Requests open in an inbox popup; selecting a request opens its private conversation.
- Customers and admins can reply, close and reopen requests without losing the conversation record.
- Open chats poll every five seconds. Unread counters poll every ten seconds while the page is visible, and refresh on focus.
- New incoming messages show a sidebar badge and a dismissible alert. The first load displays existing unread counts without replaying old alerts.
- Read tracking is per person, stored in Supabase, and advances only to a message actually loaded by the client. It never moves backwards.
- Polling does not extend an admin PIN session. The three-minute idle lock remains enforced on both the browser and server.
- AI Workspace history opens on the right. Desktop keeps it alongside the conversation; smaller screens use an overlay and close it after selecting a conversation.
- Search, rename, archive, restore and delete controls are preserved. History preference/retention and subscription gates are unchanged.
- Help inbox rows are directly clickable buttons, including keyboard activation; there is no separate Open chat button.
- Workspace history lists titles only. Hover or keyboard focus reveals a three-dot menu; touch devices show the trigger directly. The menu supports keyboard navigation, outside dismissal and Escape without closing history.
- Search keeps one flat field without a nested focus outline. Menu positioning stays within the viewport and closes when the history list scrolls.
- New chat titles are derived locally from the first message, shortened to eight words / 65 characters. This is not a separate AI generation and costs no additional credits. Existing/manual names remain unchanged.

## Database and endpoints

Migration: supabase/migrations/20261008191926_support_unread_notifications.sql.

The migration adds message sequence numbers and private.support_reads. It does not delete or change message content. Authenticated customers use ownership- and live-session-checked RPC wrappers. Admin notification/read endpoints require the existing verified email allowlist, live Auth session and PIN session.

The admin-console Edge Function is deployed to ikeenymyngipvdraievw. Its existing explicit JWT/PIN verification is retained; no credentials are sent to clients.

## Verification

- scripts/manage-support-notifications.mjs --test: migration and privacy tests in a rollback transaction.
- scripts/manage-support-notifications.mjs --verify --native-dns: installed-schema rollback tests passed.
- scripts/verify-conversation-panels-browser.mjs: actual popup/history components with mocked private boundaries; incoming refresh, badges, drafts, Escape, titles and 1440/390/320 widths passed.
- scripts/verify-admin-browser.mjs: actual admin UI, PIN gating, unread refresh, 180-second idle lock and private-data removal passed.
- scripts/verify-dashboard-support-browser.mjs: overview, mobile menu, custom team selector and support reply/close/reopen regression checks passed.
- scripts/verify-billing-workspace-browser.mjs: billing alignment/currency, mobile fixed header and simulated keyboard regression checks passed.
- scripts/verify-campaign-dialog-priority.mjs: a campaign behind a native support chat no longer consumes its Escape/Tab controls; campaign dismissal still works.
- scripts/verify-support-panels-live.mjs: production sign-in, private unread counts, floating inbox, automatic incoming replies, preserved drafts, persisted read cursors, reply/close/reopen records, alert-to-chat navigation and responsive popup/history layouts passed at 1440/390/320 widths. No AI calls or payments. Temporary account, workspace, fixtures and sessions were removed after testing.

## Deploy result — 8 October 2026

- URL: https://chat.oxyyra.com
- Target: production
- Status: READY
- Deployment: dpl_DCuwBgXLUQ147FP5eHrGpijqqwK8
- Source: local workspace checkout; no Git repository was available.
- Framework: Next.js 16.3.8.
- Build output completed in 13 seconds.
- The exact staged build returned HTTP 200 before promotion; the custom domain resolves to that deployment.

### Post-deploy observability

- Error scan: zero runtime error records returned for dpl_DCuwBgXLUQ147FP5eHrGpijqqwK8 in the bounded 15-minute post-deploy check.
- Drains: not inspected or changed by this update.
- Monitoring: bounded release checks only; no recurring monitoring was installed.

### Existing warnings

The security advisor still reports the existing 19 warnings for older public SECURITY DEFINER helpers and disabled leaked-password protection. No new warning names involve this migration. The production dependency audit still reports 15 vulnerabilities, including three critical ones. These require a separately scoped hardening review; this UI release is not a full launch/security audit.

## UI refinement release — 9 October 2026

- URL: https://chat.oxyyra.com
- Project / target: oxyyra-rgbs-projects/oxyyra-chat / production.
- Status: READY; exact staged deployment promoted and confirmed through the public-domain deployment inspection.
- Deployment: dpl_GA8wDWUcZetsJhyaVvxusAyKa1gc.
- Source: local workspace; no Git repository or commit identifier available.
- Framework: Next.js 16.3.8. Build output completed in 15 seconds; Vercel inspect reported a 28-second build duration.
- Changes: clickable customer support rows without the extra button; title-only workspace history; hover/focus/touch three-dot actions; flat search focus.
- No SQL, account, payment or access-control changes.
- Verification: dashboard production build and TypeScript passed. Actual-component browser tests passed at 1440/390/320 widths, covering support-row keyboard activation, inbox width, flat search focus, title-only rows, menu viewport fit, keyboard navigation, menu-only Escape, outside dismissal, rename/archive/restore and confirmed deletion. Existing billing/workspace regression tests also passed. Private services were mocked; no AI generations or payments.
- Live verification: authenticated staged login returned HTTP 200 before promotion. Public login returned HTTP 200 and served the current support/history/focus styles. The existing live-fixture script's row selector was updated but that fixture script was not rerun for this UI-only release.
- Observability: bounded 15-minute / 100-record runtime-error scan returned zero records. Customer log contents were not printed. Drains were not inspected or changed; no recurring monitor was installed.
- Existing dependency warnings remain; this release is not a security audit.
