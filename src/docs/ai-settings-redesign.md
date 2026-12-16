# My AI settings redesign — 10 October 2026

## Design and scope

- Reference-led compact settings sheet: left-aligned labels, right-aligned controls, restrained typography, flat dark surfaces and Oxyyra green accents.
- Custom message-length selector on desktop and mobile; removed the large length cards.
- Expandable setup upload, language/context, writing instructions, examples and preview editors. Setup name lives inside Writing instructions.
- Compact account-level 1/2/3 reply-ideas selector with its separate Save action.
- Single content layer, no new outlines, strokes, shadows or glows. Mobile editors stack without horizontal overflow; the page header stays fixed while its content scrolls.
- Existing setup switching, read-only defaults/purchased profiles, JSON validation, draft protection, import/undo, paid reply lengths, examples and save/preview calls remain unchanged.
- No SQL, Supabase schema/data changes, new dependencies or Mini/extension rebuilds for this release.

## Verification

- Dashboard TypeScript check and optimized Next.js production build passed.
- `scripts/verify-ai-settings-layout.mjs` bundles the actual AI settings components and mocks only service boundaries. Passed at 1440, 1024, 390 and 320px: collapsed/expanded layout, dropdown bounds, keyboard disclosures and selection, flat focus, account-level count, failed/successful profile saves, examples, preview, read-only setup, import/undo, paid locks and load failure safety. No live user changes or billable AI calls.
- Existing `scripts/verify-reply-ideas-browser.mjs` save/reload/error regression passed.
- Staged exact production deployment: login HTTP 200, unauthenticated Settings HTTP 307, new design stylesheet present.
- Live domain alias verified against the promoted deployment. Live login HTTP 200 and new settings stylesheet verified.
- Existing download hashes unchanged: extension 0.1.7 `35B76A3638288B647792D8AD90521BE18A0C730D1178C87E8F31152287C76551`; Mini 0.8.2 `AB10A9CDC8FED963B9E4D60BE203981E4BD397905A4777451E99E5135E5FE800`.

## Deploy Result

- **URL**: https://chat.oxyyra.com/settings
- **Exact deployment**: https://oxyyra-chat-nydzc5nwg-oxyyra-rgbs-projects.vercel.app
- **Deployment ID**: dpl_Ddc4jdPGAhQLPzJsCvD1UPW99qaT
- **Project/team**: oxyyra-chat / oxyyra-rgbs-projects
- **Target**: production, staged with `--skip-domain`, tested, then promoted without rebuilding
- **Status**: READY
- **Commit**: unavailable; local workspace is not a usable Git checkout
- **Framework**: Next.js 16.3.8 / Node.js 24.x
- **Build duration**: 38 seconds reported by deployment inspection; 22 seconds in build-completion log

### Post-Deploy Observability

- **Error scan**: bounded new-deployment error log query, last 15 minutes, maximum 100 entries; no errors returned.
- **Drains**: not audited during this visual redesign.
- **Monitoring**: no new continuous monitoring configured; client UI was verified against mocked service boundaries, not a real customer's signed-in session.
- **Existing maintenance gap**: build reported 15 existing dependency vulnerabilities (1 low, 2 moderate, 9 high, 3 critical). No dependencies changed or automatic audit fixes applied in this UI-only release; a separate security review remains warranted.
