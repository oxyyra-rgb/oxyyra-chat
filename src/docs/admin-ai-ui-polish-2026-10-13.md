# Website admin AI polish — 13 October 2026

## Scope

- Website admin shell uses the client's black main background, #050505 sidebar and neutral charcoal controls, with the existing shared accent for actions. Rounded surfaces, calmer spacing and the responsive fixed header remain. The email is removed from the top header and retained only in the account/lock area. Android, billing rules, store files, permissions and databases are not changed.
- Default AI Plugin Save is a form-associated button portaled into the header beside Lock. It remains pinned during content scrolling. Mobile uses a compact Save label, retaining the full accessible button name. It is disabled while saving/checking or when a newer shared revision exists.
- Each example can be minimized without losing its fields. A hover/focus line with a central plus inserts a blank example directly below that example; touch devices expose the plus without requiring hover. New rows receive focus. Stable local keys preserve adjacent collapse states during insertion/removal and never enter downloaded or saved JSON.
- Default AI sections and revision status have no extra housing background. Reply examples has a group Minimize/Expand control that retains all fields and individual collapse states. Adding an example reopens the group; native validation reveals every enclosing disclosure when a required field is incomplete.
- Required fields in closed examples are opened synchronously during native form validation, so invalid hidden fields cannot be published. The existing parser and 200-example cap remain unchanged.
- Only textarea fields show a 3px rounded scroll thumb in Chromium; Firefox uses its thin native fallback. Content, sidebar menus, tables, dialogs and portaled admin selectors still scroll but show no scroll track. Logo/account/header retain their fixed positioning.
- Import, export, clean-form refresh, stale-draft preservation, explicit confirmation before replacing local edits, save-time revision checks, PIN lock/idle behavior and server authorization are retained. No live default was read privately, overwritten or saved during testing; all interactive tests use offline fixture data.

## Verification

- `npm run typecheck --workspace @oxyyra/dashboard` passed.
- Final Next.js 16.3.8 production build passed.
- `node scripts/test-shared-admin-default.mjs` passed with two isolated browser contexts and a shared mock server: latest saves sync, dirty drafts survive, loading a new default requires confirmation, stale/offline saves cannot publish, exported fields match the shared save.
- `node scripts/verify-admin-ai-polish.mjs` passed: actual admin shell/editor, external header form submit, insertion order/focus, stable collapse/removal, native validation of minimized fields, 200-example import/export, rejected import preserving current fields, custom selectors, client modal, small-screen menu layout, field-only scrollbars and lock removing the editor/Save portal.
- Layout checks passed at 1440/900/768/390/320px; client dialogs at 1440/390/320px. Dummy screenshots are retained under `.qa/admin-ai-polish`. Desktop and phone Default AI views were visually inspected.
- React review: ExampleCard is a module-level component with stable local keys; hooks are unconditional; listeners are cleaned up; IDs/state stay local; disabled/required controls and keyboard/focus insertion remain accessible. Native details handles minimizing without mutating saved examples. Reduced-motion preferences suppress new animations.
- Current Supabase changelog was checked. The October 12 TLS cipher notice concerns legacy clients from November 10, not this CSS/React-only update; no TLS or backend configuration was changed.

## Deploy Result

| Field | Result |
| --- | --- |
| URL | https://chat.oxyyra.com/admin |
| Target | Production — oxyyra-rgbs-projects / oxyyra-chat |
| Status | READY, exact tested build promoted |
| Deployment | `dpl_EGeMbZMLHrozaUa4suMAKq4YDz3f` |
| Exact build URL | https://oxyyra-chat-dwiuawsec-oxyyra-rgbs-projects.vercel.app |
| Source | Tested local working tree; no root Git commit metadata |
| Framework | Next.js 16.3.8 |
| Remote build duration | 23 seconds |

The initial asset check showed that Linux/Vercel chunk filenames differ from the Windows local build. The release check now uses the documented read-only deployment-file API to compare uploaded source SHA-1 identities with all three local tested admin files, rather than assuming local chunk filenames. Exact matches passed for `admin-client.tsx`, `default-editor.tsx` and `admin.module.css`. Anonymous `/admin` requests redirect to login, and read-only `default` API requests without an application login return 401 without a private payload. These checks passed on the staged build before promotion. Private, PIN-unlocked interactions were tested only with offline fixtures—not by entering a real admin PIN or saving a live default.

The palette correction and group disclosure passed the offline suite: client black/sidebar/field color assertions, no top email, transparent Default AI section housing, minimize/expand preserving data and individual state, adding from the closed housing, and invalid-field validation reopening both disclosure levels. An initial screenshot-test extension left the viewport in phone size before its desktop navigation step; resetting it resolved the test-only timeout. The final suite passed and exited successfully. Updated open/minimized example screenshots are retained in `.qa/admin-ai-polish`.

The corrected build passed exact-source and access-guard checks before promotion and again on `https://chat.oxyyra.com` after promotion: all three source hashes match, anonymous admin requests redirect to login, and anonymous default reads return 401 with no private payload. The bounded 15-minute error-only scan (limit 100) returned no error records. Deployment Protection remains enabled. Drains and continuous monitoring were not changed or inspected. Checkout/Pay and Android are outside this release. Remote installation still reports 15 existing dependency advisories (1 low, 2 moderate, 9 high, 3 critical); no unrelated dependency upgrades were made.
