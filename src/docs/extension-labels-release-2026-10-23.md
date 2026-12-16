# Extension 0.1.13 — failure-only manual chat labels

## Scope

The user requested manual labelling only when automatic reading fails, preserving
working sites. This release gates the existing experimental history-region,
customer/your-side and message-order workflow. It does not add a learned site
template, persistent chat storage, new host permissions or a new provider call.

Healthy ChatTool/WhatsApp conversations hide manual setup. The content protocol
also rejects enable/configure/pick with `automatic_reader_active`. A configured
origin may use labels if its native reader returns no conversation. Native
recovery cancels any picker, discards the manual selection and resumes the native
conversation; stale manual insertions fail. All fallback generation stays manual.

The existing ChatTool/WhatsApp parsers, saved Auto/Manual preference, server
contract, default examples, subscriptions, Android and database are unchanged.
Muuzio and Cloudworkers remain unverified: no live accounts or DOM reports were
available, and a screenshot is not enough to establish site compatibility.

## Verification

- Extension and dashboard TypeScript checks passed.
- Production extension ZIP build passed (12 files, 214,627 bytes).
- Source and built flexible-reader fixtures passed: explicit opt-in, eight turns,
  sender/order controls, ambiguous-root refusal, picker/Esc, privacy exclusions,
  insert-without-send, stale context guards and text-free diagnostics.
- Added WhatsApp native failure/recovery tests, recovery with picker open,
  discarded manual state and stale insertion rejection.
- Added ChatTool failed-native fallback and recovered-native priority tests.
- Existing production ChatTool fixtures passed, including chronology, both roles,
  session switches, late history, duplicate injection and cleared conversations.
- Inspection privacy/orchestration fixtures passed.
- Actual panel fixtures passed with mocked services: healthy controls hidden,
  failure controls offered, recovery controls removed, manual fallback only,
  eight-turn payload, copy and 320px overflow checks. The external-font stripping
  in the offline fixture was corrected so local inspection styling is preserved.
- No live chat access, paid AI requests, payments or account mutations were used.
- All ZIP entries match the tested build; no environment files, source maps or
  unsafe archive paths. Versioned download and beta link have identical SHA-256.
- Production comparison found only download-page, guide, ZIP and lockfile version
  metadata changes; upload dry-run excluded environment/auth/QA/backup artifacts.

## Artifact

`artifacts/extension-labels-0.1.13/Oxyyra-Chat-0.1.13-Labels.zip`

SHA-256: `6f84f38815a254148452c791d170bd7f82f293d868e5fada39272a4d56edb4e4`.

Public target: `/downloads/oxyyra-chat-extension-0.1.13.zip`, with the existing
`/downloads/oxyyra-chat-extension-beta.zip` serving identical bytes. Older
versioned ZIPs remain available.

## Deployment

Staged production build: `dpl_2WJFSyHkoxmw155J12afgTHEU6mt`,
`https://oxyyra-chat-nuwtm8wx7-oxyyra-rgbs-projects.vercel.app`.
Vercel production build completed in 13 seconds. Authenticated staged download
checks passed for the page, guide and both ZIP links, with exact source/artifact
verification. The same tested build was promoted to `https://chat.oxyyra.com`.
Anonymous public page and versioned/beta ZIP checks passed; downloaded SHA-256
matches the artifact above. A bounded last-10-minute error scan returned zero
error entries. Deployment protection remained enabled.

Prior production rollback point: `dpl_5PHUkxxqeg6rjcGorABX9iuziDaD`,
`https://oxyyra-chat-p3gyifns7-oxyyra-rgbs-projects.vercel.app`.

The remote install still reports 16 pre-existing dependency advisories (1 low,
2 moderate, 9 high, 4 critical). No dependency versions were changed in this
extension-scoped release; a separate dependency audit remains advisable.
