# Permanent AI usage exceptions

Enabled live for the existing confirmed accounts `morganwashialialex@gmail.com`
and `oxyyra@gmail.com`. The private database check binds the permission to each
existing Auth UUID and verified email, with active workspace membership and
administrator-controlled Auth metadata `oxyyra_unlimited_ai_access.enabled`.

The quota reservation endpoint admits these accounts regardless of plan allowance,
daily limits, monthly limits, or expiry of the earlier 25-action testing grant.
It creates normal reservations, so completed provider usage remains recorded.
Session revocation, suspension, required password resets, and incomplete Google
registration still apply. Existing device-limit exceptions remain enabled.

Other users continue through the unchanged `reserve_capped_ai_action` function.
The database migration is live; this fix requires no website or client update.
Provider token costs still accrue normally for these uncapped accounts.

Verification: `node --use-system-ca scripts/manage-unlimited-admin-ai.mjs --verify`
runs rollback-only cap, grant-expiry, identity and invalid-session checks.

The pending three-generation trial migration has been updated to retain this
permission in its balance and reservation functions. Recheck both accounts after
that separate rollout. Its UI should display the `unlimited` balance flag rather
than treating the numeric compatibility allowance as a purchased credit balance.
