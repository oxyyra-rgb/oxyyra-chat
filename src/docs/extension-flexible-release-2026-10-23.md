# Extension 0.1.12 — opt-in flexible reader

## Deploy result

- URL: https://chat.oxyyra.com/download
- Target: production
- Status: READY, promoted from a tested production build
- Deployment: `dpl_5PHUkxxqeg6rjcGorABX9iuziDaD`
- Framework: Next.js 16.3.8; Vercel build duration 11 seconds
- Commit: unavailable (workspace has no usable Git repository metadata)
- Previous production rollback point: `dpl_6D5LFyyn3HSFAUkEiYtb7UBToRkp`

## Scope and evidence

The user requested more adaptable detection for Muuzio, Cloudworkers and similar
chat layouts, without disrupting working readers. They confirmed that obtaining
those accounts is difficult and authorized the experimental approach pending a
future account holder's inspection report. The screenshot is layout evidence,
not authenticated DOM evidence. No claim of verified live support is made for
those two sites.

ChatTool and WhatsApp retain dedicated adapter priority. Unverified ordinary
sites can opt into a page-memory-only flexible reader, with a unique explicit
transcript auto-selection or a deliberate green-outline area picker. Sender
side and message order are user-confirmed. At most eight loaded text turns are
previewed. Unknown layouts cannot trigger automatic AI requests, even with a
saved Auto preference. Copy is available; insertion requires a unique empty
textarea in the selected chat panel. Existing drafts are preserved.

No new extension permissions, all-sites grants, backend changes, saved-default
edits, plan changes, live AI calls, account mutations or payments were used.
Normal browser permissions/enterprise restrictions are not bypassed. Read
`PAGE_INSPECTION.md` for limitations, safety design and current installation steps.

## Artifacts

- Local tested archive:
  `artifacts/extension-flexible-0.1.12/Oxyyra-Chat-0.1.12-Flexible.zip`
- Public versioned download:
  https://chat.oxyyra.com/downloads/oxyyra-chat-extension-0.1.12.zip
- Existing `oxyyra-chat-extension-beta.zip` now serves the same bytes.
- Old versioned downloads, including 0.1.11, are preserved.
- SHA-256:
  `caa45aeaa21e7188fbe6e0c9c167dcc98adb17a376797f530ca464135be724b3`

All 12 archive files were checked against the built output. No environment files,
source maps or unsafe archive paths are included. Public page/versioned ZIP/beta
ZIP/guide checks passed after promotion, with both ZIP hashes matching the tested
archive. The Android card remains Coming soon.

## Verification

- Extension and dashboard TypeScript checks; extension production build and ZIP.
- `test-flexible-chat-reader.mjs` (source and built): two-sided screenshot-style
  fixtures, eight turns, timestamps/image-only/hidden/profile/draft exclusion,
  ordering/side controls, ambiguous-root refusal, area picker/Esc, stale context,
  separate page-reader IDs, insert without send and text-free diagnostics.
- `test-chattool-reader.mjs --built`: chronology, roles, equal timestamps, context,
  privacy, stale insertion, session ambiguity, reader messaging and duplicate
  injection regression checks. Flexible tests also assert WhatsApp adapter
  precedence and unchanged manifest permissions.
- `test-page-inspection.mjs`: serialization, structural privacy, accessible/
  blocked frames, shadow-root diagnostics, scan limits and safe access errors.
- `test-extension-context.mjs`: actual panel with mocked services, 1-to-8 context
  refresh, manual payload, opt-in injection, no automatic AI for unknown sites,
  copy fallback, disable cleanup and 320px control layout.
- `test-generation-setup-isolation.mjs`: existing real handlers with mocked
  providers/database, including flexible-chat for 1/2/3 reply ideas. Saved setup
  isolation remains intact. The backend accepts string source IDs and at most
  eight role-labelled context turns; no backend deployment was necessary.
- Production source comparison: only download UI, guide, new/beta ZIPs and the
  extension package-version lock entry changed among website inputs.
- Upload preflight excludes environment, QA and artifact/backup directories.
- Exact staged website source matched checked local inputs before promotion.

The existing dependency audit warnings remain outside this release's scope.
Observability is a bounded post-release runtime error scan, not a persistent
monitor; external drains were not configured or changed by this task.
