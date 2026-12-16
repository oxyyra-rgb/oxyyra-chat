# Varied emojis and message-language matching — 20 October 2026

## Released

Supabase project `ikeenymyngipvdraievw`:

- `workspace-chat` version **29**, ACTIVE, JWT verification retained.
- `generate-replies` version **31**, ACTIVE, JWT verification retained.
- Existing website, Android, Windows Mini and extension generation endpoints
  receive the update. No new APK or website deployment is required.

## Emoji behavior

The old prompt required exactly one emoji, the formatter removed other emojis,
and it injected a fixed fallback. Those behaviors are removed.

When emojis are enabled, each finalized reply requires at least two different
model-selected emojis. Minimal normally uses two; Natural normally uses two to
four. There is no emoji whitelist or hardcoded fallback pair. Choices and
placement follow context; prompts encourage variation between ideas and turns.
Repeated skin-tone/presentation variants of one emoji do not count as diversity.

Within-budget output retains its emoji positions. If shortening is needed,
only emojis already chosen by the model can be retained in a suffix. Grapheme
boundaries prevent splitting ZWJ families, modifiers and other joined symbols.
Emoji Off remains honored. Pure emoji output is not accepted as a useful answer.

A missing/diversity-invalid reply can receive one correction, not an unlimited
retry. Workspace JSON and streaming paths combine both attempts' token usage
and finalize only after successful validation and authoritative accounting.
One successful generation remains one customer action. Failed/incomplete and
cancelled generations release their reservation, as before. A bounded correction
can add provider latency/cost when the first draft does not satisfy the rule.

## Language behavior

Language matching is re-evaluated from the latest message being answered, not
from the interface, English setup examples, conversation names or older replies.
Identifiable short greetings still determine language. Truly ambiguous messages
use relevant recent context, then the saved fallback language. Mixed-language
messages can retain natural code-switching. Explicit Workspace translation or
output-language requests take precedence. JSON keys/tone enums keep their API
format while reply text and human-readable labels follow the selected language.

Language selection is model-driven; this is not a separate translation service
or a guarantee covering every language/model failure. Native-script duplicate
checking now retains Unicode letters/numbers, avoiding false duplicate rejection
for distinct Arabic and Chinese suggestions. Profile policy version 2 prevents
old assistant wording from becoming the current style/language instruction.

### Shared default preserved

The live default had language matching **off** and English selected (revision
136). A full local backup was saved before a revision-guarded update switched
only `preferences.match_customer_language` to true, creating revision **137**.
Instructions, examples, voice and every other setup field were verified unchanged.

Backup:
`artifacts/admin-default-backups/oxyyra-default-before-auto-language-2026-10-20-revision-136.json`

Change evidence: `.qa/default-language-change-2026-10-20.json`.
Custom/purchased plugins that explicitly disable language matching retain their
fixed-language choice; enable “Match the customer’s language” in those settings
to use automatic matching. No bulk rewrite of customers' plugins was performed.

## Verification

Passed offline:

- `test-ai-settings.mjs`: arbitrary emoji preservation, no fixed fallback,
  grapheme-safe limits, Off/Minimal/Natural, language toggles and paid limits.
- `test-generation-setup-isolation.mjs`: 45 emoji/length cases, selected setup
  isolation, history keys, modern 1/2/3 ideas, legacy counts and bounded repairs.
- `test-generation-emoji-language.mjs`: actual JSON/SSE handler paths, Portuguese,
  Swahili/Arabic/Chinese fixtures, native-script uniqueness, combined retry token
  accounting, one action per success, emoji Off and quota rejection.
- `test-generation-streaming.mjs`: completion waits for accounting; cancellation,
  incomplete output and accounting failures release reservations; private events
  are not exposed; bounded SSE and scoped background cleanup remain intact.
- `test-workspace-attachments.mjs`: unchanged attachment permissions, limits,
  legacy JSON compatibility and successful/failed usage behavior.
- Shared and dashboard TypeScript checks.

Live test approved for at most six provider calls: three application requests,
each allowing at most one correction, using one temporary neutral fixture.
Its quoted legacy setup deliberately requested English and ONE emoji; selected
language/emoji controls successfully took precedence. No real conversations or
customer plans were used. The test did not edit the shared default.

Examples from the dummy test:

- Portuguese Workspace: “Oi! Sim, pode devolver em 14 dias com o recibo. ✅ Como
  prefere fazer a devolução? 📦”
- Swahili reply idea: “Ndiyo, unaweza kurudisha koti ndani ya siku 14 ukiwa na
  risiti. ✅😊”
- English ideas used different combinations: 👍📦, 😊🧥 and ✨🛍️.

All three cases passed; exactly three successful action records were verified.
Temporary account, workspace and records were removed. Recorded estimated API
cost was USD **0.019667** (not a provider invoice). These are behavior checks,
not a latency benchmark or proof for every language. Full dummy report:
`.qa/emoji-language-live-2026-10-20.json`.

Both deployed functions still return HTTP 401 for unauthenticated requests.
No schema, model, billing rates, safety rules or credit limits changed.

The CLI source-snapshot download hit an invalid relative-path response and was
not retried in a loop; partial files are isolated under
`.qa/emoji-language-live-before-2026-10-20`. This is not a complete rollback
archive. The full saved-default backup above is complete and verified.
