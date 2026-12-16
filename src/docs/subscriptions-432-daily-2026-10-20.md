# Owner-confirmed 432/day subscription catalog

Implemented after the owner explicitly confirmed using KES 0.40 as the planning assumption and exactly 432/day. This supersedes the earlier pending pricing discussion in `example-emoji-plan-limits-2026-10-20.md`.

| Tier | KES/month | USD/month | Daily generations | Monthly generations | Maximum reply ideas |
| --- | ---: | ---: | ---: | ---: | ---: |
| Solo | 2,500 | 19.23 | 432 | 11,232 | 1 |
| Pro | 5,000 | 38.46 | 864 | 22,464 | 2 |
| Team | 12,500 | 96.15 | 2,160 shared | 56,160 shared | 3 |

Monthly allowances equal the daily allowance multiplied by 26. This is a monthly usage ceiling, not a ban on weekends or a requirement to select working days. Existing daily resets use Africa/Nairobi. Team retains three included seats, with pooled limits; additional-seat prices are unchanged.

One generation remains one action/credit regardless of the number of reply ideas. Workspace responses and Mini/extension generation share existing plan allowance accounting. Personal administrator usage overrides still apply. Expired subscriptions do not gain access from these changes.

KES 0.40 is an owner-selected business-planning assumption, **not a provider tariff, a token-spend cap, or a guarantee of profitability**. Actual provider-token accounting and estimated-cost calculations are not modified. Earlier measured costs and risk disclosures remain in the linked generation-policy document.

## Preserved

- Existing provider renewal plans, subscription price snapshots and renewal authorizations are unchanged. These catalog prices apply to future checkouts; no existing subscription-price migration or customer charge was made.
- Day pass and three-generation free trial are unchanged.
- AI examples, default setup, plugins, devices, seat pricing and access capabilities are unchanged.
- Admin plan revisions are incremented. Migration refuses stale versions/prices rather than overwriting a concurrent admin edit.

## Rollout and checks

- Immutable before-state backup: `artifacts/billing-backups/plans-before-432-2026-10-20.json` (excluded from future Vercel uploads).
- Migration: `supabase/migrations/20261020202650_scaled_432_daily_plans.sql`.
- Runner: `scripts/manage-scaled-daily-plans.mjs --backup | --test | --apply | --verify`.
- Rollback-only tests fill each tier's pending reservations to its daily cap, verify rejection at the cap, verify its 26-day monthly credit counter and successful unused allowance, and preserve real subscriptions/defaults/day/trial/overrides/payment counts.
- Migration applied live and recorded atomically. Post-install rollback tests passed.
- Billing and checkout read the catalog live. Refresh Billing/admin to see the new rates; no app or website build is required for the catalog change.
