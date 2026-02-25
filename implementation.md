# Implementation Progress

## Current Architecture (2026-02-25)
- Framework: Next.js App Router + TypeScript
- Database: Supabase Postgres (UUID + RLS)
- Auth: Supabase Auth
- Styling/UI: Tailwind + shadcn
- Accounting engine: TypeScript reports in `src/lib/accounting/*`

## Completed Migration Work
1. Supabase schema deployed
- Tables: `profiles`, `businesses`, `branches`, `accounts`, `journal_entries`, `journal_lines`
- Enums: `account_type`, `normal_balance`, `entry_type`
- Indexes, FK constraints, `set_updated_at` trigger
- RLS enabled and owner-scoped policies applied
- Security lint fixed (`search_path` hardening)

2. Auth migration in app runtime
- Removed NextAuth credentials flow
- Added Supabase auth clients:
  - `src/lib/supabase/server.ts`
  - `src/lib/supabase/browser.ts`
  - `src/lib/supabase/admin.ts`
- Added auth helper `src/lib/server/auth.ts`
- Middleware switched to Supabase session checks
- Added reset password flow pages:
  - `/auth/forgot-password`
  - `/auth/reset-password`

3. Data layer migration in app runtime
- Replaced all Prisma queries with Supabase queries for:
  - `/dashboard`
  - `/businesses`
  - `/businesses/[id]`
  - `/businesses/[id]/branches/[branchId]`
  - `/settings`
- Replaced internal write routes:
  - `POST /api/businesses`
  - `POST /api/businesses/[id]/branches`

4. Secure API key model
- API key helpers:
  - `src/lib/security/api-key.ts`
- Store hash only (`api_key_hash`) + display last4
- New key rotation endpoint:
  - `POST /api/branches/[branchId]/rotate-key`
- Branch creation returns plaintext key once

5. External sync hardening
- Sync endpoints moved to service-role Supabase client
- Hashed key lookup + active branch validation
- Idempotent journal sync preserved
- Added in-memory rate limiting + structured logging

6. Prisma removal from runtime
- Removed Prisma/NextAuth source files from runtime path
- Removed Prisma/NextAuth dependencies from `package.json`
- Added migration utility dependency: `better-sqlite3`

7. Cutover migration tooling
- Added script: `app/scripts/migrate-sqlite-to-supabase.mjs`
- Added npm command:
```bash
npm run migrate:sqlite-to-supabase
```

## Pending Ops Checklist (Manual)
1. Set production env vars
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SYNC_API_KEY_PEPPER`

2. Run data cutover
- Freeze writes on old SQLite-backed deployment
- Run migration script from `app/`
- Validate row counts and key reports

3. Force password reset rollout
- Send reset instructions to migrated users
- Confirm users complete reset via `/auth/reset-password`

4. Post-cutover verification
- Smoke test pages and sync APIs
- Rotate existing branch API keys
- Re-run Supabase security advisor

## Execution Log (2026-02-25)
- Data migration from Prisma SQLite to Supabase has been executed successfully using:
```bash
cd app
npm run migrate:sqlite-to-supabase
```
- Result in Supabase:
  - `businesses`: 2 rows
  - `branches`: 2 rows
  - `accounts`: 14 rows
  - `journal_entries`: 64 rows
  - `journal_lines`: 128 rows
- Migrated accounting dataset is attached to:
  - Business: `Laundry Bersih`
  - Branch: `Cabang Utama`

## Notes
- `journal.md` remains source reference for accounting semantics.
- Amount precision now follows Postgres `numeric(18,2)`.
- API payload contracts for sync endpoints are kept backward-compatible.

