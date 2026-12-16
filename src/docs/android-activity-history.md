# Android chat, timeline and reply history

Workspace messages wrap their text and have a maximum width of 88% of the
already-inset conversation area. User messages align right; Oxyyra left.
The fixed header has a black-to-transparent background. Tap its title to edit;
leaving the field, Done or leaving the window saves a nonblank title. Failed
saves restore the prior title without replacing a newer active edit. Saved
titles use owner/org predicates and verify an updated row. New chats keep the
title in memory until first persisted generation. No AI call is used to rename.

Ask Oxyyra swaps the mic and waveform positions. Its entry perimeter remains
one-pass only. Settings operations use the small Oxyyra logo loader rather than
bottom-left loading copy; failures retain actionable text. Hidden loaders pause.

## Activity records

The native timeline uses Day/Week/Month, date sections and a thin dotted rail.
Records combine account-scoped generation statuses, workspace usage, verified
payment receipts, support messages/status updates and client-reported native
events. Shared-org actions requested by other accounts are excluded.

`account_activity_events` is an append-only client-reported operational journal,
not authoritative financial/security evidence. Fixed codes cover Float start,
stop, app approval, capture/generation failure; reply copy; settings save/failure;
setup switch; conversation rename; attachments; failed reply/workspace requests.
Never includes prompts, replies, file/package names, audio, passwords, keystrokes
or arbitrary error strings. Existing generation/history tables retain their own
content according to existing product behavior; the activity journal does not.

Offline events retain at most 200 entries per account for 30 days in app-private
preferences. Sync sends at most 20 queued events per pass, uses stable IDs with
ignore-duplicates and runs on an existing worker. A sync failure never retries
an AI request or erases that local event. Opening Activity retries synchronization.
The server rejects foreign-account/invalid-session writes and reads, arbitrary
codes and invalid timestamps; authenticated users cannot update/delete rows.
A soft ingest guard limits 1,000 events/account/day, not a billing usage cap.

This is NOT a claim that every action on every platform is now audited.
Historical Android failures before this update cannot be reconstructed. Web,
Mini and extension generation/payment/support records already in the backend
appear, but their client-only actions need equivalent instrumentation for full
cross-platform coverage. No background screen surveillance is added.

## Reply history

Phone rows replace the desktop table. Replies are grouped by conversation,
separated by thin rules rather than boxed cards. A custom status dropdown sits
beside search; source filters and loaded-result count cards remain. Counts
are explicitly labelled loaded replies rather than pretend global totals.
Load more fetches older pages (50 per source). Tapping a conversation opens
its full chronological messages/replies; failures have a retry action. Dates
come from saved messages. Workspace privacy/history retention preferences apply.
Used means backend feedback records insertion/edit/replacement, not an assumption
that copying a reply sent it. Text in the detail page remains selectable.

## Verification

`node scripts/apply-account-activity.mjs verify` tests a trial schema in rollback.
`apply` installs its migration atomically; `verify-installed` tests the live
table using temporary accounts/session/rows in a transaction that rolls back.
Those tests passed and security advisors reported no errors on 2026-10-11.
No real customers, plans, payments, screen-reading or microphone grants changed.

Final verification: 77 unit tests passed, lint 0 errors (90 non-blocking warnings),
debug APK and instrumentation helper builds passed. Installed on Redmi Note 11
without clearing app data. Dummy-only physical checks passed content-sized
bubbles, title auto-save/blank preservation, timeline failure entries, history
search/grouped cards, settings/cache navigation, Float vertical rail/static idle
orb, explicit callback behavior and one-pass stroke. App-only dummy previews were
visually inspected. No real screen read, audio recording, AI request or Android
permission change was made. Live Float compatibility remains a separate opt-in test.

Final APK: artifacts/android/oxyyra-chat-android-debug.apk (1,266,603 bytes).
SHA-256: A1FFA90D2C8536C449C4C48A9D228B6744DDA40E9D4BF09FACCC482C3A06284C.
Dummy previews: artifacts/android/polish-qa/. Temporary helper and its current
preview files are removed from the phone; local verification images remain.
