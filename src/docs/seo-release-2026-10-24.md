# Oxyyra Chat search-readiness release — 24 October 2026

## What changed

- Public page metadata for the homepage, pricing, how-it-works, downloads and privacy: unique titles/descriptions, canonical HTTPS chat-subdomain URLs, indexing directives, Open Graph and Twitter information.
- Default `noindex, nofollow` for account/app routes; public pages explicitly opt in. Authentication remains the access-control boundary, not robots rules.
- A five-URL sitemap containing only public information pages; no account IDs, conversations or invented modification dates.
- Robots rules point to the sitemap and avoid private application, API and binary-download routes. Login/signup remain crawlable so their noindex directives can be read.
- Public exact-path crawler exceptions for `/robots.txt`, `/sitemap.xml` and `/opengraph-image`, before session lookup. Similar path prefixes do not bypass login.
- Homepage-only WebSite/Organization JSON-LD names the site Oxyyra Chat, with Oxyyra and Chat Oxyyra alternatives. No invented reviews, ratings, social profiles or search endpoints.
- Code-generated, static 1200×630 social image using the existing Oxyyra mark; no external image/font dependency or new package.

Before this release, live `/robots.txt` and `/sitemap.xml` returned 307 redirects to login. The change does not alter pricing, checkout, email, support records, customer accounts, chat readers or native apps.

## Checks

- `node scripts/test-seo.mjs --unit` passed: metadata, canonical origins, sitemap allowlist, brand schema, exact crawler route handling and private-route login protection.
- `node scripts/test-pricing-auth-intent.mjs` passed: selected-plan login/signup/Google completion and age rules, confirmation redirects, safe navigation and unauthenticated billing protection. Auth mocked; no accounts created.
- Dashboard TypeScript check passed.
- Production comparison against dpl_5LjoiunDipagvBC9Ftm4Ce1JAogA found only the 11 reviewed SEO files.
- Deployment privacy guard passed; secrets, backups and QA artifacts remain excluded.
- Final staged production build completed READY, Next.js 16.3.8, build output 13s. An earlier staged check caught a missing inherited social preview on child pages; explicit images were added to all five public-page metadata records before release.
- Exact staged website source, shared packages, downloads and configuration match tested local inputs.
- `test-seo.mjs --verify` passed against the final protected staged deployment and the live custom domain: all five public pages, canonical URL normalization, brand schema, robots metadata, social preview URLs, anonymous sitemap/robots/PNG access, login/signup noindex and protected Help/Admin/Workspace redirects.
- The live-domain checks additionally require absence of an HTTP noindex header on public pages. Protected staged deployments intentionally have Vercel's noindex header.
- Visually inspected the generated social PNG: existing Oxyyra mark, readable text, no clipping; 1200×630 dimensions verified.

## Deployment

- URL: https://chat.oxyyra.com
- Exact deployment URL: https://oxyyra-chat-reguqw7l3-oxyyra-rgbs-projects.vercel.app
- Deployment: dpl_2PP6J4JwZJCksRSYnmNyNqxLAQkz
- Target: production
- Status: READY / promoted; live crawler checks passed
- Commit: local working-tree source, no recorded Git commit
- Framework: Next.js 16.3.8
- Build duration: 13s

### Post-deploy observability

- Error scan: zero error entries in the bounded last-10-minute Vercel scan.
- Drains: not inspected or changed by this release.
- Monitoring: immediate source/HTTP/error-log verification completed; no recurring monitoring was added.

## Search Console handoff

The user already added oxyyra.com to Search Console. A Domain property `oxyyra.com` covers chat.oxyyra.com. A URL-prefix property `https://oxyyra.com/` does not; add `https://chat.oxyyra.com/` in that case.

After production verification:

1. In the correct property, open Sitemaps and submit `https://chat.oxyyra.com/sitemap.xml`.
2. Inspect `https://chat.oxyyra.com/` and request indexing. Important public pages can also be inspected individually.
3. Monitor Pages/Indexing and search performance. Do not repeatedly request indexing expecting immediate results.

No Search Console property, DNS setting or indexing submission was changed by this code release. Being crawlable and submitting a sitemap do not guarantee indexing, ranking or an exact search-result title. Google says crawling may take days to weeks.

References:
- https://support.google.com/webmasters/answer/34592
- https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl
- https://developers.google.com/search/docs/appearance/site-names
