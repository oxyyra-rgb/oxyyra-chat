# Generation responsiveness — 14 October 2026

## Changes

- Website Workspace opts into SSE. Only output text is streamed; no reasoning,
  encrypted reasoning, setup text or provider event payloads are exposed.
- Old Android, Mini and extension clients retain their JSON contract. They
  receive the shared backend improvements without an application update.
- Fresh safety-rule and account-preference reads run concurrently, after auth,
  session, plan, device and quota checks. These controls are not cached or bypassed.
- The four highest-ranked compatible examples are sent instead of eight.
  All saved examples, instructions, setup identity and profile isolation remain intact.
- Moderation history cleanup uses EdgeRuntime.waitUntil after successful
  accounting. Same organization scope and retention policy; cutoff precedes the
  current generation. Jobs are deduplicated for an hour per warm worker, with
  retries after failures. Local runtimes without waitUntil skip this optional job.
- Extra valid, unique suggestions can be selected locally without a second
  provider request. Missing or invalid suggestions still receive at most one
  repair, with usage from both calls recorded. Selected 1/2/3 counts are unchanged.
- Workspace history persistence no longer delays the provider request or the
  display of the final answer. Failed saves remain visible as a warning.
- Structured timing logs contain durations, counts and selected-example count,
  not emails, chat text, tokens/keys, private instructions or recordings.

## Streaming correctness

SSE decoding is UTF-8 safe and handles CRLF, comments and multiline data, with
bounded total and per-frame size. A completed provider response and valid usage
are required. The reservation stays owned by the stream task until it commits
or releases. The final done event is emitted only after usage accounting.
Cancellation aborts provider reading; failed/incomplete output is not saved as
a successful answer. A disconnected client after an already-accounted successful
generation is not a guarantee of a refund: accounting is authoritative.

The browser keeps unfinished output separate from stored messages and future
model context. No copy action is shown until final completion. A truncated
connection restores the draft and discards the partial answer. UI previews are
throttled to avoid rendering every provider event.

## Verification

Passed:

- Shared and dashboard TypeScript checks and dashboard production build.
- test-generation-setup-isolation.mjs: purchased/default setup isolation,
  history context keys, 1/2/3 ideas, exact legacy count, local extra-option
  selection, genuine missing-option repair and 45 emoji/length combinations.
- test-workspace-attachments.mjs: image/file limits, feature gates, unchanged
  legacy JSON request, usage accounting and failed generation release.
- test-generation-streaming.mjs: progressive output, completion-accounting
  order, private-event isolation, invalid/truncated/cancelled/accounting-failed
  streams, bounded Unicode decoding, relevant examples without mutation and
  exact-tenant background cleanup/throttling/failure retry.
- verify-workspace-streaming-browser.mjs: 1440/390/320px, slow-history concurrency,
  final display before save, double-click isolation and no partial-history save.
- verify-workspace-attachments-browser.mjs: existing settings, attachment,
  responsive history/keyboard and upload/retry flows.
- verify-generation-speed-release.mjs: exact uploaded Workspace and shared-source
  hashes, login-required Workspace and unauthenticated generation rejection.

## Authorized live test

Four application requests total: two before and two after, with at most six
provider requests including the one permitted moderation repair per request.
Ordinary dummy return-policy messages only. Temporary accounts, workspaces and
usage records were removed. No real customer, saved admin default or payment changed.

| Request | Before | After | First text after |
| --- | ---: | ---: | ---: |
| Workspace | 5.043s | 14.549s | 13.529s |
| Three reply ideas | 17.345s | 14.723s | Not streamed |

This is one sample per flow per phase, not a statistically reliable benchmark.
The Workspace prompt had identical input-token counts (1753), but output-token
counts changed from 43 to 327; reasoning/provider variability may contribute.
Streaming is verified, but the test does **not** prove Workspace completion is
faster. The reply-ideas sample improved by about 15%, without establishing a
general latency guarantee. These neutral fixtures had no training examples, so
the live test does not measure the eight-to-four example reduction.

Reports: .qa/generation-speed-2026-10-14-before.json and
.qa/generation-speed-2026-10-14-after.json.
Recorded estimated API cost across both phases: USD 0.017432, not a provider invoice.

## Deployment

- Production website: https://chat.oxyyra.com
- Exact staged build: https://oxyyra-chat-a8kv3nznd-oxyyra-rgbs-projects.vercel.app
- Deployment: dpl_BVRrCQnUhW6egx5g4mBJLZWgViLV
- Target: production; status READY; framework Next.js 16.3.8.
- Local workspace deployment, no Git commit available. Uploaded source hashes checked.
- Remote build completed in 17 seconds.
- Supabase project: ikeenymyngipvdraievw.
- workspace-chat version 28; generate-replies version 30; both ACTIVE,
  JWT verification retained. No migration or model-secret change.
- Promoted successfully; the production-domain release guards also passed.
- Bounded Vercel error-log scan (15 minutes, maximum 100 records) returned no
  error records. This is not a full platform-health or Supabase-log audit;
  monitoring/drains configuration was not changed or audited.

## Remaining performance work

Do not claim a fixed response time based on these samples. Investigate provider
reasoning/first-token latency next, and benchmark a faster supported model
separately before changing production quality or configuration. Additional live
AI requests require a fresh test budget/authorization.

Existing dependency-audit warnings appeared in the build (15 vulnerabilities);
they were not altered or claimed resolved by this scoped performance work.
