# Oxyyra Float

Native Android prototype: green Oxyyra orb Generate control, expandable rounded
paste/microphone bar, bounded reply cards anchored above the visible chat field
when available. Tap a reply to copy it; no automatic insertion or sending.

## Consent and scope

The orb screen is the single Float settings page, for first-time and returning
users. The redundant intermediate page in native Settings has been removed.
First use keeps a prominent screen-reading disclosure before agreement and
manual Android permission. Returning from Android settings shows the same orb
screen; Start is explicit, never triggered merely by opening/resuming the page.
Start/Stop, Android permission, approved-app reset and consent revocation all
live on the orb screen.
Each foreground chat app requires separate approval before reading.
Close/Stop stops the control; logout stops it and clears transient text. Settings
can revoke consent and clear approved apps. Android can disable the service.

Window-change events inspect only package/window identity, not conversation
content. Text is read only on Generate. No screenshot, OCR, scrolling, gestures,
password reading, hidden-chat retrieval, automatic microphone or background AI.
System, keyboard and common banking/password apps are excluded. Screens with
password/private nodes are refused. Capture is bounded to 350 nodes, latest
visible message plus up to three context items, 4,000 characters/item and 8,000
total. Unsupported/complex screens fall back to explicit paste.

Accessibility text order and speaker attribution vary by app. The prototype
uses visible reading order, not a claim to understand every chat layout. Prior
items are unlabelled customer context. Review replies and use paste if context
is wrong. Incoming/outgoing attribution and per-app adapters need real-device
testing before claiming universal compatibility.

## AI and privacy

Uses the existing Android Mini generation endpoint and selected server-side
setup. Fresh server authentication, suspension, device, credit and quota checks
apply. One generation per tap; no automatic charged retry. Screen text sent to
Oxyyra/xAI follows existing reply history/retention settings. Nothing is saved
locally except account-scoped consent, approved package IDs, normalized edge
position and the bounded fixed-code activity journal. Results/drafts
remain in RAM and are discarded on app/window change, close or logout.

Voice uses a foreground activity with a separate disclosure and explicit Start;
Android microphone permission is required. Prefer on-device speech recognition
when available; the device speech provider may process audio online. The
transcription is reviewed in Float before Generate; no audio files are retained.

## Distribution and verification

The service is explicitly NOT marked isAccessibilityTool. This assistant uses
AccessibilityService for an optional user-directed feature, not disability-only
access. Google Play requires an accurate Accessibility API declaration,
prominent consent flow/video and review before distributing through Play.
No promise of Play approval. This build is a sideloaded development prototype.

Do not enable accessibility or microphone permissions through ADB for tests.
Unit and dummy UI tests make no live AI requests or real screen reads. Real chat
compatibility needs the owner's permission and a dummy chat on their device.
An installation never clears main-app data or changes admin defaults/prices.

Local verification: 77 unit tests pass, lint reports no errors. Redmi Note 11
dummy-only instrumentation passed the compact/expanded/reply layouts, bounded
cards, vector microphone, explicit callbacks and one-shot entry animation.
App-only dummy screenshots were visually inspected. No accessibility grant,
real chat read, audio recording or AI request was used in these checks; live
chat-app compatibility and speaker attribution remain unverified.

Ask Oxyyra's perimeter stroke now makes one 1.4-second pass per newly opened
compact dock, with no infinite repeat. Its separate idle waveform remains.

The live device-only exceptions were restored and verified for the two approved
existing accounts on 2026-10-11; subscription/credit limits remain unchanged.

## Vertical rail refinement

The minimized control is a 64dp vertical rail, defaulting to middle-right.
Hold the orb (or expanded header) to drag it to either edge and a clamped
vertical position. The account-specific edge/position survives reopening.
The rail avoids the visible keyboard; results still anchor above chat input.
Its orb is static while idle and animated only during generation. Status
explanation cards are removed; failures use a toast and fixed-code activity.
The expanded bar keeps the editable paste field and microphone, anchored at
the rail's current top (including when ideas were displayed above the rail).
It shifts upward only to fit the screen or clear the keyboard, never toward
the bottom by default. Retained ideas hide during expansion and return when
minimized; only the result list uses the above-input anchor.

The account-activity migration is live with rollback-only RLS tests passing.
No real chats, audio or AI generations were used in those tests. Current
native-layout verification is recorded in docs/android-activity-history.md.
