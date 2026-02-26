# Database Documentation (Supabase Production)

## Status
- Date: 2026-02-25
- Database: Supabase Postgres
- Auth: Supabase Auth (`auth.users`)
- Migration style: additive migrations, UUID-based schema

## Journal Source Extension (Phase 1)
1. New enum
- `public.entry_source`:
  - `SYNC`
  - `MANUAL`

2. `public.journal_entries` additions
- `source public.entry_source not null default 'SYNC'`
- `created_by_user_id uuid null` (FK -> `public.profiles.id`, `on delete set null`)

3. Integrity constraints
- `journal_entries_manual_requires_creator`
  - rule: if `source = 'MANUAL'`, then `created_by_user_id` must not be null

4. Indexes
- `idx_journal_entries_source`
- `idx_journal_entries_created_by_user_id`

## Core Tables
1. `public.profiles`
2. `public.businesses`
3. `public.branches`
4. `public.accounts`
5. `public.journal_entries`
6. `public.journal_lines`

## New Phase-2 Foundation Tables
1. `public.daily_branch_metrics`
- Purpose: pre-aggregated daily reporting metrics for dashboard/business summary
- Key fields:
  - `branch_id uuid` (FK -> `branches.id`)
  - `metric_date date`
  - `revenue numeric(18,2)`
  - `expense numeric(18,2)`
  - `net_income numeric(18,2)`
  - `entries_count integer`
- Constraints:
  - `unique(branch_id, metric_date)`
- Indexes:
  - `(branch_id, metric_date)`
  - `(metric_date)`

2. `public.sync_rate_limits`
- Purpose: persistent rate-limit counters for sync endpoints
- Key fields:
  - `key text`
  - `window_start timestamptz`
  - `count integer`
- Constraints:
  - `primary key (key, window_start)`

3. `public.audit_logs`
- Purpose: operational audit trail (key rotation + sync events)
- Key fields:
  - `actor_user_id uuid nullable` (FK -> `profiles.id`)
  - `branch_id uuid nullable` (FK -> `branches.id`)
  - `event_type text`
  - `payload jsonb`
  - `created_at timestamptz`
- Indexes:
  - `(actor_user_id, created_at desc)`
  - `(branch_id, created_at desc)`

## RLS Notes
- Existing owner-scoped RLS remains for core accounting tables.
- New RLS policies:
  - `daily_branch_metrics_owner_select` (owner can read own branch metrics)
  - `audit_logs_owner_select` (owner can read own events/branch events)
- `sync_rate_limits` is intended for service-role writes/reads by sync backend logic.
- No new RLS policy was required for `journal_entries` source extension (existing owner policy still applies).

## Query Contracts Used by App
1. Owner dashboard summary (active businesses):
```sql
select id, name, type
from public.businesses
where owner_id = auth.uid() and is_active = true
order by created_at asc;
```

2. Dashboard/business aggregate metrics:
```sql
select branch_id, metric_date, revenue, expense, net_income, entries_count
from public.daily_branch_metrics
where branch_id in (:branch_ids)
  and metric_date between :from_date and :to_date;
```

3. Branch lookup for sync by API key hash:
```sql
select id, business_id, is_active
from public.branches
where api_key_hash = :sha256_key
limit 1;
```

4. Idempotent journal uniqueness:
```sql
select id
from public.journal_entries
where branch_id = :branch_id
  and reference_no = :reference_no
  and entry_date = :entry_date;
```

5. Sync/manual conflict guard:
```sql
select id, source
from public.journal_entries
where branch_id = :branch_id
  and reference_no = :reference_no
  and entry_date = :entry_date
limit 1;
```
- Application rule:
  - if `source = 'MANUAL'`, sync update is rejected with conflict (`409`).
  - if `source = 'SYNC'`, sync upsert can update the row.

## Migration Files
1. Initial schema + RLS:
- `app/supabase/migrations/20260225_init_supabase_uuid_schema_with_rls.sql`

2. Reporting + ops foundation:
- `app/supabase/migrations/20260226_add_reporting_metrics_and_ops_tables.sql`

3. Journal source + manual creator tracking:
- `app/supabase/migrations/20260227_add_journal_entry_source_and_creator.sql`

## Cutover Status
- SQLite/Prisma local artifacts have been removed.
- Supabase is now the single source of truth for application data.

## Operational Rules
1. API keys remain hashed in storage (`api_key_hash`) and only `api_key_last4` is displayable.
2. Sync endpoint contracts remain backward-compatible.
3. Accounting amounts are persisted as `numeric(18,2)`.
4. Any further schema change must be added via migration and reflected in this file.
