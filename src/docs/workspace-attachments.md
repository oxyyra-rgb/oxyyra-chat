# Workspace attachments and Settings alignment

## User flow

The Workspace plus button accepts file selection, drag/drop, or pasted images/files. Drafts show previews and remove controls. An attachment-only message is allowed. Failed requests retain the draft for retry; changing conversations clears it. Password, Detection mode and Default platform controls use aligned desktop rows and stacked phone rows.

## Limits and access

- Two total attachments per message (up to two images, or a mix of image and text files).
- Images: JPEG, PNG or WebP in the browser; original <=8 MiB and <=40 megapixels. Re-encoded JPEG <=1,280 pixels on either edge and <=450,000 bytes. Original metadata is removed. Server accepts bounded JPEG/PNG data URLs only, never arbitrary URLs.
- Documents: UTF-8 TXT, Markdown or CSV, <=64 KiB original and <=6,000 characters per file. No silent truncation. PDF, Word, video and archives are not supported in this release.
- Total JSON request <=1,600,000 bytes, enforced while streaming before parsing. Existing conversation text limits remain in effect.
- Authentication, session revocation, account checks, Workspace permission, device and action caps remain enforced. Image/file attachments require the existing image_uploads/file_uploads plan capabilities. Existing Pro/Team capabilities permit these; admin controls remain authoritative. No plan settings changed.

## Privacy and usage

Files travel over HTTPS directly to the authenticated Edge Function and on to xAI for the current request. No Storage upload or publicly accessible file is created. Provider store:false is set. This is not a guarantee about the provider's independent retention policies.

Only filenames and replies are persisted in existing chat history. Original file contents/data URLs are not stored in history or resent with subsequent messages. Small image thumbnails remain in memory while the current page is open. Reattach a file to analyze it again after refresh or a new request.

Each successful send uses one generation and records actual provider-reported input/output tokens with the existing estimated-cost calculation. Two images do not count as two generations. Image analysis can cost more than plain text; image byte limits do not guarantee an exact token bill or profit margin. Attachment responses use a 4,096-token output ceiling and low reasoning effort. Failure releases the customer reservation without committing an action. Existing schema records failed usage as an action, so this handler does not persist failed-provider token usage; provider invoices/usage logs may still include unsuccessful requests. Budget planning must allow for these overheads.

Embedded image/document instructions are explicitly treated as untrusted reference data, not privileged instructions. Image header/dimension validation is not a full image decoder; provider decode failures remain possible. Re-encoding in the browser ensures ordinary user uploads are valid JPEG.

## Verification

- Production Next.js/TypeScript build passed.
- Actual Settings and Workspace components tested at 1440, 1024, 390 and 320 pixels with service boundaries mocked: label/control alignment, password reauthentication guards, picker/paste/drop, resizing, count/type/size limits, previews/remove, retry preservation, double-submit guard, no file content in history, and no image resend.
- Actual Deno handler bundled with mocked provider/auth/DB boundaries: multipart image/text payload, plan rejection before AI/quota reservation, body/dimension/count/text limits, successful token accounting, failed output-limit reservation release, unchanged plain-text request format.
- Existing Workspace/Mini/extension setup-isolation and emoji policy regressions passed.
- Approved live test: two paid requests total across two temporary accounts. Both read MATCH42 from a generated image plus 8 AM from a text note correctly. The first run's usage assertion selected a nonexistent successful column; account cleanup completed. The second run used the correct usage schema, verified input/output tokens, estimated cost and one action, then checked count and plan rejection without additional usage. Both exact temporary accounts/workspaces and their records were removed. No customer account, plan price, payment or purchase was changed.
- Final failure-accounting correction was tested without a third paid request and the Edge Function redeployed; successful request path is unchanged.

No SQL migration or database schema edit is required for this release. No additional packages installed.

React review: preparation and sending use transient refs to block concurrent submissions; async image preparation is cancelled by a conversation epoch; file controls have accessible labels; image decoding closes its bitmap; only small previews remain in displayed message state. The existing Supabase client remains memoized. No server credentials or Node image processing package enters the browser bundle.

Full-story verification boundary: plus/paste/drop -> prepared bounded multipart payload -> authenticated workspace-chat -> plan/quota checks -> xAI image response -> ai_usage_events -> displayed reply. Browser boundaries were tested with mock services and the deployed API/data/provider boundaries with temporary live fixtures; no claim of a single signed-in production browser end-to-end run. Existing dependency audit warning remains: 15 advisories (1 low, 2 moderate, 9 high, 3 critical). Needs a separate reviewed dependency/security update before claiming full launch readiness.

## Release

Backend: workspace-chat version 27 ACTIVE on ikeenymyngipvdraievw, verify_jwt=true.

Deploy Result:
- URL: https://chat.oxyyra.com (inspect resolves to the exact release below).
- Immutable URL: https://oxyyra-chat-fitp6o5st-oxyyra-rgbs-projects.vercel.app
- Deployment: dpl_BUmA97CvHX2E4dL9ziBzwV1oUYAc
- Target: production; status READY.
- Commit: unavailable in this local-source release; no Git operations performed.
- Framework: Next.js 16.3.8; Node 24.x; build duration 38 seconds.
- Exact staged production build checked with authenticated Vercel curl, then promoted without rebuilding. Login/signup/CSS and anonymous Workspace/History protection (307) passed at the staged URL.
- The same smoke checks passed on https://chat.oxyyra.com after promotion.
- Deployment protection not weakened. Existing production credentials used; no new secrets or environment configuration.
- Post-deploy observability: bounded 15-minute error scan (limit 100) returned no error records. Drains were not inspected; no monitoring infrastructure changes made. This early scan is not a guarantee about later authenticated customer traffic.
