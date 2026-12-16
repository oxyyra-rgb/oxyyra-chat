# Shared admin default synchronization

All approved admins edit the same `platform_ai_defaults` row (`id = default`) through the existing PIN-protected, no-store `/api/admin` proxy and `admin-console` function. Individual account AI settings remain separate and were not changed.

Before this fix, the editor loaded on section entry and after its own saves, but did not check for another admin's later save while it remained open. The server already protected concurrent writes with revision checks. The fix is client-only; no SQL, Auth, function deployment or canonical content changes are required.

The default editor now checks on opening, every 10 seconds while visible, on window focus/visibility return, and immediately before saving. A clean editor adopts the complete saved setup. An editor with unsaved changes keeps its draft, announces a newer revision and disables saving until the admin deliberately loads the latest saved version. Replacing local draft fields requires confirmation and never writes to the server. Download JSON remains available to preserve a draft. Save-time checks fail closed on connection errors; server revision checks remain the final concurrency guard. The form is disabled during save preflight/mutation to prevent duplicate submission or losing edits entered during a save.

Polling uses the existing request helper: it stops on unmount/hidden pages and cannot bypass the three-minute idle/PIN lock. It does not create heartbeats or enroll/reset an admin PIN.

## Backup and verification

`scripts/backup-platform-ai-default.mjs` performs read-only database/Storage reads, preserves exclusive-write local copies of the canonical JSON, raw referenced Storage JSON and row metadata, and checks the revision again. Credentials stay in process memory and are never printed. Run with `node --use-system-ca scripts/backup-platform-ai-default.mjs` on this configured PC. Generated files in `artifacts/admin-default-backups/` are excluded from Git and Vercel uploads.

The pre-fix backup preserved revision 8, saved at `2026-10-10T16:25:43.891091+00:00`; its canonical setup and immutable `admin-config/defaults/c9358299-6090-43e9-a576-90cd34aac00a.json` were equal. The row was not modified.

`scripts/test-shared-admin-default.mjs` uses two isolated browser contexts and a shared mocked server to check complete JSON equality, refresh-on-focus, periodic refresh, draft preservation, cancel/confirm replacement, stale-save preflight and offline denial. It never touches real defaults, accounts or PINs. The existing `verify-admin-browser.mjs` covers admin navigation, four viewport sizes and idle locking. Live authenticated two-admin editing is not claimed by these mocked tests; do not overwrite the real default merely to test the UI.

## Deploy result

- URL: https://chat.oxyyra.com
- Exact deployment: https://oxyyra-chat-cc9puecs3-oxyyra-rgbs-projects.vercel.app
- ID: `dpl_3ksVCDxnKbB87XUbPtx7AsumsQib`
- Target/status: production / READY; promoted only after staged checks passed.
- Project/team: `oxyyra-chat` / `oxyyra-rgbs-projects` (linked project verified before deployment).
- Source: local workspace changes; no Git commit was created.
- Framework/build duration: Next.js 16.3.8 / 25 seconds reported by Vercel inspect.
- Dashboard typecheck, production build, two-browser synchronization tests, existing four-viewport admin tests, proxy security tests and admin-console unit tests passed.
- Exact staged deployment and live-domain smoke checks passed: homepage, admin-to-login gate, unauthenticated default read denied with HTTP 401. Production domain inspection resolved this exact deployment. Deployment protection remained enabled.
- Post-release canonical recheck still returned revision 8 with the same content hash, save timestamp, Storage path and matching raw JSON. No live default save or SQL mutation was performed.
- Deployment input inspection confirmed backup JSON files and local environment files were excluded; an empty backup-folder marker is not file content.

### Post-deploy observability and limits

- No error logs were returned by the exact deployment's 15-minute error scan.
- Drains/long-term monitoring were not assessed or changed by this fix.
- The Vercel build reported 15 existing dependency audit findings (1 low, 2 moderate, 9 high, 3 critical). No dependencies were changed; investigate these separately rather than applying a breaking automatic audit fix during this synchronization patch.
- Both real admin PIN sessions were not exercised automatically. Owners should refresh `/admin` once, unlock normally and open Default AI setup; future visible/focus checks run without a page refresh. Personal My AI configurations remain separate.
