# Reply ideas setting

Settings → My AI → Reply ideas offers 1, 2 or 3. Save reply ideas persists the
account-wide choice separately from the active setup. Default: 3. The choice
survives setup imports, edits and switching; setup JSON is unchanged.

The backend requests and validates exactly the saved count in both the model
prompt and JSON schema, overriding conflicting setup instructions. It does not
generate three and hide extras. Output-token use usually falls with fewer ideas;
input/context and reasoning costs remain. One generation still uses one credit.
Trial, plan, device, length and emoji controls remain unchanged. Website Workspace
behavior and its profile/history fingerprint are unaffected.

Extension 0.1.7 and Mini 0.8.2 advertise `replyIdeasVersion: 1`; the server reads
the count only from the authenticated account's preferences. Older clients keep
their supported three-reply contract until updated. No new extension permissions.

Migration `20261010035152_reply_idea_count.sql` adds an integer with a 1–3 check
and default 3. The save RPC is SECURITY INVOKER and retains ownership RLS. Count
changes do not modify voice, active setup or ai_customized. No customer overrides,
subscription limits, billing prices or provider settings are changed.

Checks:
- Actual bundled generation handlers: 1/2/3 for Mini and extension, strict schema,
  conflicting setup instructions, default/legacy compatibility, bounded repair,
  Workspace continuity and 45 length/emoji cases. Mocked provider; no AI charges.
- Live rollback SQL: two accounts, valid/invalid/null counts, authentication and
  ownership isolation, setup/profile persistence, existing preference checksums.
- Real Settings component in Edge with mocked API boundaries: saving, reload,
  failures, custom dropdown, 1440/390/320px without horizontal overflow.
- Dashboard/extension type checks, extension zip and Mini Release build/publish.
- Mini runtime self-test blocked by Windows Application Control; policy untouched.
  New variable-count self-test cases remain in the source.

## Deploy result — 10 October 2026

- URL: https://chat.oxyyra.com/settings
- Target: production; status: READY and promoted.
- Deployment: `dpl_CRQmUPenbtvVN5W6m8nEYt3XbrNC`.
- Tested build: https://oxyyra-chat-g3alcez81-oxyyra-rgbs-projects.vercel.app
- Source: local workspace, no Git commit available.
- Framework: Next.js 16.3.8. Inspected build duration: 33 seconds.
- Supabase migration installed/recorded; generation function ACTIVE version 28,
  JWT verification retained. Workspace function remains version 25.
- Live SQL checks: RLS enabled, save RPC is invoker, no anonymous execution,
  zero leftover test accounts; installed rollback checks and database lint pass.
- Exact staged login HTTP 200; Settings without login HTTP 307. Public login 200.
- Domain alias confirmed against this exact build.
- Both staged downloads match local SHA-256 checksums. Extension 0.1.7:
  `35B76A3638288B647792D8AD90521BE18A0C730D1178C87E8F31152287C76551`.
  Mini 0.8.2:
  `AB10A9CDC8FED963B9E4D60BE203981E4BD397905A4777451E99E5135E5FE800`.
- Previous packages retained in `.qa/reply-count-release-backups` for recovery.
- Bounded staged runtime error scan: no entries, last 15 minutes / 100 entries.
  Drains not audited; no recurring monitoring created.
- Existing dependency audit still reports 15 vulnerabilities, including three
  critical. They were not introduced or remediated by this feature release.
- Mini publishes successfully; runtime self-test remains blocked by Windows
  Application Control. No security policy was changed to bypass that restriction.
