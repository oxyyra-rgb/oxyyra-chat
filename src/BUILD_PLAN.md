# Oxyyra Chat Build Plan

## Product language

- **User**: a person who subscribes to and uses the Oxyyra tool.
- **Client**: the project owner who commissioned Oxyyra and supplied the example
  conversations used to define the platform's response quality and style.
- The client's examples train one shared Oxyyra response approach. Users do not
  create separate client profiles or brand voices.

## Product guardrails

- A moderator must always review and manually send the final reply.
- The extension may insert text, but it must never click or trigger Send.
- Suggestions must remain tied to the active conversation.
- Hard moderation rules override style, strategy, examples, and learned edits.
- API keys and payment verification must stay on trusted backend services.
- The first release supports one real chat platform through an adapter.

## Phase 1 — Local interaction prototype

Goal: prove that the browser extension workflow is reliable before adding accounts,
payments, or paid AI calls.

Deliverables:

- Monorepo containing:
  - Next.js dashboard
  - WXT/React Chrome extension
  - Fake chat website
  - Shared TypeScript package
- Branded dashboard shell
- Chrome side panel
- Fake incoming-message detection
- Brief debounce window for consecutive customer messages
- Exactly three mock reply suggestions
- Manual and automatic monitoring modes
- Insert-into-reply-box action
- Conversation-switching protection
- Duplicate-message and re-render protection
- Pause and regenerate controls
- No automatic sending

User checkpoints:

- Load the unpacked extension in Chrome when instructed.
- Test the fake chat flow and confirm that it feels right.

No external accounts or paid services are needed in this phase.

## Phase 2 — Supabase foundation

Goal: add secure user identity, organisations, and access control.

Deliverables:

- Supabase project and environment configuration
- Registration, login, logout, and password reset
- Organisation and team membership model
- Platform-managed moderation rules
- Platform-managed response example storage and import
- Generated replies and moderator feedback history
- Row Level Security policies
- Account and stored-data deletion
- Extension authentication

User checkpoints:

- Create or select a Supabase account/project.
- Add environment values through local and hosted secret settings.
- Confirm how the client's conversation examples will be imported.

## Phase 3 — Grok and semantic retrieval

Goal: replace mock replies with securely generated suggestions based on the
client-supplied examples.

Deliverables:

- Supabase Edge Function for generation
- Server-only Grok API key
- Authentication, account status, and usage checks
- pgvector embeddings for approved examples
- Relevant-example retrieval
- Structured prompt assembly with rule precedence
- Exactly three reply suggestions
- Retry, timeout, validation, and error handling
- Selection, insertion, edit, rejection, and replacement tracking
- Review workflow before edited replies become approved examples

User checkpoints:

- Provide a Grok API account/key through secret settings, never in source code.
- Supply the client's initial guidelines and response examples.
- Review generated replies and approve the initial behavior.

## Phase 4 — Plans, usage, and Paystack

Goal: enforce configurable subscriptions and reply allowances.

Deliverables:

- Configurable plans, prices, limits, and feature entitlements
- Paystack checkout
- Server-side transaction verification
- Signed webhook processing with idempotency
- Subscription lifecycle and renewal handling
- Atomic usage metering
- Dashboard and extension subscription status
- Billing management screens

User checkpoints:

- Create or select a Paystack business account.
- Provide test credentials through secret settings.
- Decide plan names, prices, reply limits, and team limits.
- Complete test payments before live mode is enabled.

## Phase 5 — First real chat-platform adapter

Goal: support one production chat website without coupling its page structure to the
extension core.

Deliverables:

- Platform adapter interface
- Incoming-message and active-conversation extraction
- Reply-box insertion
- Platform-specific duplicate and re-render handling
- Supported-page detection and compatibility errors
- Regression fixtures and manual test checklist

User checkpoints:

- Choose the first chat website.
- Provide legitimate test access in the browser.
- Verify selectors and workflows after any platform UI changes.

## Phase 6 — Deployment and release hardening

Goal: deploy a secure beta at `chat.oxyyra.com`.

Deliverables:

- GitHub repository and protected secret handling
- Vercel deployment for the dashboard
- `chat.oxyyra.com` DNS connection without changing the WordPress root site
- Supabase production configuration
- Security review, rate limits, audit logging, and data retention
- Chrome extension production build and store-readiness checklist
- Monitoring, backups, privacy policy, and operational runbook

User checkpoints:

- Sign in to GitHub and Vercel when prompted.
- Add the DNS record supplied by Vercel at the domain provider.
- Confirm privacy, retention, and terms before public release.
- Create the Chrome Web Store developer account when the beta is stable.

## Immediate next milestone

Build Phase 1 locally. Do not connect Vercel, Supabase, Grok, or Paystack yet. The
phase is complete when a fake customer message produces three mock suggestions,
the selected suggestion inserts into the correct conversation, and the extension
cannot send it automatically.
