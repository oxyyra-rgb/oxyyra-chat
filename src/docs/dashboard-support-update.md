# Dashboard and support update

The overview calls `dashboard_activity` as the signed-in user. Daily buckets and recent moderation activity are scoped to an active organization membership and existing RLS. Completed generations, distinct inserted generation IDs and workspace usage are separate series. Billing-period usage sums action units; repeated feedback cannot inflate acceptance above 100%. The screen refreshes every 30 seconds and reports errors instead of silently presenting an empty chart.

The white sidebar new-conversation shortcut is removed; the workspace header's new-chat action remains. Team invitations reuse the keyboard-accessible custom selector. Billing cards reserve equal badge/header space and use flexible feature lists to align bottom actions.

## Support

- Customer entry: Help & support → Create support request → View conversation.
- Admin entry: Admin dashboard → Support inbox → Open thread.
- Both parties can reply, mark closed and reopen. Closed requests cannot accept messages until reopened.
- `support_tickets.description` is the original request. Append-only `support_messages` holds replies and status events. Customers have SELECT-only access to their own messages; writes go through an owner-checked RPC. Admin replies additionally require a fresh verified admin identity and live PIN session.
- Admin inbox lists are paginated. Customer ticket lists are paginated and refreshed every 15 seconds. A selected customer thread refreshes every 15 seconds; admin requests do not background-poll and keep the three-minute inactivity lock.
- Thread responses currently load up to 1,000 chronological records. All records are retained in the database.

Migration: `20261005121915_dashboard_support_sessions.sql`, applied to the linked project and recorded in migration history. There are no blanket session policies or changes to billing.

Verification scripts:
- `verify-dashboard-support.sql`: rollback-only database fixtures, owner isolation, immutable messages, PIN gate, close/reopen, daily buckets and totals.
- `verify-dashboard-support-browser.mjs`: actual components with mocked private boundaries, chart values/ranges, responsive layout, custom dropdown, reply/status history.
- `verify-billing-workspace-browser.mjs`: aligned billing headings, quotas and buttons with uneven lists, currency behavior and removed sidebar shortcut.
- Existing admin browser/Edge tests retain PIN, idle timeout and client-controls coverage.

Forced all-device logout is not part of this deployment; the scoped session-revocation implementation is awaiting the user's explicit approval following the safety review.
