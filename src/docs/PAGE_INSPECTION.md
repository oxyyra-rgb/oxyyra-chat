# Inspect this chat — extension 0.1.13

## Manual chat labels, fallback only (0.1.13)

Manual labels are offered only when the dedicated reader returns no conversation.
This includes configured ChatTool/WhatsApp pages whose reader cannot currently
read the chat. The existing experimental workflow selects the history region,
labels the customer side (the user's side is opposite), and confirms message
order. It is not per-message training or a saved site template.

The content-script protocol independently rejects manual enable/configure/pick
while a dedicated reader succeeds; hiding the controls is not the only guard.
Every read and insertion rechecks the dedicated adapter. If it recovers, its
conversation wins, any open picker is cancelled, manual state is discarded and
the panel hides the fallback controls. Stale manual insertions are rejected.
If native reading fails again later, manual setup must be enabled afresh.

Existing parser logic, host permissions, saved preferences and server request
contracts are unchanged. The source/built flexible fixtures cover native failure,
manual setup on a known origin, native recovery with a picker open, stale insert
rejection and discarded labels. Actual-panel fixtures cover hiding/refusing
labels for healthy chats, offering them after failure and removing them after
recovery. ChatTool and inspection fixtures remain regression gates.

## Flexible reader (0.1.12)

Dedicated ChatTool and WhatsApp readers retain priority. Their message parsing
and automatic/manual behaviour are not replaced by generic heuristics.

Other ordinary websites can use an explicitly enabled, page-memory-only flexible
reader via existing `activeTab` and `scripting` permissions. No new host grants
or `<all_urls>` permission were added. The user must first click the extension
toolbar action on the intended tab; see the official [activeTab documentation](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab)
and [scripting API](https://developer.chrome.com/docs/extensions/reference/api/scripting).

Only a unique explicit transcript container can auto-select. If ambiguous or
unlabelled, a green-outline picker lets the user select the chat history; Esc or
a 30-second timeout cancels it. Page-wide roots, profile/navigation areas and
containers holding editors are rejected. User-confirmed left/right sender roles
and newest-first/oldest-first ordering are adjustable. Up to eight loaded text
turns are previewed. Bounds prefer the recent end of direct-row histories;
deep nested scans exceeding hard limits fail closed rather than using old text.

Unknown layouts always require manual generation, even if the account's stored
preference is Auto. Enabling the reader never makes an AI request. The usual
site readers and saved preference remain unchanged. Generic context IDs have a
per-page nonce; sender/order/session changes invalidate old context. The latest
message key also includes the bounded context fingerprint, preventing stale
insertion/generation results after a context change. No durable chat cache is
added. Disconnected/replaced roots require fresh selection.

Copy is available. Insertion refuses non-empty drafts, multiple/unknown editors,
and rich-text editors, and needs a shared non-page ancestor with the transcript.
It emits ordinary textarea input/change events only, never Send, Enter, clicks
or submission. Inspection exports only the existing structural report plus fixed
reader name, enabled/root flags and counts, not the selected text.

The supplied Cloudworkers-like screenshot is a design reference, not verified
live DOM. Muuzio/Cloudworkers are **not certified as working** by this release.
Exact URLs and current text-free reports were requested. This implementation is
an experimental opt-in path for similar layouts pending site-specific evidence.
It does not bypass authentication, enterprise policy or frame isolation.

Validation: `test-flexible-chat-reader.mjs --built` exercises a screenshot-style
dummy layout, both sides, eight-turn context, author/order controls, root picker,
ambiguity and privacy guards, text-free inspection and built content messaging.
It also confirms the WhatsApp adapter cannot be overridden. Existing ChatTool,
page-inspection and actual-panel/context suites remain regression gates. No real
chat access, account mutation, live AI requests or payments are used.

## Eight-message context refresh (0.1.11)

The user confirmed message reading works, but saw only one message. The previous panel displayed only the latest incoming message, even when the request already contained up to eight. Also, the content script's publish signature omitted history: older messages loaded later did not update the panel until the latest incoming message changed.

Version 0.1.11 includes the last eight recognised text turns from both sides in its change signature, re-reads the active conversation immediately before generation, and uses one shared context builder for the role-labelled request and expandable panel preview. The preview displays the actual count, not a promised eight when only one is available. Late history therefore reaches the next generation without requiring a new customer message. A session/message/tab change or missing reader prevents the request rather than using stale context. Duplicate in-flight requests for the same incoming message are suppressed.

There is no automatic scrolling, clicking of history controls, scraping profile fields, fabricated history, or durable chat cache. Messages absent from the loaded DOM cannot be recovered by this update. The panel explains that fewer than six recognised texts are available and suggests loading earlier messages in ChatTool. Images/empty entries remain excluded. Context is at most eight total turns, including the latest incoming message—not eight additional turns.

Validation: `node scripts/test-extension-context.mjs` tests the real panel with mocked services, fresh one-to-eight history, oldest-first role-labelled payload, displayed preview/count, no duplicate generation, and 320px layout. `node scripts/test-chattool-reader.mjs --built` checks the production content script republishes late history without a new latest message. Existing real-handler offline tests confirm all eight numbered context turns enter the provider prompt. No live AI requests, real-account actions or backend changes are involved.

## Client report: access fixed, messages still unrecognised

The supplied live 0.1.9 report (`2026-10-22T20:37:16.061Z`) confirms the content script responds on ChatTool, with timeline root, session and composer found. It reports zero recognised text messages. There are no frames, shadow roots or scan truncation. This does NOT establish which message selector failed, or that the timeline was empty. Version 0.1.10 adds an explicit on-demand `chattoolStructure` diagnostic; it does not claim to fix the still-unverified message DOM.

The extra report includes counts for expected row/panel/heading/body/badge-icon selectors and a tree capped at 200 entries / depth 7. Tags and CSS classes come from a fixed UI-structure allowlist; unrecognised tag names become `*` and unrecognised classes are omitted. Each entry contains only its numeric tree position, fixed-vocabulary tag/classes, child count, visibility, boolean numeric-marker presence and fixed icon category (`face`, `extension`, `other`, or null). No actual message IDs, text, HTML, arbitrary tags/classes/attributes, values or credentials are exported. This runs only when Inspect this chat is clicked, not on every mutation.

Next validation: install 0.1.10, refresh the open conversation, export its report and use the selector/tree evidence to correct the reader before claiming live message-reading success.

Version 0.1.9 adds a ChatTool reader for `https://agents.moderationinterface.com/chat/*` alongside WhatsApp Web. It is based on the supplied screenshot/text and tested with offline fixtures; an authenticated client-page test is still required. The screenshot does not establish the actual DOM selectors. Unknown layouts fail closed, rather than reading profile fields or guessing sender identities.

The reader expects one visible Material `.timeline`, direct `li`/`.timeline-item` rows, `.timeline-panel`, `.timeline-heading` with numeric message IDs, `.timeline-body`, and `face`/`extension` Material icon labels. It requires a unique visible Session number outside the message timeline. It sorts numeric message IDs oldest first and sends at most eight text messages into the existing generation flow. Image-only entries are excluded; it does not send profile values, drafts, images or image URLs as context. Automatic/manual generation and pause settings remain unchanged. Insertion fills one recognized reply textarea, emits input/change and focuses it; it never sends the message, and refuses a changed session/message.

Only this exact additional origin is allowed in the manifest, not all websites. Chrome may request approval for the new site access. Site permissions or enterprise restrictions cannot be bypassed by this update. Inspection first contacts a registered content script, then falls back to `scripting.executeScript`. Errors use fixed diagnostic codes (permission, missing API, tab changed, scan failure), not raw browser messages that could reveal private URLs. Reader-backed reports also include structural counts/flags for recognized customer/moderator messages, session and composer—never their content.

ChatTool's elapsed clock cannot starve detection: mutation checks are coalesced at 1.2 seconds rather than repeatedly resetting a trailing debounce. The panel clears stale suggestions on conversation/message changes and ignores late generation results for another context.

## Use on the computer with the problem

1. Extract the updated extension ZIP to its own folder. In Chrome or Edge, open Extensions, enable Developer mode, and choose Load unpacked. Select the folder containing manifest.json. If replacing an existing unpacked copy, reload it after replacing its files. Disable any older duplicate Oxyyra extension.
2. Refresh the chat website. Complete login or Cloudflare verification normally and open a conversation.
3. With that chat tab active, click the Oxyyra toolbar icon. This grants temporary access to that tab.
4. In the Oxyyra side panel, click **Inspect this chat**. It is available even when signed out of Oxyyra.
5. Review the result, then click **Download inspection report**. Share the resulting JSON with the developer investigating the reader.

If access fails, click Oxyyra's toolbar icon again on the intended tab and retry. Clicking only inside an already-open side panel does not grant access to a newly selected site. Browser settings, extension pages, and other protected pages cannot be inspected.

## Report and limits

The report contains the site origin (no path, query string or fragment), extension version, time, counts, fixed signal categories, and tag/position paths for candidate containers and editors. It contains no message text, HTML, arbitrary attribute values, form values, credentials or cookies. It is generated locally on a deliberate click, is held in panel memory, and is not sent to Oxyyra servers or AI. Downloading saves it locally.

The scanner visits up to 12,000 elements across 40 document/open-shadow-root scopes, to depth 8. It samples up to 30 editors and 30 candidate containers. It traverses accessible same-origin frames; inaccessible frames are counted. Closed shadow roots and virtualized/offscreen messages absent from the DOM cannot be inspected. Visible means rendered, not necessarily inside the viewport. Counts do not prove incoming/outgoing message recognition. The report is a first diagnostic; it may not be sufficient by itself to implement a stable site reader.

The extension uses exact host permissions for supported sites, plus `activeTab` and `scripting` for user-triggered inspection on other ordinary sites, not persistent all-site access. Guidance: https://developer.chrome.com/docs/extensions/develop/concepts/activeTab

## Validation

Run `node scripts/test-page-inspection.mjs` with Playwright available (`OXYYRA_PLAYWRIGHT_PATH` may point to its package entry). Then run `npm run typecheck --workspace @oxyyra/extension` and `npm run build --workspace @oxyyra/extension`.

The inspection fixture test covers DOM inspection, message/credential exclusion, hidden inputs, open shadow roots, accessible and blocked frames, scan limits, missing/restricted tabs, injection failures, safe error codes, content-reader fallback, and a tab switch during scanning. `node scripts/test-chattool-reader.mjs` checks ordering, both author roles, duplicate/image/hidden exclusion, profile/draft isolation, ambiguous and changing sessions, bounded context, insert-without-send, content-script messaging, reader diagnostics, duplicate injections and elapsed-clock starvation in Chrome/Edge. No live AI requests or client chat actions are used.
