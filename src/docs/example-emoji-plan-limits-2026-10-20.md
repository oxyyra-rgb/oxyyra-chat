# Example-led replies, approved emojis and plan idea limits

## Generation policy

- Relevant active-plugin examples now supply the primary response approach, intent, conversational structure and boundaries, not only general style. Adapt them into fresh sentences for the real conversation and selected language.
- Never transplant illustrative personal details or promises. If no example fits, use a conservative response or a necessary clarification. Explicit writing tasks still produce their requested deliverable. Safety and age rules take priority.
- Complete example replies of at least 24 normalized letters/numbers cannot be returned verbatim (punctuation/emoji-only changes do not count as a rewrite). This detects literal copying, not semantic adherence; semantic quality still needs evaluation.
- Emoji-enabled replies use only the owner's exact approved list in `_shared/reply-policy.ts`, with at least two distinct appropriate emojis. Adjacent pairs are allowed. Preserve approved joined/skin-tone sequences. Emoji Off remains respected.
- Unapproved emojis are hidden from streamed previews. Final replies with unapproved emojis or unchanged example text receive at most one repair; failed output is not saved as a successful customer generation.
- Policy fingerprint version 3 prevents older drafts from becoming the current voice policy. Existing conversation records are not changed.

## Reply counts

- Active Solo: 1 idea; Pro: up to 2; Team: up to 3. Existing day/trial behavior is unchanged.
- A valid numeric `subscription_plans.capabilities.reply_idea_limit` can override the tier default. Invalid values are ignored.
- Server-loaded subscription data controls generation, including legacy clients. Request payloads and setup JSON cannot raise the limit.
- `my_reply_idea_settings()` reads only the caller's settings under existing RLS. It returns the effective count and plan limit without rewriting the saved count, so a previously selected 3 can return after an upgrade.
- `save_my_reply_idea_count()` rejects above-plan choices. Directly editing the raw preference cannot bypass the generation clamp.
- Website and Android Settings show plan-limited choices. Android source changes require a new APK; server-side enforcement applies to installed clients immediately.

## Preservation and pricing

The live default was backed up before implementation at revision 144, with 132 examples. The database and referenced Storage object matched. Backup: `artifacts/admin-default-backups/oxyyra-default-revision-144-ca5b83e110a8.json`.

No saved examples, instructions or default JSON were edited by this change. Pricing and allowances are separate: the requested KES 2,500 Solo price and the intended API budget need a final consistent allowance specification. KES 0.40 is an assumption, not a provider-fixed per-message rate. No automatic customer charges or renewal migrations are introduced.

## Verification

- Offline real-handler tests: approved palette/ZWJ sequences, emoji Off, multilingual output, copied-example repair, modern/legacy tier limits, combined retry usage, reservations, stream cancellation, attachment gates and profile isolation.
- Database rollback tests: Solo/Pro/Team/day settings, above-tier saves, missing identity, RLS isolation, invoker-only functions, unchanged prices/defaults/real preferences.
- Browser test: actual plan-limited custom selector, save/reload/error handling and desktop/mobile widths.
- Shared/dashboard TypeScript checks and production build.

The user subsequently approved up to six paid provider requests. Three application requests (each bounded to at most two provider attempts) passed using a temporary account and one ordinary returns example. Estimated costs were KES 0.98501 for one Solo idea, KES 1.11995 for two Pro ideas, and KES 0.97799 for three Team ideas. Input/context costs and reasoning variance mean cost does not scale linearly with idea count. These are single-example measurements, not a per-message tariff or a reliable distribution of production costs.

The temporary account/workspace and records were removed. The shared default remained revision 144 with identical before/after SHA256. Full report: `.qa/plan-idea-cost-live-2026-10-20.json`. Two failed preflight attempts made zero AI calls: a transient credential lookup error, then a dummy insert under the wrong API context. The latter fixture was removed before resuming. Total application generations remained three.

The owner was asked to approve measured-cost allowances of Solo KES 2,500 / 1,200 generations, Pro KES 5,000 / 2,000 generations, Team KES 12,500 / 5,000 shared generations (3 seats). These have not been applied pending that decision. They are not a hard token-spend cap. Existing auto-renewal prices are not migrated implicitly.

The owner instead requested `1500 / 0.4 * 3 / 26`. This equals 432.6923 per working day, or 11,250 per month. At the newly measured Solo sample cost of KES 0.98501 per generation, 11,250 generations would cost approximately KES 11,081.36 in AI usage alone. This does not preserve a KES 1,500 AI budget. Pricing/allowance changes remain pending explicit clarification of that conflict; no price or monthly allowance was changed.

## Released

- Supabase `workspace-chat` version 30 and `generate-replies` version 32: ACTIVE, JWT verification retained.
- Migration `20261020200049_plan_reply_idea_limits` installed; rollback-only post-install checks passed.
- Website production deployment `dpl_BeJT6ntmCbdDLbjzohwyixgZ1Moy`, promoted to `https://chat.oxyyra.com`; staged source-hash and authentication checks passed.
- Android unit tests/lint/debug build passed. Updated APK at `artifacts/android/oxyyra-chat-android-debug.apk` (6,291,848 bytes); no phone installation performed.
- Focused plan-selector browser tests and complete AI Settings browser regression passed, including mobile widths, import/undo and read-only plugin protections. Historical test labels were updated to the existing AI Plugins terminology; no production plugin copy changed.
