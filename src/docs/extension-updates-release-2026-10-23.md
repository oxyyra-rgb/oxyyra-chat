# Extension 0.1.15 — optional update notices

## User experience

The signed-in and signed-out panels can show a small, padded, non-modal update
notice when a newer numeric extension version is published. Download update is
a fixed link to `https://chat.oxyyra.com/download` in a separate tab. Remind me
tomorrow hides that version for 24 hours locally. A later version is not hidden
by an older version's snooze. No forced update, automatic installation, runtime
reload, focus takeover, blocking dialog, draft clearing or generation pause is
performed by this feature.

Users on v0.1.14 or earlier must install this release once to receive future
notices; an old unpacked extension cannot gain new code from a website ZIP alone.
Checks occur while the panel is visible/on focus, with a six-hour local cache.
There are no closed-panel push notifications or new alarms/notification/host
permissions. Offline, slow, malformed or storage-failed checks are quiet and do
not prevent normal use.

## Data and safety

Public metadata: `/downloads/extension-release.json`, containing only a fixed
format, schema 1 and version. The check sends no auth credentials, active-tab URL
or chat text; it uses omitted credentials, no referrer, no redirect following and
a four-second abort. Responses over 2 KiB or invalid numeric versions are ignored.
Remote links/code are never used. Local storage holds release versions/check
timestamps and a per-version snooze, not conversation or account data.

Component effects clean up intervals/listeners, avoid updates after unmount and
deduplicate concurrent checks. A local dismissal guard prevents an in-flight
check from immediately restoring a dismissed notice. The notice is a polite
status, not a modal; both actions remain keyboard-accessible.

Chat readers, website bridge and background scripts remain byte-identical to
v0.1.14. Auth, AI generation, saved plugins/examples, subscriptions, Android and
backend/database behavior are unchanged.

## Future releases

Update the metadata version alongside the manifest/package/download version and
ZIP. `verify-extension-download-release.mjs` now checks the local package, built
manifest and feed versions agree; allows only reviewed release inputs in the
website comparison; verifies feed upload; and tests staged/public feed versions
alongside both exact ZIP hashes. Do not publish a feed advertising an absent ZIP.

## Verification

- Extension and dashboard TypeScript checks passed; production ZIP built.
- `test-extension-updates.mjs` passed numeric comparison, six-hour cache and
  concurrent deduplication, 24-hour snooze/reopen/expiry/new-version behavior,
  current-version/downgrade hiding, invalid/oversized/offline/HTTP/timeout/storage
  failures, fixed-link behavior and a real React notice at 320/390/480 px.
- Draft and generation controls remain available after dismissal. No AI calls.
- Real full-panel source/packaged CSS tests passed, including offline update
  checks, eight-turn generation, padding/plugin menus, fallback and recovery.
- Built flexible and ChatTool reader suites passed.
- All 12 ZIP entries match the tested build; no unsafe paths, environment files
  or source maps. The versioned/beta copies share the artifact hash below.
- Upload dry-run excluded environment/auth/QA/backup artifacts. Website comparison
  found only reviewed download/version/guide/feed metadata changes.
- No real chats, account changes, paid AI requests or payments were used.

## Artifact

`artifacts/extension-updates-0.1.15/Oxyyra-Chat-0.1.15-Updates.zip`

216,087 bytes; SHA-256:
`28b7d8accccaac20cdcb67cc0619369d38c78e6d3f2ec52147a4057cb2c00d43`.

Public link: `/downloads/oxyyra-chat-extension-0.1.15.zip`; the existing beta link
serves identical bytes. Older versioned archives remain available.

## Deploy result

- Project: `oxyyra-rgbs-projects/oxyyra-chat`.
- Staged production: `dpl_GSrZjaf3eDNBBPej9PXh6fGxie3S`.
- URL: `https://oxyyra-chat-crsof5xxo-oxyyra-rgbs-projects.vercel.app`.
- Status: READY; Next.js 16.3.8; build duration 12 seconds.
- Commit: unavailable in this workspace; exact deployment source checks are used.
- Staged source/download/feed checks: passed with exact ZIP SHA-256 matching.
- The same tested production build was promoted to `https://chat.oxyyra.com`.
- Anonymous public page, release JSON and both ZIP checks passed. The feed reports
  v0.1.15 and downloaded archives match the artifact above. Protection unchanged.
- Bounded last-10-minute error scan: zero entries. Comprehensive drains/monitoring
  configuration was not changed or audited in this release.
- Rollback: `dpl_J83ynYoeHQNMaioWH5Kscmb6iWkT`,
  `https://oxyyra-chat-ekqa5ssc7-oxyyra-rgbs-projects.vercel.app`.

Remote install still reports 16 pre-existing dependency advisories (1 low,
2 moderate, 9 high, 4 critical). Dependencies were not changed here; a separate
dependency audit remains advisable.
