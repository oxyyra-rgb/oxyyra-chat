# Google ownership verification file — 24 October 2026

Published the user-supplied `googleef3e4c296535e251.html` unchanged as a static public asset. It contains the exact 53-byte Google verification response, without an added newline. Only that exact filename is excluded from session middleware; private paths and other HTML paths retain their previous handling.

## Deploy result

- URL: https://chat.oxyyra.com/googleef3e4c296535e251.html
- Target: production
- Status: READY / promoted
- Deployment: dpl_9MVbR6FHo3ZuX4uM73kzarduuzV8
- Exact deployment URL: https://oxyyra-chat-3grmfgm75-oxyyra-rgbs-projects.vercel.app
- Commit: local working-tree release; no recorded Git commit
- Framework: Next.js 16.3.8
- Build duration: 14s

## Verification

- Next.js matcher utility confirmed the exact public filename bypasses middleware, while admin, workspace, support, settings, billing, API and similar verification-file paths still match session handling.
- Dashboard TypeScript check passed.
- Compared against dpl_2PP6J4JwZJCksRSYnmNyNqxLAQkz: only the static verification asset and proxy matcher changed.
- Deployment privacy guard and exact staged-source check passed.
- Staged and live anonymous HTTP GETs returned 200, HTML content type, no redirect, and a body identical byte-for-byte to the uploaded original.
- No Search Console action, DNS change, account changes, payments, emails or customer-data operations performed. The user must click Verify in Search Console's HTML file method. Keep the file published for ongoing ownership verification.

## Post-deploy observability

- Error scan: zero entries in the bounded last-10-minute Vercel error-log scan.
- Drains: not inspected or changed.
- Monitoring: immediate deployment/file checks completed; no recurring monitor added.
