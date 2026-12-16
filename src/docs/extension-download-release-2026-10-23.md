# Extension download release — 23 October 2026

- Production: https://chat.oxyyra.com/download
- Extension: 0.1.11
- Versioned ZIP: https://chat.oxyyra.com/downloads/oxyyra-chat-extension-0.1.11.zip
- Existing beta ZIP link updated to the same package; old 0.1.8 versioned ZIP retained.
- Installation/context guide: https://chat.oxyyra.com/downloads/oxyyra-extension-start-here.txt
- SHA-256: `8d85902dda7b6214b25b50db1d6530a0d3f173d0923204ea7505ab9db63d0ce0`

## Deployment

- Project/team verified: `oxyyra-rgbs-projects/oxyyra-chat`.
- Root: `.`; framework: Next.js 16.3.8. Local source deployment, no Git commit created.
- Deployment: `dpl_4av237wb4aznbYkdttqBziNJgBCj`.
- Build: https://oxyyra-chat-76zp6t4vg-oxyyra-rgbs-projects.vercel.app
- Target: production; READY; staged with `--skip-domain`, verified, then promoted without rebuilding.
- Remote build output completed in 21 seconds. Dashboard typecheck and local production build passed.
- Previous production: `dpl_3h8wPjEYEcMMqp9TTRkjMd39jMoe`.

## Verification and scope

`scripts/verify-extension-download-release.mjs` compared production source to local inputs, verified the shared runtime was unchanged (only reviewed extension message types differ), inspected the dry-run upload, checked the staged page/guide/versioned ZIP/beta ZIP and exact source hashes, then anonymously fetched the public production page and both ZIP links. Both public ZIP SHA-256 values match the already-tested extension artifact. Existing homepage/admin sign-in gates also passed.

The download page now describes ChatTool and up to eight loaded context turns with an expandable preview. Internal environment templates and all artifact/backup folders are excluded from uploads; download copies live in `apps/dashboard/public/downloads/`. No saved defaults, examples, database migrations, payments, credentials, model settings, Android builds, or Windows Mini download were changed.

The Vercel build reported 16 dependency advisories (1 low, 2 moderate, 9 high, 4 critical). Dependencies were not upgraded or force-fixed as part of this download-only release. Separate dependency/security remediation remains outside this task.
