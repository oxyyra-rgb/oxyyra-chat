# Browser extension presentation polish

The shared Browser extensions card on public Home and Downloads now uses a
dedicated stylesheet, a restrained green surface, clearer typography, compact
browser identity, a separate browser/download panel, short feature indicators,
and a native expandable installation guide. Instructions, contextual-reading
limits, experimental Flexible reader disclosure and full text guide remain
available. Firefox remains unavailable. The primary archive URLs, version
0.1.15, download filenames and all extension functionality are unchanged.

Removed the special green background/highlight from the public Home navigation's
Browser extensions link. It now shares the same neutral background as Downloads
and Pricing. The header's existing constant background/gradient and sticky
behavior remain unchanged, as do the normal Sign in/Get started actions.

## Verification and release

- Exactly four production inputs changed: browser-download.tsx, its new CSS
  module, landing-page.tsx and landing-page.module.css. The comparison included
  dashboard, payment workspace, shared code and configuration. No billing, Auth,
  prices, catalogue, saved examples/defaults, permissions or packages changed.
- Dashboard TypeScript passed; actual-component offline browser checks passed at
  1440, 390, 320, 768 and landscape widths. Covered collapsed/expanded guide,
  native keyboard activation, Chrome/Brave/Firefox choices, unchanged archive,
  readable padding/no overflow, plus existing pricing and selected-plan routes.
- Staged pages, exact source snapshot, both archive SHA-256 hashes and guide
  checks passed. Private environment files, artifacts and backups excluded.
- Production READY: dpl_4cUWWAP9fQG9FfWcdh4dUTSDHnog,
  https://oxyyra-chat-h5f7e9p2m-oxyyra-rgbs-projects.vercel.app, promoted to
  https://chat.oxyyra.com. Next.js 16.3.8; 9-second remote build. Local reviewed
  snapshot; Git commit metadata unavailable. Previous production:
  dpl_DYMaQ3rfg4E6qn85jFxG2KZR4AVX.
- Live anonymous browser checks passed at 1440/390/320px: neutral desktop/mobile
  menu links, three live monthly prices, USD/KES, preserved chosen plan through
  login/signup/back, expandable guide, green card and unchanged ZIP link; no
  horizontal overflow or browser page errors. All POSTs were blocked; no account,
  payment or AI request was made. The initial test inspected a closed phone menu;
  the corrected test opens it before comparing link backgrounds and passed.
- Live public versioned/beta archives and feed passed unchanged SHA-256 checks:
  28b7d8accccaac20cdcb67cc0619369d38c78e6d3f2ec52147a4057cb2c00d43.
- The bounded production error-log request timed out while fetching logs. No
  clean runtime-log claim is made. Continuous monitoring/drains were not audited.
  The same 16 pre-existing dependency advisories remain; dependencies unchanged.

Sandbox command/editing tools stalled during this task. Source edits were
applied with the same local Codex apply-patch helper through approved Windows
commands; no manual shell source-file writes or unrelated edits were made.
