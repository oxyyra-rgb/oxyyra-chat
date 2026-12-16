# Sidebar, settings and history refresh — 10 October 2026

## Delivered

- Plan & billing appears only in the lower account dropdown, not the upper workspace dropdown. Help & support is a direct link above the account dropdown with the existing unread counter.
- Recent conversations fill the remaining sidebar menu space. Titles open their conversations; View more opens Workspace history search. Desktop search receives focus; phones do not automatically open the keyboard. Logo/search/account areas stay outside the menu scroll area.
- Recent history uses authenticated owner filters, existing RLS, the user's history-enabled and retention preferences, a 30-row limit, cancellation, and debounced refresh on window focus and conversation changes. No customer text is stored in the browser.
- Workspace history rows are compact, with existing title-only presentation and contextual actions preserved.
- Profile, Extension, Workspace, Notifications, Security, Privacy & data and Danger zone use the calm compact row layout of My AI. Existing saves, confirmations, password/device controls and permissions remain unchanged. My AI itself retains its approved design.
- No SQL, RLS, credentials, billing logic, dependencies, extension or Mini changes.

## Verification

- Actual component browser tests cover dropdown placement, Support badges, recent-chat capacity at 1440/1024/390/320px, all seven settings sections, preference/profile saves and errors, destructive confirmation, chat deep links, compact history, repeated View more and mobile focus. Service boundaries are mocked; no live account changes or paid AI requests.
- Existing My AI layout/import/save tests and auth/search/account-menu regression tests passed.
- Read-only live Supabase checks validated query shape and private anonymous access without reading customer content or changing data.
- Optimized dashboard production build and TypeScript passed. Desktop and mobile screenshots inspected.
- Post-promotion public login/signup browser smoke checks passed at 1440/390/320px: no overflow or runtime exceptions, flat focused fields preserved, and no forms submitted.
- Real signed-in customer-session verification remains a gap; component and live read-only API checks verify separate boundaries.

React guidance informed shared components, cancellation and keyboard behavior. Supabase guidance preserved owner-scoped history access and existing privacy preferences without database changes.

## Deploy Result

- URL: https://chat.oxyyra.com
- Exact deployment: https://oxyyra-chat-rgowfyolo-oxyyra-rgbs-projects.vercel.app
- Deployment ID: dpl_GoSfhnMi7cktNAJcMMhaXzFX3to6
- Project / team: oxyyra-chat / oxyyra-rgbs-projects
- Target: production; staged and checked before promotion without rebuilding
- Status: READY; live-domain inspection resolved this exact deployment
- Commit: unavailable; local workspace is not a usable Git checkout
- Framework: Next.js 16.3.8 / Node.js 24.x
- Build duration: 39 seconds from inspection; 23 seconds in build-completion log
- Exact staged build served the new settings/recent-history/navigation CSS; login/signup rendered and anonymous History/Workspace remained protected (307). An initial check before the build became READY did not pass; the final READY build passed.

### Post-Deploy Observability

- Error scan: exact new deployment, last 15 minutes, maximum 100 entries; no errors returned.
- Drains: not audited for this scoped UI change.
- Monitoring: no continuous monitor configured. Real signed-in customer-session verification remains a gap.
- Existing maintenance gap: remote install reported 15 existing dependency vulnerabilities (1 low, 2 moderate, 9 high, 3 critical). Dependencies were not changed and no automatic audit fixes were applied; a separate security review remains appropriate.
