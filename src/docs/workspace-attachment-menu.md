# Workspace History entry and Photos/Files menu

Normal Workspace entry resets History closed, including clicking the AI workspace navigation link while already on the route. Unavailable chat links display an error without opening History automatically. Explicit History and sidebar View more (history=search) still open it intentionally.

The plus button opens a flat dark attachment menu above the composer controls. Photos opens an image-only picker (JPEG/PNG/WebP); Files opens a TXT/Markdown/CSV picker. A shared limit of two attachments still applies. The menu closes on selection, outside click, focus leaving it, Escape, or changing chats. Keyboard arrow/Home/End navigation and Escape focus restoration are supported. No input keyboard is focused by opening the menu.

Production TypeScript/build passed. Actual components tested with mocked auth/provider/data at desktop and phone widths: closed History on entry/re-entry, explicit history query, reopening Workspace while History is open, menu placement at 1440/390/320px, native chooser routing, keyboard/outside dismissal, plus the previous attachment and password regressions. No new AI calls, account mutations or SQL/backend changes were needed. React review preserves labelled controls, cleans up listeners and does not add a dependency.

## Deploy Result

- URL: https://chat.oxyyra.com
- Immutable release: https://oxyyra-chat-3rkfw7teg-oxyyra-rgbs-projects.vercel.app
- Deployment: dpl_GfR6ZGRF7z5iBdQ182YvVuUAwY4J
- Target: production
- Status: READY; exact staged build promoted without rebuilding.
- Commit: unavailable (local source deployment; no Git operations).
- Framework: Next.js 16.3.8, Node 24.x.
- Build duration: 31 seconds.
- Staged smoke checks passed: new attachment-menu CSS served, login/signup render, anonymous Workspace and History remain protected (307). Deployment protection unchanged.
- After promotion, Vercel inspect for chat.oxyyra.com resolved to the exact READY deployment above.

### Post-Deploy Observability

- Error scan: bounded 15-minute production error scan, limit 100, returned no error records. This early scan does not guarantee absence of later customer-session errors.
- Drains: not inspected; no monitoring configuration changed.
- Monitoring: existing dependency audit warning persists; no dependencies changed in this UI update. Staged smoke checks plus local component tests do not constitute a signed-in production browser end-to-end run.
