# Overview — first-extension connection banner

## Behavior

Accounts with a confirmed empty extension-connection history see a padded banner
above the Overview heading: Connect your browser extension. It links to the
existing `/extension/connect` flow and `/download`, with a desktop Chrome/Brave
hint. Browser presence changes the copy to say the extension is already installed.
A download click alone never marks setup complete.

Setup is account history, separate from the existing five-minute live status.
Once any connection record exists for this account, onboarding stays complete
even if the extension panel closes or a user signs it out later. The lower
connection controls and current live-status indicator remain available. Multiple
instances preserve the existing behavior: a recently disconnected instance does
not override another live connected instance.

The banner hides after a successful account-scoped read confirms the connection.
Presence messages cannot prove whose account is connected and do not hide it.
The existing connection page now checks that the extension email matches the
website account before accepting an already-connected response; otherwise it
uses the normal single-use token handoff. Invalid/mismatched confirmations show
the existing retry state, not success.

The saved connection rows remain private under existing owner-read RLS. Server
and browser queries explicitly filter the authenticated current user's ID, read
only status/time, and limit to one result. No schema, policy, auth endpoint,
extension package, billing, saved default, plugin or message data was changed.

Temporary query failures are unknown, not proof of missing installation. Reads
keep the last known state. Sequence/unmount guards discard stale responses. The
existing 15-second visible-page status refresh is retained, with a focus/return
check. The historical query is skipped after setup is confirmed in the view.

## Verification

- Dashboard TypeScript check passed.
- Real Overview/connection components passed offline dummy-data tests at 320,
  390 and 1440 px: top placement, padding, CTA links, current account filters,
  presence-only rejection, other-account rows, successful handoff confirmation,
  stale/disconnected history, multiple instances, unknown/error states and old
  in-flight responses. A two-frame wait checks stale completions after rendering.
- Connect-page fixtures cover an already-connected matching account, a different
  account requiring the existing handoff, and a mismatched success confirmation.
- Existing dashboard/support fixture passed: activity/date-range metrics, mobile
  layouts/menu behavior, team selector and support reply/close/reopen. Its fixture
  loader now handles CSS Modules, mocks `usePathname`, and uses the current search
  trigger/conditional-overflow navigation assumptions; production nav is unchanged.
- Read-only linked Supabase probe returned zero rows for the zero UUID and
  confirmed table RLS plus the own-user SELECT policy. No account data exported.
- Supabase docs/changelog were checked; no migration or database writes needed.
- Production comparison found only six reviewed website inputs changed. Upload
  dry-run excluded environment, auth, QA, backup and build artifacts.
- No real messages, sign-ins, handoffs, purchases, paid AI requests or account
  mutations were used in tests.

## Deploy result

- Project: `oxyyra-rgbs-projects/oxyyra-chat`.
- Staged production ID: `dpl_DSVpP93PiRgfZnCDS3dVJjW33bgh`.
- URL: `https://oxyyra-chat-4ckk8dczj-oxyyra-rgbs-projects.vercel.app`.
- Status: READY; Next.js 16.3.8; remote build 11 seconds.
- Commit unavailable in this workspace; exact deployment source verification used.
- Exact staged website source/download/configuration verification passed.
- Staged smoke checks passed; the same tested build was promoted to
  `https://chat.oxyyra.com` with deployment protection unchanged.
- Public home returned 200; unauthenticated `/extension/connect` still redirects
  to `/login?next=/extension/connect`. No actual authenticated handoff was run.
- Public extension v0.1.15/feed and both ZIP links passed unchanged hash checks.
- Last-10-minute deployment error scan: zero entries. Broader monitoring/drains
  configuration was not changed or audited by this UI release.
- Rollback: `dpl_GSrZjaf3eDNBBPej9PXh6fGxie3S`,
  `https://oxyyra-chat-crsof5xxo-oxyyra-rgbs-projects.vercel.app`.

The extension remains v0.1.15 and its update feed/ZIPs are unchanged. Existing
dependency audit findings remain outside this UI-focused release (16 advisories:
1 low, 2 moderate, 9 high, 4 critical); no dependencies were changed.
