create table if not exists public.daily_branch_metrics (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  metric_date date not null,
  revenue numeric(18,2) not null default 0,
  expense numeric(18,2) not null default 0,
  net_income numeric(18,2) not null default 0,
  entries_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(branch_id, metric_date)
);

create index if not exists idx_daily_branch_metrics_branch_date
  on public.daily_branch_metrics(branch_id, metric_date);
create index if not exists idx_daily_branch_metrics_date
  on public.daily_branch_metrics(metric_date);

drop trigger if exists trg_daily_branch_metrics_updated_at on public.daily_branch_metrics;
create trigger trg_daily_branch_metrics_updated_at
before update on public.daily_branch_metrics
for each row execute function public.set_updated_at();

alter table public.daily_branch_metrics enable row level security;

drop policy if exists "daily_branch_metrics_owner_select" on public.daily_branch_metrics;
create policy "daily_branch_metrics_owner_select"
on public.daily_branch_metrics
for select
using (
  exists (
    select 1
    from public.branches br
    join public.businesses b on b.id = br.business_id
    where br.id = branch_id and b.owner_id = auth.uid()
  )
);

create table if not exists public.sync_rate_limits (
  key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start)
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.profiles(id) on delete set null,
  branch_id uuid references public.branches(id) on delete set null,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_actor_time
  on public.audit_logs(actor_user_id, created_at desc);
create index if not exists idx_audit_logs_branch_time
  on public.audit_logs(branch_id, created_at desc);

alter table public.audit_logs enable row level security;

drop policy if exists "audit_logs_owner_select" on public.audit_logs;
create policy "audit_logs_owner_select"
on public.audit_logs
for select
using (
  actor_user_id = auth.uid()
  or exists (
    select 1
    from public.branches br
    join public.businesses b on b.id = br.business_id
    where br.id = branch_id and b.owner_id = auth.uid()
  )
);

