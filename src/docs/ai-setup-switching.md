# Account-wide AI setup switching

## User controls

- Settings → My AI: choose an Active setup or press **Use default setup**.
- Workspace: use the setup selector in the top bar.
- Chrome/Brave extension 0.1.6: use Active setup above the conversation context.
- Windows Mini 0.7.0: open the account menu, then the Setup menu.
- Each list includes Oxyyra default, My custom setup and all setups the account owns.

Selecting a setup activates it immediately for new generations on every client.
There is no separate Save required for selection. Saving edited custom instructions
activates My custom setup. Default reset is non-destructive: it does not remove
the custom profile, examples, purchased files, subscriptions, credits or history.

Default uses the latest `platform_ai_defaults` setup maintained by the admin,
not a copy of the user's previous profile. Default and purchased presets are
read-only in Settings. Select My custom setup to edit or import a personal draft.
Unsaved changes require confirmation before switching. Background refresh does
not overwrite a dirty custom draft; saving that draft activates the custom profile.

Selected setup examples replace—not merge with—custom/default examples. Reply
length, billing, free-trial and usage restrictions still apply independently.
Old saved personal profiles are preserved as custom; no customers are bulk reset.

## Storage and security

Migration: `20261008225545_ai_setup_switching.sql`.

`user_ai_setup_selections` stores the per-user active pointer.
`user_ai_setup_snapshots` stores validated purchased setup snapshots separately
from `user_preferences`, `user_ai_voice_profiles` and `user_ai_training_examples`.
Snapshots are fetched from the existing private `ai-setups` Storage bucket;
canonical hash and setup schema are checked. Shop activation refreshes a snapshot
from the current file, while ordinary switching reuses the stored snapshot only
when its version still matches the catalog; a replaced version reloads the file.

The authenticated `ai-setups` Edge Function derives identity from the verified
session, requires a fresh live session, checks ownership and uses server-only
RPCs. Caller-provided profiles or user IDs cannot grant ownership or override
canonical files. RLS isolates selections and snapshots. Failed activation rolls
back rather than replacing the previous active selection.

Default and purchased instructions are read by the shared preference loader used
by `generate-replies` and `workspace-chat`. Browser selectors refresh on focus
and every 30 seconds while visible; actual generation resolves the account's
current choice server-side. Mini refreshes its list when opening its menu.

## Verification

- Additive migration tested inside a rollback transaction, applied atomically
  with migration history, then tested again live with all fixture changes rolled back.
- `test-setup-library.mjs`: canonical hash/schema, ownership, cached switching,
  separate examples across platforms, independent subscription length limits.
- `verify-setup-selector-browser.mjs`: actual Settings controls at 1440/390/320,
  reset, two purchases, read-only presets, custom preservation, draft confirmation,
  failed requests, remote refresh and draft protection.
- Existing conversation/history/support responsive tests and paid-length tests pass.
- Website production build, extension typecheck/zip and Mini Release publish pass.
- Mini self-test checks mocked API choices/default reset and actual native menu;
  no real sign-in, provider inference, clipboard write or other-app interaction.
- `verify-setup-switching-live.mjs`: deployed API and canonical Storage files,
  two isolated accounts, temporary purchases, malformed and anonymous requests,
  foreign identity/ownership rejection, default admin revision and preserved custom
  settings. All temporary accounts/orders/workspaces removed; no payment or AI call.
- Live browser check passed: login → Settings with four choices → both owned
  profiles → current admin Default → preserved custom profile → Workspace selector
  at 1440/390/320 → persisted server state. Existing signup campaigns were dismissed
  through their normal Close control. No generation request was sent.
- Security advisors: 19 existing warnings, none on either new setup table. No
  new SECURITY DEFINER function was added. Existing warnings are not fixed here.

## Client rollout

The website downloads are replaced with verified 0.1.6 extension and 0.7.0 Mini
packages. Existing downloaded/installed clients must be updated to see selectors;
their next generation still uses the server-selected setup. Previous downloadable
packages are retained locally in `.qa/setup-release-backups` for recovery.

## Deploy result

- URL: https://chat.oxyyra.com
- Build: https://oxyyra-chat-nmfea2vb0-oxyyra-rgbs-projects.vercel.app
- Deployment: `dpl_FSSfBoqGX4R9GhzXcCQiJoFdF9Ff`
- Target: production; status: READY; released 9 October 2026 (Nairobi).
- Commit: local workspace; this folder has no Git repository.
- Framework: Next.js 16.3.8; inspected build duration: 22 seconds.
- Staged production was checked with authenticated Vercel curl (login/download
  HTTP 200), then promoted unchanged. Custom-domain inspection resolves this build.
- Public extension/Mini download SHA-256 hashes match the locally packaged files.
- Runtime error scan: zero entries, bounded to this deployment/15 minutes/100 entries.
- Drains not audited; no recurring monitoring configured by this task.
- Existing install audit reports 15 vulnerabilities, including three critical;
  these were not remediated by this feature release.

## Cleanup requiring approval

The three initial completed fixture runs inserted one temporary purchase for each
of `retail-support` and `hospitality-concierge`. Their existing insert-only
popularity trigger increments the catalog counter but does not decrement on delete.
The test accounts, purchases and checkout rows were removed; a read-only check
found popularity count 3 and zero recorded purchases/paid checkouts for both.
The final fixture run also removed its own popularity increments with compare-and-
swap updates tied to the exact test purchase rows deleted in that run.

Automated safety review blocked subtracting the earlier three counts because
trusted historical provenance cannot be fully established from current totals.
No attempted correction was executed. Those apparent test-only popularity counts
remain pending explicit user approval; real purchases/payments must not be changed.

## Reply style and length isolation — 9 October 2026

- Shared generation prompts no longer fetch platform response examples or mix
  generic style/strategy rules into a selected setup. Shared safety and operational
  hard rules remain; the resolved Default/custom/purchased profile provides voice.
- Direct Workspace writing requests produce the requested deliverable, rather
  than being treated as customer messages that need a teasing response.
- Selected length/emoji controls take priority over conflicting setup instructions
  and examples. Longer targets useful developed writing (50–100 words), while
  greetings, clarifications and safety boundaries may remain brief. Paid gates
  and maximum word/character caps are unchanged; length targets are prompt guidance,
  not a guarantee that every model response will reach a minimum word count.
- Workspace setup switches start a fresh thread and preserve unsent input and
  saved history. Returned effective-profile fingerprints tag in-memory assistant
  context. Old/untagged replies are quoted reference content, not assistant-role
  style demonstrations. Reloaded historical replies remain available for rewriting.
- Fingerprints include setup identity, effective controls, voice, facts and the
  full example configuration; retrieval of different relevant examples does not
  reset same-profile continuity. No schema change or customer profile reset.
- Mini/extension validation now uses the selected character limit instead of the
  obsolete fixed 300-character check. No client installer update is required.
- Regression tests: `test-generation-setup-isolation.mjs` executes both real
  handlers with mocked private boundaries and validates prompt separation, safety,
  writing requests, context tagging, cache partitioning and >300-character replies.
  Settings and Workspace browser tests passed at 1440/390/320 pixels; remote font
  requests are stubbed in the private-service harness to avoid network flakiness.
- Real deployed AI check: attached general-moderation file returned a 68-word,
  366-character love letter; an updated professional profile returned an 84-word
  policy explanation in the same thread without the previous romantic tone.
  Mini/extension returned three professional suggestions (296/309/284 characters).
  Disposable account/workspace/generation records removed; read-only count confirmed
  zero remaining test accounts. No purchases, real customers or source files changed.
- Release build: `dpl_59eNuYYabh2YCtMLg56YPTByJ2T1`, Next.js 16.3.8, production
  READY; inspected build duration 28 seconds. Staged login/store checks HTTP 200.
  Functions updated: `ai-setups`, `workspace-chat`, `generate-replies` (JWT enabled).
  Current build URL: https://oxyyra-chat-8h9qlobd5-oxyyra-rgbs-projects.vercel.app.
- Earlier popularity cleanup above remains pending; this release does not touch it.
- Promotion completed; inspecting https://chat.oxyyra.com resolves the exact build
  `dpl_59eNuYYabh2YCtMLg56YPTByJ2T1`. All three functions are ACTIVE with JWT checks:
  ai-setups v2, workspace-chat v22, generate-replies v24. Bounded runtime scan found
  zero error entries (this deployment, 15 minutes, maximum 100 records).
  No recurring monitoring was configured; drains were not audited. The existing
  dependency audit still reports 15 vulnerabilities including three critical.
