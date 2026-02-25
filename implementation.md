# Implementation Progress

## Current Architecture (2026-02-25)
- Framework: Next.js App Router + TypeScript
- Database: Supabase Postgres (UUID + RLS)
- Auth: Supabase Auth
- Styling/UI: Tailwind + shadcn
- Accounting engine: TypeScript reports in `src/lib/accounting/*`

## Delivered This Cycle (Quick-Win Dashboard Phase)
1. Stability and trust fixes
- Replaced deprecated `middleware` with Next.js 16 `proxy` (`src/proxy.ts`)
- Removed mojibake/corrupted UI text on dashboard/business/branch/settings pages
- Standardized separators and masked API key display (`********last4`)
- Added loading states:
  - `src/app/(dashboard)/dashboard/loading.tsx`
  - `src/app/(dashboard)/businesses/[id]/loading.tsx`
  - `src/app/(dashboard)/businesses/[id]/branches/[branchId]/loading.tsx`

2. Dashboard analytics upgrade
- Added shared metrics primitives:
  - `src/lib/dashboard/metrics.ts`
  - `PeriodKey`, `KpiDelta`, `TrendPoint`, period range helpers
- Refactored `/dashboard`:
  - Period switcher (`this_month`, `last_3_months`, `last_6_months`, `year_to_date`)
  - 6-month trend chart for revenue/expense/net income
  - KPI delta hints vs previous period
  - Top branch contribution panel
- Added cached owner summary (`unstable_cache`, revalidate 120s)

3. UX improvements for accounting views
- Sticky tab/action rail + report export actions in branch accounting tabs
- Added CSV/PDF export helpers:
  - `src/lib/accounting/export.ts`
- Journal table upgrades:
  - Inline search
  - Accessible sortable headers (`aria-sort`, keyboard-focusable sort buttons)
- Date filter quick actions:
  - Hari Ini, Bulan Ini, Tahun Ini
- Chart of Accounts inline search

4. Feature upgrades (input/settings/output)
- Internal create flows moved to server actions:
  - `createBusinessAction`
  - `createBranchAction`
  - File: `src/app/(dashboard)/businesses/actions.ts`
- Settings API key rotation UI added:
  - `src/components/settings/RotateApiKeyDialog.tsx`
  - `rotateBranchApiKeyAction` in `src/app/(dashboard)/settings/actions.ts`
- Existing API routes kept backward-compatible
- Added typed validation layer:
  - `src/lib/validation/business.ts`

5. Reporting/data groundwork (phase 2 foundation)
- Added daily aggregate + operations schema migration:
  - `app/supabase/migrations/20260226_add_reporting_metrics_and_ops_tables.sql`
  - New tables: `daily_branch_metrics`, `sync_rate_limits`, `audit_logs`
- Added daily metrics read/rebuild utilities:
  - `src/lib/accounting/daily-metrics.ts`
- Dashboard and business summary now prefer `daily_branch_metrics`, with raw-data fallback
- Sync journal endpoint now rebuilds daily metrics for affected dates
- Historical SQLite -> Supabase cutover script has been retired after migration completion
- Rate limiting moved to persistent Supabase-backed strategy with in-memory fallback
- Added basic audit logging helper:
  - `src/lib/security/audit-log.ts`

6. Dependency cleanup
- Removed unused runtime packages:
  - `date-fns`
  - `xlsx`
- Removed SQLite/Prisma cutover artifacts after Supabase migration completion:
  - `better-sqlite3` dependency
  - `migrate:sqlite-to-supabase` npm script
  - `app/scripts/migrate-sqlite-to-supabase.mjs`
  - `app/prisma/` local database artifacts
- Verified after cleanup:
  - `npm run lint` passed
  - `npm run test` passed (7 tests)
  - `npm run build` passed

## Tests and Quality
- Added unit tests:
  - `src/lib/dashboard/metrics.test.ts`
  - `src/lib/validation/business.test.ts`
- Added test runner:
  - `npm run test` (`tsx --test src/**/*.test.ts`)
- Verification on this cycle:
  - `npm run lint` passed
  - `npm run test` passed (7 tests)
  - `npm run build` passed

## Ops Notes
1. Apply the new Supabase migration before relying on aggregate metrics/rate-limit/audit tables:
- `app/supabase/migrations/20260226_add_reporting_metrics_and_ops_tables.sql`

## Notes
- `journal.md` remains source reference for accounting semantics.
- External sync contracts are unchanged:
  - `POST /api/v1/sync/journal`
  - `POST /api/v1/sync/accounts`
