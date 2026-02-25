-- Applied via Supabase MCP: init_supabase_uuid_schema_with_rls + fix_set_updated_at_search_path

create extension if not exists pgcrypto;

create type public.account_type as enum ('ASET','LIABILITAS','EKUITAS','PENDAPATAN','BEBAN','KONTRA_ASET');
create type public.normal_balance as enum ('DEBIT','KREDIT');
create type public.entry_type as enum ('UMUM','PENYESUAIAN','PENUTUP');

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
  type public.account_type not null,
  normal_balance public.normal_balance not null,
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
  entry_type public.entry_type not null default 'UMUM',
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

create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user_profile();
