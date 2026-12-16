# Public homepage, pricing and how-it-works release

## Deploy result

- URL: https://chat.oxyyra.com
- Pricing: https://chat.oxyyra.com/pricing
- Guide: https://chat.oxyyra.com/how-it-works
- Target/status: production / READY.
- Deployment: dpl_9DZ3NYLE5VaBUYok3GfkU2LoNqRr.
- Framework: Next.js 16.3.8; inspected build duration: 49 seconds.
- Source: reviewed local snapshot with exact staged input hashes. This checkout
  does not provide usable Git commit provenance; no commit hash is invented.
- Previous production: dpl_38Nch9mmCVMrPUCkc1QqCWpb4TF9.

## Changes

- Public homepage no longer renders the pricing cards or loads their catalogue
  in its server route. Pricing is reached from the header and View pricing CTA.
- New /pricing reuses the existing public catalogue and shared subscription cards.
  USD remains the initial display currency; KES charges, amounts, allowances and
  selected-plan sign-in/Billing handoff are unchanged. Failure has a retry link.
- New /how-it-works explains Workspace versus extension, optional AI Plugins,
  Chrome/Brave unpacked beta setup and account connection, eight loaded context
  messages, experimental reader limits, manual/automatic generation, reviewing
  drafts, the shared five-generation trial and current platform availability.
- Shared header/footer links connect the public pages. Header links keep their
  neutral background; mobile navigation supports Escape and correct focus return.
- The dark extension chapter uses a one-time soft upward/scale/blur reveal with
  a transitioning black gradient. No continuous scroll handler or new animation
  dependency. Reduced motion, Pause motion, keyboard focus, unsupported observers
  and server-rendered/no-JS visibility have safe fallbacks.
- Only exact /pricing and /how-it-works paths were added to the public allowlist.
  Private pages/APIs, fresh-session/registration checks and checkout protections
  remain. Automatic plan popups do not cover these informational pages.
- No database/schema/edge deployment, plan price, AI default/example, generation
  rule, payment provider setting, native installer or extension ZIP was changed.

## Verification

- Dashboard typecheck and production build passed; staged production build READY.
- test-public-pages.mjs: actual components at 1440/1024/390/320px, separate pricing,
  existing plan intents/currencies, setup guide/details, mobile keyboard menu,
  once-only extension reveal, reduced motion, empty-catalogue retry, no overflow.
- test-pricing-auth-intent.mjs: existing sign-in/sign-up/confirmation return paths,
  both public routes, protected Workspace/Admin/API and lookalike-path rejection.
- Read-only anonymous public catalogue query still returned three monthly plans.
- Narrow source allowlist confirmed only 12 reviewed website inputs differ.
  Upload dry check excluded environment files, auth state, QA and artifact backups.
- Exact staged website-source/download/configuration hashes matched local source.
- Protected staged GET checks passed for homepage, both new routes, live catalogue
  and selected Pro/KES login redirect. Tests used the encoded plan-link contract.
- verify-public-pages-live.mjs passed on the public domain at 1440/390/320px:
  no home pricing cards, retained 36-image hero, neutral menu backgrounds, visible
  extension entrance, real plan cards/currencies, chosen-plan login, readable guide
  and native install details, no overflow or browser exceptions. All POSTs blocked;
  no account creation, paid AI calls or checkout submissions.
- Existing extension download/feed public hash verification remains unchanged.

## Post-deploy observability and limits

- Bounded runtime error scan: last 10 minutes, maximum 20 error entries; none returned.
- No full security/dependency audit or external log-drain audit was requested.
- Build reports the same 16 pre-existing dependency advisories. No versions were
  changed and no forced audit fixes or unrelated permission changes were made.
- The older home-pricing tests describe the previous inline-home design; the new
  public-page fixtures and live tests cover this replacement flow. Private checkout
  behavior was preserved and its existing auth-intent tests passed.
