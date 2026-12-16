# Instructions & boundaries: 10,000 characters

Released 2026-10-09 to `https://chat.oxyyra.com`.

The attached text contains 4,980 JavaScript string units after JSON decoding.
Previously it exceeded the 4,000-character import limit. Its wording was not edited.

## Change

- Shared `MAX_REPLY_INSTRUCTIONS = 10_000` drives setup validation, user/admin
  textarea limits and counters, and generation-preview validation.
- Supabase migration `20261009204712_expand_ai_reply_instructions` widens only
  the profile CHECK constraint and the existing invoker settings function limit.
- Existing settings, legacy imports and named setups all use that settings function.
- Stored profiles, examples, grants, ownership, RLS and paid-length rules remain intact.
- Deployed existing functions: ai-setups, generate-replies, workspace-chat,
  setup-catalog-import, admin-console. Their authentication configuration is unchanged.

## Verification

- Parser preserves the original attachment and the 10,000-character boundary exactly;
  10,001 fails without shortening. Other setup parser regressions pass.
- TypeScript check and Vercel production build pass.
- Live transaction-rollback tests verify settings/import/named save boundaries,
  direct-write rejection, paid-length and anonymous-access gates.
- All pre-existing voice/saved-setup checksums remain unchanged during the migration.
- Live isolated-account API and generation-preference checks preserve exact text.
- Live browser uploads the file, applies it, saves and reloads the exact instructions;
  the textarea reports maxLength 10000. Existing campaign is dismissed through its normal control.
- Security advisors report no errors before/after; bounded Vercel error scan returned no entries.
- No provider generation or payment request was made.

## Release

- Project: oxyyra-rgbs-projects/oxyyra-chat.
- Deployment: dpl_13sCvcEFbdz7ZkgBt1C4SANGqd2R (Ready, production).
- URL: https://oxyyra-chat-ipya8c5vh-oxyyra-rgbs-projects.vercel.app.
- Staged with skip-domain, checked, then promoted; alias listing confirms
  chat.oxyyra.com points to this deployment.
- Source was deployed from the local checkout; no Git commit was created.
- Build reported pre-existing dependency audit warnings; dependencies were not changed.

Tests: `scripts/test-ai-instruction-limit.mjs`,
`scripts/manage-ai-instruction-limit.mjs`, and
`scripts/verify-ai-instruction-limit-live.mjs`.
