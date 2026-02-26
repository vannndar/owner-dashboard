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

## Latest Update (2026-02-25) - Phase 1 Branch Workspace
1. Branch workspace routing and navigation
- Added dedicated branch accounting routes:
  - `/businesses/[id]/branches/[branchId]/dashboard`
  - `/businesses/[id]/branches/[branchId]/transactions`
  - `/businesses/[id]/branches/[branchId]/journal-entries`
  - `/businesses/[id]/branches/[branchId]/chart-of-accounts`
  - `/businesses/[id]/branches/[branchId]/reports`
- Added branch workspace layout + local module navigation:
  - `src/app/(dashboard)/businesses/[id]/branches/[branchId]/layout.tsx`
  - `src/components/accounting/BranchWorkspaceHeader.tsx`
  - `src/components/accounting/BranchWorkspaceNav.tsx`
- Branch root route now redirects to workspace dashboard:
  - `src/app/(dashboard)/businesses/[id]/branches/[branchId]/page.tsx`

2. Sync-first + manual adjustments architecture
- Added journal entry source model (`SYNC` / `MANUAL`) and manual creator tracking.
- Added manual journal server action (branch-scoped):
  - `createManualJournalEntryAction` in `.../journal-entries/actions.ts`
- Added manual journal validation:
  - `src/lib/validation/manual-journal.ts`
- Manual UI posting is restricted to `PENYESUAIAN` and `PENUTUP`:
  - `src/components/accounting/ManualJournalEntryDialog.tsx`
- Sync journal endpoint now:
  - always writes `source='SYNC'`
  - only updates existing sync-origin entries
  - returns `409 MANUAL_ENTRY_CONFLICT` for reference collisions against manual-origin entries

3. New derived accounting views
- Added branch workspace shared loaders/services:
  - `src/lib/accounting/branch-workspace.ts`
- Added derived transactions read-model from journal UMUM:
  - `src/lib/accounting/transactions.ts`
  - `src/components/accounting/TransactionsTable.tsx`
- Added reports workspace with period switching and exports:
  - `src/app/(dashboard)/businesses/[id]/branches/[branchId]/reports/page.tsx`
  - `src/components/accounting/ReportExportButtons.tsx`

4. Quality and verification
- Added tests:
  - `src/lib/validation/manual-journal.test.ts`
  - `src/lib/accounting/transactions.test.ts`
  - `src/lib/accounting/sync-policy.test.ts`
- Existing tests retained.
- Verification after implementation:
  - `npm run lint` passed
  - `npm run test` passed (15 tests)
  - `npm run build` passed

## Fix Update (2026-02-25) - Workspace Table and Feature Parity
1. Restored accounting feature parity
- Added dedicated Buku Besar route:
  - `/businesses/[id]/branches/[branchId]/ledger`
- Added branch workspace nav item for Buku Besar.
- Revalidation paths updated to include `/ledger` across sync + server actions.

2. Fixed dynamic table row rendering
- Branch workspace layout now uses full viewport height with `min-h-0` containers so table bodies get correct remaining height.
- Updated table pages (`transactions`, `journal-entries`, `chart-of-accounts`, `reports`) to flex/full-height structure.
- Fixed dynamic pagination config where header height was subtracted twice for body-only containers (`headerHeight: 0`).

3. Journal rule safeguard
- Accounting flow still keeps journal as source of truth.
- No removal of journal semantics from `journal.md`; manual posting remains limited to adjustment/closing entries.

## UI Hotfix (2026-02-25) - Scroll and Report Visibility
1. Removed fixed branch workspace viewport class that caused bottom gap and clipped content.
2. Enabled normal vertical scrolling on branch dashboard and reports pages.
3. Updated dynamic pagination to use viewport fallback so row count no longer collapses to a single row when container height is constrained.
4. Kept all accounting views aligned with journal-driven semantics (journal remains source of truth).

## UI Hotfix (2026-02-25) - No Scroll Mode
1. Branch workspace switched to non-scroll page structure (`h-full`, `overflow-hidden`) to avoid page-level scrolling.
2. Reports page condensed (removed KPI row) so selected report is directly visible.
3. Reworked report tables to pagination-first (no table scroll):
   - `IncomeStatementView` now paginated by dynamic visible rows.
   - `BalanceSheetView` now paginated by dynamic visible rows.
   - `TrialBalanceTable` switched from fixed page size + table scroll to dynamic pagination without table scroll.
4. Dashboard tightened to non-scroll layout with bounded recent activity list.

## UI Hotfix (2026-02-26) - Pagination-First for Transactions, Journal, Ledger
1. Removed extra top sections from branch `journal-entries` and `ledger` pages so table/card components control layout height directly.
2. Moved journal summary/action controls into table header slot:
- `Sync`/`Manual` badges and `New Manual Entry` action now render inside `JournalTable` via `JournalEntriesPanel` props.
3. Kept `transactions`, `journal`, and `ledger` pages in full-height non-scroll wrappers (`h-full min-h-0 overflow-hidden`) so page-level scroll is avoided.
4. Updated branch workspace layout to fixed viewport workspace container with `overflow-hidden` and `min-h-0` child content, improving consistent dynamic row pagination behavior.

Verification:
- `npm run lint` passed
- `npm run test` passed (15 tests)
- `npm run build` passed
