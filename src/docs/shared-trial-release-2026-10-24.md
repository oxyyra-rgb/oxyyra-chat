# Shared five-generation trial and admin usage — 24 October 2026

## Deploy result

- URL: https://chat.oxyyra.com
- Target: production; status: READY.
- Deployment: dpl_38Nch9mmCVMrPUCkc1QqCWpb4TF9.
- Framework: Next.js 16.3.8; inspected build duration: 32 seconds.
- Source: reviewed local snapshot, exact staged input hashes verified. Git commit
  provenance is unavailable in this checkout; no commit hash is invented.
- Previous production: dpl_4cUWWAP9fQG9FfWcdh4dUTSDHnog.

## Product behavior

- Five lifetime successful generations per confirmed account, shared across
  Workspace, extension, Windows Mini, Android reply tools/Float and preview calls.
  It is not five per app/device. Existing used counts remain: three used means two
  left. Active paid plans and administrator-controlled testing passes are retained.
- Server reservations include pending requests and hold the same organization/user
  advisory locks across sources. Exhaustion blocks generation everywhere; changing
  devices, workspaces, sessions or starting a new chat does not reset the trial.
- Failed requests consume zero generation units. Known provider tokens/costs,
  including unsuccessful Workspace style repairs/incomplete outputs, are retained.
  Provider failures with no usage payload cannot have exact usage reconstructed.
  Historical events have unknown outcome rather than fabricated success flags.
- Overview's connect-extension banner remains until account setup is confirmed.
  Its slot becomes an upgrade reminder at <=2 free generations or <=10% paid
  period allowance. Testing/unlimited balances do not trigger this reminder.
- Exhausted Workspace shows inline upgrade copy/button, with readable history,
  no composer and no automatic exhausted-trial subscription modal on that route.
  Manual upgrade buttons still open the existing plan picker. First-login welcome
  behavior and explicit checkout confirmation remain unchanged.
- Admin → AI usage: searchable, paginated account directory and individual request
  ledger. Shows current shared generation allowance and all-time account tokens,
  generation units, known outcomes, source/model and estimated USD provider cost.
  Cached tokens are included in input; reasoning is included in output. There is
  no fixed token pool, so the UI does not invent a remaining-token allowance.
- No saved default/example content, paid prices/allowances, promotion settings,
  existing renewal prices, device exceptions or phone permissions were modified.
  Image/file feature entitlements remain plan-controlled.

## Backend

Migration `20261023224713_shared_five_generation_trial_usage.sql` applied and history
recorded in the same transaction. Private pre-change function/plan snapshot remains
under the excluded `.qa` directory. Paid plan definitions and saved-default revision
matched before/after application.

Active edge releases on `ikeenymyngipvdraievw`:

- workspace-chat v31, generate-replies v33, credit-balance v3 (JWT verification on).
- admin-console v9 (custom verified Auth/allowlist/live-session/PIN checks retained).

`admin_ai_usage` and the common balance calculation are service-only, invoker
functions. The new report also rechecks the admin PIN session inside PostgreSQL.
Anon/authenticated execution is denied; no chat text or credentials are returned.

The CLI's source downloader stopped on an external-relative dependency path after
extracting main handlers and some shared files. These partial snapshots were kept;
they are not described as complete function backups. Extracted generate-replies,
preferences and reply-policy sources matched local hashes; the admin-handler diff
was only the new usage actions. Website rollback is separate from the DB migration:
never revert a consumed five-credit ledger to a three-credit constraint.

## Extension download

- Optional update v0.1.16, public versioned and existing beta download links.
- SHA-256: `0e541f770d2ca61e2fc9223b590ef08d80ecbe8e2a6bc0317c80b4f09f584c73`.
- Main change: generic shared-trial exhaustion wording. Existing installed clients
  already receive the new balance and enforcement from the server.
- Reader logic, permissions, host permissions and optional six-hour update checks
  remain unchanged. ZIP/feed hashes matched staged and anonymous public downloads.
- Android public availability remains Coming soon. Android/Windows fallback copy
  is updated in source; native installers were not rebuilt or installed this task.

## Verification

Passed without paid AI requests, real chat reads, auth submissions or payments:

- `shared-trial-rollout.mjs --test` and `--installed-test`: transaction rollback
  fixtures, preserved three used, five shared sources/sessions/workspaces, pending
  sixth-request denial, expiration, failure recording without credits, idempotence,
  paid/cancellation behavior, account/session isolation and PIN-protected ledger.
- Dashboard production build/typecheck; extension production build/typecheck.
- Focused upgrade/admin usage UI at 1440/390/320px, ledger pagination/errors.
- Actual Workspace streaming fixture: free entry, inline exhausted state, retained
  last reply, no new-chat bypass, partial failure, single submit and history.
- Actual Overview fixture: confirmed-only upgrade slot and account-scoped/stale
  extension-status guards; responsive Photos/Files and existing attachment limits.
- Mocked provider attachment and emoji/language/example/idea-limit regressions;
  failed provider token totals retained with `successful:false`.
- Admin proxy and edge Auth/PIN tests, including actor binding and new usage actions.
- Built ChatTool and flexible-reader regressions, optional update notice behavior.
- Narrow source allowlist, excluded private upload inputs, exact staged hashes,
  public responsive pricing/login links and public download hash verification.
- Live unauthenticated POSTs to all four edge functions returned 401.
- Custom production domain resolves to the tested READY deployment.

Limits: no real paid generation or real administrator PIN session was used for the
release checks. The broad older `verify-admin-browser.mjs` suite stopped on its
pre-existing sidebar scrollbar expectation (2px expected, current production style
0px); it also contains old Store files wording. No default-editor styling was changed
to satisfy that stale fixture. Focused new usage-panel and backend-security tests pass.

## Post-deploy observability

- Bounded Vercel runtime error scan: last 10 minutes, max 20 entries; none returned.
- Supabase advisors: 23 existing/out-of-scope warnings; none references the new
  allowance/report functions or free-usage enforcement. No unrelated permissions
  or Auth settings were changed to silence findings.
- Build still reports 16 dependency advisories (1 low, 2 moderate, 9 high, 4 critical).
  No dependency versions were changed, and no forced audit fix was run.
- Log drains/external monitoring were not audited in this scoped rollout. This is
  feature verification, not a complete launch/security audit.
