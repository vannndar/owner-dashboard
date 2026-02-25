# Database Documentation (Supabase Production)

## Status
- Date: 2026-02-25
- Database: Supabase Postgres
- Auth: Supabase Auth (`auth.users`)
- Legacy source for cutover: `app/prisma/dev.db`
- Migration style: single cutover window with UUID remap

## Entity Map (Required Tables)
1. `auth.users` (managed by Supabase Auth)
2. `public.profiles`
3. `public.businesses`
4. `public.branches`
5. `public.accounts`
6. `public.journal_entries`
7. `public.journal_lines`

## Canonical SQL Schema
```sql
create extension if not exists pgcrypto;

create type account_type as enum ('ASET','LIABILITAS','EKUITAS','PENDAPATAN','BEBAN','KONTRA_ASET');
create type normal_balance as enum ('DEBIT','KREDIT');
create type entry_type as enum ('UMUM','PENYESUAIAN','PENUTUP');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  type text not null,
  logo text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  address text,
  api_key_hash text not null unique,
  api_key_last4 text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  code text not null,
  name text not null,
  type account_type not null,
  normal_balance normal_balance not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(branch_id, code)
);

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  entry_date date not null,
  reference_no text not null,
  entry_type entry_type not null default 'UMUM',
  description text,
  synced_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(branch_id, reference_no, entry_date)
);

create table public.journal_lines (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.journal_entries(id) on delete cascade,
  account_code text not null,
  account_name text not null,
  ref text,
  debit numeric(18,2) not null default 0 check (debit >= 0),
  credit numeric(18,2) not null default 0 check (credit >= 0)
);

create index idx_businesses_owner_id on public.businesses(owner_id);
create index idx_branches_business_id on public.branches(business_id);
create index idx_accounts_branch_id on public.accounts(branch_id);
create index idx_journal_entries_branch_date on public.journal_entries(branch_id, entry_date);
create index idx_journal_lines_entry_id on public.journal_lines(entry_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger trg_businesses_updated_at before update on public.businesses
for each row execute function public.set_updated_at();
create trigger trg_branches_updated_at before update on public.branches
for each row execute function public.set_updated_at();
create trigger trg_accounts_updated_at before update on public.accounts
for each row execute function public.set_updated_at();
create trigger trg_journal_entries_updated_at before update on public.journal_entries
for each row execute function public.set_updated_at();
```

## RLS Policies
```sql
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.branches enable row level security;
alter table public.accounts enable row level security;
alter table public.journal_entries enable row level security;
alter table public.journal_lines enable row level security;

create policy "profiles_select_own" on public.profiles
for select using (id = auth.uid());

create policy "profiles_update_own" on public.profiles
for update using (id = auth.uid()) with check (id = auth.uid());

create policy "businesses_owner_all" on public.businesses
for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "branches_owner_all" on public.branches
for all using (
  exists (
    select 1 from public.businesses b
    where b.id = business_id and b.owner_id = auth.uid()
  )
) with check (
  exists (
    select 1 from public.businesses b
    where b.id = business_id and b.owner_id = auth.uid()
  )
);

create policy "accounts_owner_all" on public.accounts
for all using (
  exists (
    select 1
    from public.branches br
    join public.businesses b on b.id = br.business_id
    where br.id = branch_id and b.owner_id = auth.uid()
  )
) with check (
  exists (
    select 1
    from public.branches br
    join public.businesses b on b.id = br.business_id
    where br.id = branch_id and b.owner_id = auth.uid()
  )
);

create policy "journal_entries_owner_all" on public.journal_entries
for all using (
  exists (
    select 1
    from public.branches br
    join public.businesses b on b.id = br.business_id
    where br.id = branch_id and b.owner_id = auth.uid()
  )
) with check (
  exists (
    select 1
    from public.branches br
    join public.businesses b on b.id = br.business_id
    where br.id = branch_id and b.owner_id = auth.uid()
  )
);

create policy "journal_lines_owner_all" on public.journal_lines
for all using (
  exists (
    select 1
    from public.journal_entries je
    join public.branches br on br.id = je.branch_id
    join public.businesses b on b.id = br.business_id
    where je.id = entry_id and b.owner_id = auth.uid()
  )
) with check (
  exists (
    select 1
    from public.journal_entries je
    join public.branches br on br.id = je.branch_id
    join public.businesses b on b.id = br.business_id
    where je.id = entry_id and b.owner_id = auth.uid()
  )
);
```

## Compatibility Matrix (Prisma/SQLite -> Supabase/Postgres)
- `String(cuid)` -> `uuid`
- `DateTime` -> `timestamptz`
- `JournalEntry.date` -> `journal_entries.entry_date` (`date`)
- `Float` (`debit`, `credit`) -> `numeric(18,2)`
- String domain values -> native enums (`account_type`, `normal_balance`, `entry_type`)
- `Session` table removed (Supabase Auth JWT/session)

## Query Contracts Used by App
- Dashboard owner businesses:
```sql
select id, name, type from public.businesses
where owner_id = auth.uid() and is_active = true
order by created_at asc;
```
- Branch lookup for sync by API key hash:
```sql
select id, is_active from public.branches
where api_key_hash = :sha256_key limit 1;
```
- Idempotent journal uniqueness:
```sql
select id from public.journal_entries
where branch_id = :branch_id and reference_no = :reference_no and entry_date = :entry_date;
```

## Migration & Cutover Commands
- Apply schema: already applied via Supabase MCP migration `init_supabase_uuid_schema_with_rls`
- Security hardening migration: `fix_set_updated_at_search_path`
- Data migration script:
```bash
cd app
npm run migrate:sqlite-to-supabase
```
Required env:
- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SYNC_API_KEY_PEPPER` (recommended)
- optional `SQLITE_PATH` (default `./prisma/dev.db`)

## Operational Rules
1. API keys are stored hashed (`api_key_hash`) and only last-4 are readable.
2. All owner-scoped data access must pass RLS (`auth.uid()`).
3. Accounting amounts are persisted in `numeric(18,2)` only.
4. New schema changes must be applied via Supabase migration and reflected in this file.

