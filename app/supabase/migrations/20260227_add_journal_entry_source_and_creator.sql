create type public.entry_source as enum ('SYNC', 'MANUAL');

alter table public.journal_entries
  add column source public.entry_source not null default 'SYNC',
  add column created_by_user_id uuid references public.profiles(id) on delete set null;

update public.journal_entries
set source = 'SYNC'
where source is null;

alter table public.journal_entries
  add constraint journal_entries_manual_requires_creator
  check (source <> 'MANUAL' or created_by_user_id is not null);

create index idx_journal_entries_source on public.journal_entries(source);
create index idx_journal_entries_created_by_user_id on public.journal_entries(created_by_user_id);
