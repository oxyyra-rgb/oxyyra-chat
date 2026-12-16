# Emoji reply policy

Release date: 2026-10-10.

## Behavior

- `emoji_level: none` removes emojis, including emojis copied from examples.
- `minimal` and `natural` (the enabled Use emojis switch) require exactly one emoji in every nonempty generated reply.
- Preserve the first model-provided emoji, including flags, skin tones and joined sequences. If it omits one, use the neutral speech bubble `💬`; do not replace its choice with a flirtatious emoji based on the suggestion's tone.
- Reserve character-limit space for the emoji before shortening text. Word and character limits remain enforced.
- An empty draft is not converted into an emoji-only reply.
- Mini and extension suggestions are normalized before validation, so a missing emoji alone does not trigger another paid provider request.
- Selected emoji controls override conflicting setup instructions and example patterns. No original setup files or saved user profiles are modified.

## Verification

- `node scripts/test-ai-settings.mjs`: paid-length gates, emoji On/Off, character and word caps, Unicode integrity, preference prompt and per-user filtering passed.
- `node scripts/test-generation-setup-isolation.mjs`: actual Workspace and Mini/extension handlers exercised with mocked authentication, database and xAI responses. Passed 45 cases covering all three lengths, disabled/minimal/natural emojis, absent/multiple/trailing emojis, neutral serious replies and overlong Unicode text. No corrective requests were needed for these presentation cases. Existing setup isolation and profile-history tests passed.
- Setup import, instruction-limit and setup-library regression tests passed.
- Dashboard TypeScript and Vercel production build passed.
- Live unauthenticated POSTs to both generation functions returned HTTP 401; JWT verification remains enabled.
- No database migration, customer data changes, real AI calls or payment calls were performed for this release.

## Deploy result

- URL: https://chat.oxyyra.com
- Target: production
- Framework: Next.js 16.3.8
- Build: READY, 15 seconds reported for build completion
- Commit: unavailable; this workspace is not a usable Git checkout
- Vercel deployment: `dpl_DQkuwuBsnfWAsgEtYD9SAKjFFRWx`
- Exact tested build: https://oxyyra-chat-1bymws8tq-oxyyra-rgbs-projects.vercel.app
- Supabase project: `ikeenymyngipvdraievw`
- `generate-replies`: ACTIVE version 27, JWT verification enabled
- `workspace-chat`: ACTIVE version 25, JWT verification enabled
- Staged login smoke check: HTTP 200. Settings correctly redirected an unauthenticated request with HTTP 307.
- Exact tested build promoted successfully; Vercel alias listing confirms `chat.oxyyra.com` points to it. Live login returned HTTP 200.

### Post-deploy observability

- Bounded Vercel error scan for this deployment over 15 minutes returned no entries.
- Drains and longer-term monitoring configuration were not assessed in this narrowly scoped release.

The remote install reported existing dependency audit findings (1 low, 2 moderate, 9 high, 3 critical). This change did not alter dependencies or attempt an unrelated upgrade. Full logged-in live model quality was not assessed; deterministic formatting and handler behavior were tested locally with mocked provider responses.

## Reply quality recommendation

Keep the current per-user instructions, relevant examples and conversation context approach. This is prompt-time customization, not automatic model training. Improve it through reviewed examples and a held-out set of real conversations scored for relevance, naturalness, factual accuracy, repetition and setup adherence. Only consider a model change or fine-tuning after those tests demonstrate a remaining need. Model output quality is not guaranteed by a longer setup file.
