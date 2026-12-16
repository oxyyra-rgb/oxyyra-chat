# Android settings and navigation

This update changes the native app only. It does not change billing rates,
admin defaults, database schemas, or any saved setup during installation.

## Navigation and overview

- Sidebar brand, workspace identity, search, navigation, support and account
  stay fixed. Only recent conversation history scrolls, with a 1 dp scrollbar.
- Workspace navigation discloses its four existing actions. Workspace/account
  name menus expand inline, without platform dialog lists.
- Overview greeting and Settings/Shop/Billing shortcuts stay pinned over a
  black-to-transparent header fade. Activity and reply history are single entry
  cards opening native full-screen paged views. Replies remain selectable.

## Settings

- Account-scoped, process-only snapshots appear immediately on return for five
  minutes. Stale snapshots refresh; an unsaved draft is never replaced by a
  background response. Logout/account switching rejects late cache responses.
- Refresh saved settings explicitly reloads server data. Successful saves and
  setup switches invalidate the relevant snapshots.
- All setting choices use inline dark/green dropdowns, with a trailing centered
  vector arrow. AI editing is grouped into Writing style, Voice & boundaries,
  and Teach by example. Default/purchased setups require a personal copy to
  edit, preserving the original. Imported JSON is a draft until explicitly saved.
- Download JSON setup exports the current validated draft through Android's
  document picker. No broad storage permission or automatic public-folder write.
- Oxyyra Float is an optional native prototype. Its separate disclosure and
  manual Android accessibility grant are required; installing does not enable it.
  See [android-float.md](android-float.md) for scope, limitations and Play review.

## Native notifications

Enable notifications from Settings > Notifications. Android 13+ asks for the
notification permission; system/channel settings always take precedence.
Available channels: support replies, credit usage and plan changes. The test
notification is user-triggered. No message body is displayed on the lock screen.

Enabled accounts are checked while the app is open and by a network-constrained
15-minute Android JobScheduler job. Android/MIUI battery policies may delay the
job; this is not instant push delivery. A recreated process restores the encrypted
session and validates access before fetching notices. Logout cancels jobs and
posted notifications. Notices are deduplicated per account; usage notices show
only the highest newly reached enabled threshold, not three alerts at once.

Notification taps open the existing website Help/Billing/Settings routes. Team,
product and weekly-email preferences remain shared website settings; native
event delivery for those categories and remote push are not implemented here.
