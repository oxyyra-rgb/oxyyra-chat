# Android UI corrections — 12 October 2026

## Requested corrections

- Native Settings → Oxyyra Float opens the orb screen directly. The intermediate
  promotional/settings page is removed. The orb screen retains first-use
  disclosure and explicit agreement, and houses Start/Stop, Android permission,
  approved-app reset and consent revocation. Opening or resuming that screen
  does not automatically start Float or grant a permission.
- Float expands at the rail's current top, clamped only to screen/keyboard bounds.
  Reply ideas temporarily hide while expanded so they cannot push the paste bar
  down; they return when minimized. Generated ideas still use the chat-input
  anchor. Positioning has four added regression tests.
- Oxyyra/left replies have no background. User/right replies retain content-width
  bubbles. Conversation title has a pill background, with nonblank auto-save
  unchanged. Both compact/composer mic icons have backgrounds.
- Header gradient is above scrolling messages and below fixed controls. Initial
  content is padded below its fade. Bottom gradient reaches the screen edge;
  only controls carry navigation/keyboard insets. Full-page settings/history
  put bottom safe space inside their scrollers, not outside their viewport.
  Empty notice/status rows are gone instead of reserving a blank bottom strip.
- Reply-history conversations and detail entries use line separators, not cards.
  Any status / Used / Generated are a custom dropdown next to search. The fixed
  top area has bottom padding. Metric cards and source selectors are unchanged.

## Verification

81 host unit tests passed (including expanded Float anchor, screen and keyboard
clamping). Final build, instrumentation-helper packaging and lint passed, with
zero lint errors. The final APK is artifacts/android/oxyyra-chat-android-debug.apk
(1,271,434 bytes; SHA256 E65A194273F9B2583E542D7E25C9B12195A2FBBAA91B9E48F955C69D2D0ED511).
The first Redmi installation was cancelled; the user's approved retry installed
the corrected main app successfully without clearing app data. The phone then
cancelled the temporary helper installation with INSTALL_FAILED_USER_RESTRICTED.
The new dummy-only phone checks have not run. No helper was installed this turn.
No backend schema, store setup, plan price or admin-default edit is required.
Tests must not enable Accessibility/microphone permissions, capture real chats,
record audio or make AI requests. Main-app data must never be cleared.

## Follow-up dock and history layout

- Compact controls are Ask Oxyyra, microphone, Plus, green Tabs. The voice label
  and waveform are centered in the space remaining before the right-hand icons.
- Tabs slide quickly leftward from the right edge, nearest items first. The
  animation is triggered by opening Tabs, not by credit/metadata refreshes.
- Dock Search opens an in-layout panel above the dock, not the side drawer.
  A local navigation index searches app pages; account-scoped cached recent
  chat titles are also searchable. Older-conversation search remains available
  via the existing history menu. Opening a cached chat uses the existing fresh
  access/ownership check. No new backend index or remote content search is added.
- Overview shortcut tiles have increased bottom padding and a larger fade gap.
- Reply counters are fixed with the controls, outside the scrollable reply list.
  Loaded-reply guidance is a padded pill, and conversation detail titles have
  bottom space before the separator.
- Four local search-index unit tests and dummy UI checks for ordering, search,
  pinned counters and pill styling were added. Final packaging, all 85 unit tests
  and lint passed (zero lint errors). The APK is 1,279,093 bytes, SHA256
  79BA2460A50BD98AAE5AFB152ECA4063FDC261576832573A4205003083872EA7.
  After cancelled attempts, the user's approved retry installed this follow-up
  successfully on the Redmi without clearing app data. Launch reported OK.
- The dummy-only helper initially timed out at activity resume, then checked
  settings before startup work had finished. The helper (not the app) was rebuilt
  with bounded startup/IO and settings readiness waits. Foreground launch was
  supplied explicitly. The repaired helper's complete polishOnly phone suite
  passed, including compact order, app search, fixed counters, pill styling,
  nonblank title auto-save, background-free left replies, full-page settings,
  cache reuse, overview pinning and Float controls. No real chat read,
  Accessibility permission enablement, recording or AI call was used.
- App-only dummy previews were visually inspected and archived locally in
  artifacts/android/dock-qa-2026-10-12. The helper and its exact twelve dummy phone
  previews are removed after verification; recoverable local copies remain.
