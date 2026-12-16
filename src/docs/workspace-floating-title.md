# Floating Workspace chat title

The phone header no longer shows the AI workspace page label (<=760px). Desktop retains its page label. Conversation titles are no longer inside the header: an active conversation has a compact, centered title pill immediately below it on desktop and phone. The title sits outside the scrolling message area, has no outline/glow, and truncates long names with the full title available as a tooltip. Empty/new conversations do not show the previous title.

Actual component browser checks passed at 1440/1024/768/700/390/320px, with short phone heights: label breakpoint, title/header/message alignment, title bounds, long-name ellipsis, fixed title/header during message scrolling, and title removal for New chat. Existing History and Photos/Files attachment checks passed. Auth/provider/data boundaries were mocked; no live AI calls or accounts were needed. Production Next.js/TypeScript build passed. No backend, billing or database changes.

## Deploy Result

- URL: https://chat.oxyyra.com
- Immutable URL: https://oxyyra-chat-4hmic4f17-oxyyra-rgbs-projects.vercel.app
- Deployment: dpl_2ivPwuMimk9m3cZXSzfaw1ZG6gZ4
- Target: production
- Status: READY; exact staged production build passed smoke checks and was promoted without a rebuild. chat.oxyyra.com resolves to this deployment.
- Commit: unavailable; local-source release, no Git operations.
- Framework: Next.js 16.3.8, Node 24.x.
- Build duration: 31 seconds.

### Post-Deploy Observability

- Error scan: bounded 15-minute scan, limit 100, returned no error records. This early scan is not a guarantee about later customer traffic.
- Drains: not inspected; monitoring configuration unchanged.
- Monitoring: existing dependency advisories unchanged; no dependencies edited. Browser component tests mocked service boundaries, rather than a signed-in production browser flow.

Staged smoke check confirmed the floating-title/mobile-label styles are served, login/signup render and anonymous Workspace/History stay protected (307). Deployment protection was not changed.
