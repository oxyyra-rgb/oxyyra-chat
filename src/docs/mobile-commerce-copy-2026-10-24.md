# Mobile extension, pricing and checkout copy — 24 October 2026

## Delivered

- Shorter browser-extension introduction, benefits and update notice on Download and the homepage. Installation remains an expandable three-step guide; the experimental Flexible reader warning sits inside it. Desktop beta, unpacked installation, eight-message context limit, user review/send and Firefox coming-soon status remain clear.
- Public pricing now starts with “Find your plan.” Currency/renewal essentials stay visible; detailed conversion, usage and offer explanations expand on demand. Five free generations remain one lifetime account allowance shared across all tools.
- Shared Billing/dialog/checkout cards have shorter seat, usage, device and extra-seat labels, a compact Popular badge and less empty space on phones. Feature strings, prices, allowances and daily/monthly entitlements are unchanged.
- Shorter Billing/upgrade descriptions and signed-checkout introduction/trust lines. Exact verified KES amount, account, renewal disclosure, terms/refunds and payment CTA remain. No payment-provider or checkout-handler changes.
- Mobile text stays readable, buttons retain touch-friendly sizing and native details remain keyboard accessible. No new dependencies, client effects, requests or hidden mobile-only legal content.

## Checks

- Dashboard and Pay TypeScript checks passed.
- Actual public-page components exercised with dummy public catalogue data at 320, 390, 1024 and 1440px: no horizontal overflow; pricing currency and selected-plan login links unchanged; installation expansion, Brave URL and download, Firefox disabled state and usage disclosure expansion passed. Existing homepage entrance, navigation and reduced-motion checks passed.
- Actual server checkout rendered with mocked signed session/quote: 320/390/1440px fit, sticky header, actual quoted KES amount, complete features/device limit, renewal and invalid-session fallback passed. Phone screenshots reviewed.
- Mocked commerce/payment tests passed: changed-price, revoked-session and reset checks, currency/minor units, signed-session tamper/expiry, provider-channel and webhook-signature checks. No real checkout, payment, account, AI, mailbox or permissions used.
- Dashboard baseline `dpl_3k6jvdF9jeY99w95EnDLHeyQ131f`: only nine reviewed presentation inputs differ. Privacy exclusions passed; staged exact-source check passed.
- Pay baseline `dpl_AB2PVKEYd5M4tVZtMkR1CEXFP7wf`: isolated release artifact retains its deployed lockfile and shared barrel, and all existing application/payment inputs except the four reviewed UI files. Unrelated current shared streaming exports were not included. Local working files were not reset. Exact staged artifact comparison passed.
- Staged and live anonymous GET checks passed for homepage, pricing, Download, invalid checkout and Pay health. Both existing extension ZIP URLs retain their tested 0.1.16 SHA-256. No extension build/update needed.

## Deploy results

| | Main website | Checkout |
| --- | --- | --- |
| URL | https://chat.oxyyra.com | https://pay.oxyyra.com |
| Target | production | production |
| Status | READY / promoted | READY / promoted |
| Deployment | dpl_2uVEDwz5ot1fGFAXsCXFzx1T6PPY | dpl_EwvjoacZXSFXrUuUY64PKU2bJW4X |
| Exact URL | https://oxyyra-chat-gwdhply17-oxyyra-rgbs-projects.vercel.app | https://oxyyra-lb0osksfb-oxyyra-rgbs-projects.vercel.app |
| Commit | local working-tree release | isolated local working-tree artifact |
| Framework | Next.js 16.3.8 | Next.js 16.3.8 |
| Build duration | 18s | 10s |

### Post-deploy observability

- Error scans: zero returned error entries for either exact deployment in bounded last-10-minute Vercel scans.
- Drains: not inspected or modified. No recurring monitor created; immediate HTTP/source/browser checks only.
- Existing dependency-audit warnings were reported by both builds. No automatic or forced dependency upgrades were attempted in this presentation-only release.
- The legacy Pay marketing homepage is unchanged from its live baseline; this release updates the signed subscription checkout, not that separate static catalogue.
