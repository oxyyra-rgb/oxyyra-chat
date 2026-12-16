# Login and dashboard navigation — 10 October 2026

## Delivered

- Login/signup inputs retain their rounded field styling without the inner focus rectangle or glow.
- Auth submission uses React `useFormStatus`: a spinner and pending label appear in the existing green button, which disables duplicate clicks. Signup's account/age validation and all existing auth actions remain unchanged. Reduced-motion preference is respected.
- Sidebar Search and Overview Search open the same compact search panel; Ctrl/Cmd+K works on dashboard pages, not public auth pages.
- Search finds app pages, the user's active conversation titles and the user's saved reply text. Results link to filtered Reply history. A full-history link searches incoming messages as well. Search is debounced, bounded to six results per data source, wildcard-escaped and cancelled when stale or closed.
- Account arrows open account settings, billing, help and sign-out; workspace arrows open workspace settings, team and billing. Menus support keyboard navigation, Escape, outside-click dismissal and viewport-aware placement.
- Navigation is connected across Overview, Workspace, Settings, Billing, Team, Help, Reply history and Training. Mobile Escape closes the foreground menu/search without closing the underlying sidebar.
- No SQL, RLS, auth provider, billing, account, dependency, extension or Mini changes. Existing normal Supabase client credentials/RLS are used for search; no privileged credential is sent to the browser.

## Verification report

**Story:** a user types into the auth form and sees a pending button while the existing auth action runs; a signed-in user opens Search or an account arrow, selects a scoped result/action and reaches the corresponding app page.

| Boundary | Evidence |
|---|---|
| UI / keyboard / mobile | `scripts/verify-auth-navigation.mjs` passed with actual components at 1440/390/320px; only auth/data boundaries mocked. |
| Auth action → pending UI | Actual Login page and Signup flow tested with held async actions; spinner, disabled button, completion and signup age validation passed. No real signup/login submitted. |
| Search client → data | Mock requests assert owner filters, six-result limits, escaped wildcards, cancellation, errors and history fallback. |
| Live Data API | `scripts/verify-navigation-data-api.mjs` passed: actual column/join/filter shapes using impossible-owner SELECTs returned no rows; anonymous queries returned no private data. No customer content read. |
| Search → history | Actual History component loaded and applied the `q` URL value; result links carry the encoded query. |
| Regression | Existing actual My AI settings browser suite passed; TypeScript and optimized dashboard production build passed. |
| Deployed UI | `scripts/verify-auth-navigation-deployment.mjs` passed on the exact staged build: auth pages and new CSS served, anonymous History/Workspace still redirect (307). |
| Public production | `scripts/verify-auth-navigation-live.mjs` passed: login/signup at 1440/390/320px, focused inputs have no outline/shadow/filter or inner background, no overflow or browser runtime exceptions. |

**Limit:** signed-in search was not exercised against a real customer's browser session; functional component tests and live read-only Data API tests cover separate boundaries. Authentication/provider/payment logic was intentionally unchanged.

React guidance influenced the shared components, action-aware pending state, stable search context, cancellation and keyboard behavior. Supabase guidance influenced authenticated ownership filters, existing RLS, literal pattern escaping and read-only production verification.

## Deploy Result

- **URL**: https://chat.oxyyra.com
- **Exact deployment**: https://oxyyra-chat-fn4b7xbz8-oxyyra-rgbs-projects.vercel.app
- **Deployment ID**: dpl_3xTca85mquY9rnrsT64Nd8wbYPjy
- **Project / team**: oxyyra-chat / oxyyra-rgbs-projects
- **Target**: production, staged with `--skip-domain`, checked, then promoted without rebuilding
- **Status**: READY
- **Commit**: unavailable; deployment is from the local workspace, not a usable Git checkout
- **Framework**: Next.js 16.3.8 / Node.js 24.x
- **Build Duration**: 35 seconds from deployment inspection; 22 seconds in build-completion log

### Post-Deploy Observability

- **Error scan**: new-deployment errors, last 15 minutes, maximum 100 entries; no errors returned.
- **Drains**: not audited for this UI/navigation change.
- **Monitoring**: no continuous monitor configured. Signed-in customer-session verification remains a gap as noted above.
- **Existing maintenance gap**: remote install reported 15 existing dependency vulnerabilities (1 low, 2 moderate, 9 high, 3 critical). Dependencies were not changed; no automatic audit fixes were applied. A separate security review remains appropriate.
