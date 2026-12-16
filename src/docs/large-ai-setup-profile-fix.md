# Larger saved AI setup repair — 9 October 2026

## Outcome

Morgan's selected saved profile contained 135 examples. The saved-profile library
backfill preserved them, but the shared JSON validator accepted only 100, so the
profile endpoint rejected the setup and Settings displayed its protective warning.

The shared validator, personal example editor, admin default editor, legacy
generation lookup and both database save paths now consistently support 200
examples. The 1 MB file limit, individual field limits, phrase limits, owner/session
checks and subscription gates are unchanged. Model prompts still select no more
than eight relevant examples; increasing library capacity does not send the whole
library with each generation.

No real user's setup, examples, preferences or selected profile was edited.
Morgan's profile checksum was verified unchanged before and after the migration
and the live tests. All 135 examples remain intact.

## Deploy result

- URL: https://chat.oxyyra.com
- Target: production; status: READY
- Team/project: oxyyra-rgbs-projects / oxyyra-chat
- Deployment: dpl_B94vbhRcb9TFquLNRfgYQHQ4uRL3
- Exact URL: https://oxyyra-chat-gxhczutyq-oxyyra-rgbs-projects.vercel.app
- Source: local checkout, no Git commit available
- Framework: Next.js 16.3.8; Vercel build duration: 23 seconds
- Supabase migration: 20261009144438_preserve_large_ai_setup_examples (applied;
  migration history recorded atomically)
- Supabase functions redeployed: ai-setups, generate-replies, workspace-chat,
  setup-catalog-import, admin-console. Existing JWT configurations preserved.

## Verification

- Parser: preserves 100, 135 and 200 examples exactly; rejects 201 and invalid
  input, excess bytes, field tampering and entitlement fields.
- Both database save paths: 135/200 accepted unchanged; 201 rejected; anonymous
  save and unpaid Longer remain blocked. Fixtures and test changes rolled back.
- Morgan: read-only profile loader returns all 135; real generation preference
  loading succeeds and selects at most eight examples.
- Production website build and setup-isolation regressions passed.
- Exact staged deployment homepage/assets and protected login passed before
  promotion, without disabling deployment protection.
- Live authenticated API and browser: temporary account loaded 135 examples,
  edited voice text, saved and reloaded all 135 examples unchanged. No provider
  generation or payment calls. Only test-created accounts/workspaces removed.
- All plan message-length settings and free-account gates passed regression tests.
- Public-domain inspection resolves the promoted deployment above.

## Post-deploy observability and existing issues

- New deployment error scan: no error logs returned for the last 15 minutes.
- Drains and continuous monitoring: not audited/configured by this repair.
- Existing production dependency audit: 15 findings including 3 critical.
- Supabase security advisors still flag existing public definer functions and
  disabled leaked-password protection; no reported finding targets either
  changed invoker save function. Unrelated security settings were not changed.

Refresh Settings to load the repaired profile.
