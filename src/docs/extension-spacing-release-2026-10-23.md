# Extension 0.1.14 — panel spacing polish

## Changes

The user reported that credits, plugin selection and other extension areas touch
the panel edges. A shared responsive gutter now keeps 16–20 px around sections.
Credits have full-width alignment inside those gutters and 14 px inner padding.
The plugin selector is a padded, single-column section with a full-width field,
roomier reset/retry actions, and wrapping dropdown options. Monitoring, inspection,
conversation, suggestions, quick actions and footer use consistent side spacing.
Reply cards have more inner room. Narrow fallback labels stack above their fields.
Long email addresses truncate in the connection strip; chat identifiers wrap.
The subscription prompt has bottom padding and bounded, scrollable height.

Existing colors and all generation/detection behavior are preserved. No shared
website selector component, auth behavior, backend, database, saved plugin,
example, subscription or permission was changed. The content reader, dashboard
bridge and background scripts are byte-identical to v0.1.13.

## Verification

- Extension/dashboard TypeScript checks passed; production extension ZIP built.
- Offline actual-panel fixtures now use the real plugin selector and dropdown,
  rather than hiding that component behind a stub. Services remain mocked.
- Source and packaged CSS passed gutter/inner-padding/overflow checks at 320,
  390 and 480 px, including long installed plugin names, dropdown anchoring,
  credits and subscription dialog. Screenshots reviewed in `.qa/`.
- The offline font-import removal supports both source and minified statements;
  local CSS is retained. No real account or Google font request is needed.
- Existing eight-turn context, generation payload, copy, native-failure fallback,
  native recovery and manual-only fallback tests passed.
- Production flexible-reader and ChatTool regression suites passed.
- All 12 ZIP files match the tested build; no unsafe paths, environment files
  or source maps. Both public ZIP copies match the artifact below.
- Website source comparison found only version/download/guide/lockfile metadata
  changes. Upload dry-run excluded environment/auth/QA/backup files.
- No real chats, paid AI requests, payments or account mutations were used.

## Artifact

`artifacts/extension-spacing-0.1.14/Oxyyra-Chat-0.1.14-Spacing.zip`

Size: 214,870 bytes.

SHA-256: `0470aca465192e7d747d78e012d5308d2a0cc1ab9784dbc2129bea0c86d13b0d`.

Versioned public link: `/downloads/oxyyra-chat-extension-0.1.14.zip`.
The existing beta ZIP link serves identical bytes; older versioned ZIPs remain.

## Deployment

Project: `oxyyra-rgbs-projects/oxyyra-chat`.
Staged build: `dpl_J83ynYoeHQNMaioWH5Kscmb6iWkT`,
`https://oxyyra-chat-ekqa5ssc7-oxyyra-rgbs-projects.vercel.app`.
The production website build completed in 13 seconds (Next.js 16.3.8), status
READY. Staged page/guide/versioned/beta download checks passed with the artifact
hash above; exact website source and configuration also matched. This same tested
production build was promoted to `https://chat.oxyyra.com`.

The first immediate public versioned-ZIP request returned 404. A bounded repeat
passed for the canonical anonymous page and both ZIP URLs, including exact
SHA-256 matching. No cache or protection settings were changed. The bounded
last-10-minute deployment error scan returned zero entries; this is not a claim
that comprehensive monitoring/drains have been configured.

Rollback point: `dpl_2WJFSyHkoxmw155J12afgTHEU6mt`,
`https://oxyyra-chat-nuwtm8wx7-oxyyra-rgbs-projects.vercel.app`.

Remote install still reports 16 pre-existing dependency advisories (1 low,
2 moderate, 9 high, 4 critical). Dependencies were not upgraded in this CSS-focused
release; a separate dependency audit remains advisable.
