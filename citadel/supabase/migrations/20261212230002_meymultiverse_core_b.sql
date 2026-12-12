-- meymultiverse core b: bible entries, characters, powers, grants + RLS.
-- Applied via Supabase MCP apply_migration named after this file.

create table public.meymultiverse_entries (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.meymultiverse_workspaces (id) on delete cascade,
  kind text not null check (kind in ('character', 'place', 'faction', 'artefact', 'event', 'org')),
  title text not null check (char_length(title) between 1 and 120),
  body text not null default '',
  status text not null default '',
  search_tsv tsvector generated always as
    (to_tsvector('english', coalesce(title, '') || ' ' || coalesce(body, ''))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index meymultiverse_entries_ws_idx
  on public.meymultiverse_entries (workspace_id, kind, updated_at desc);
create index meymultiverse_entries_fts_idx
  on public.meymultiverse_entries using gin (search_tsv);

create table public.meymultiverse_characters (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.meymultiverse_workspaces (id) on delete cascade,
  entry_id uuid not null unique references public.meymultiverse_entries (id) on delete cascade,
  alias text not null default '',
  status_flag text not null default 'active',
  died_era int, died_month int, died_day int,
  notes text not null default '',
  finished boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index meymultiverse_characters_ws_idx
  on public.meymultiverse_characters (workspace_id, updated_at desc);

create table public.meymultiverse_powers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.meymultiverse_workspaces (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  description text not null default '',
  provenance text not null default '',
  tiers jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index meymultiverse_powers_ws_idx
  on public.meymultiverse_powers (workspace_id, name);

create table public.meymultiverse_grants (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.meymultiverse_workspaces (id) on delete cascade,
  character_id uuid not null references public.meymultiverse_characters (id) on delete cascade,
  power_id uuid not null references public.meymultiverse_powers (id) on delete cascade,
  tier_index int not null check (tier_index >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (character_id, power_id)
);
create index meymultiverse_grants_ws_idx
  on public.meymultiverse_grants (workspace_id, character_id);

-- RLS: members read; editors write; viewers never write.
alter table public.meymultiverse_entries enable row level security;
alter table public.meymultiverse_entries force row level security;
alter table public.meymultiverse_characters enable row level security;
alter table public.meymultiverse_characters force row level security;
alter table public.meymultiverse_powers enable row level security;
alter table public.meymultiverse_powers force row level security;
alter table public.meymultiverse_grants enable row level security;
alter table public.meymultiverse_grants force row level security;
grant select, insert, update, delete on public.meymultiverse_entries to authenticated;
grant select, insert, update, delete on public.meymultiverse_characters to authenticated;
grant select, insert, update, delete on public.meymultiverse_powers to authenticated;
grant select, insert, update, delete on public.meymultiverse_grants to authenticated;

create policy meymultiverse_entries_read on public.meymultiverse_entries
  for select to authenticated
  using ((select public.meymultiverse_is_member(workspace_id)));
create policy meymultiverse_entries_write on public.meymultiverse_entries
  for insert to authenticated
  with check ((select public.meymultiverse_role_at_least(workspace_id, 'editor')));
create policy meymultiverse_entries_update on public.meymultiverse_entries
  for update to authenticated
  using ((select public.meymultiverse_role_at_least(workspace_id, 'editor')))
  with check ((select public.meymultiverse_role_at_least(workspace_id, 'editor')));
create policy meymultiverse_entries_delete on public.meymultiverse_entries
  for delete to authenticated
  using ((select public.meymultiverse_role_at_least(workspace_id, 'editor')));

create policy meymultiverse_characters_read on public.meymultiverse_characters
  for select to authenticated
  using ((select public.meymultiverse_is_member(workspace_id)));
create policy meymultiverse_characters_write on public.meymultiverse_characters
  for insert to authenticated
  with check ((select public.meymultiverse_role_at_least(workspace_id, 'editor')));
create policy meymultiverse_characters_update on public.meymultiverse_characters
  for update to authenticated
  using ((select public.meymultiverse_role_at_least(workspace_id, 'editor')))
  with check ((select public.meymultiverse_role_at_least(workspace_id, 'editor')));
create policy meymultiverse_characters_delete on public.meymultiverse_characters
  for delete to authenticated
  using ((select public.meymultiverse_role_at_least(workspace_id, 'editor')));

create policy meymultiverse_powers_read on public.meymultiverse_powers
  for select to authenticated
  using ((select public.meymultiverse_is_member(workspace_id)));
create policy meymultiverse_powers_write on public.meymultiverse_powers
  for insert to authenticated
  with check ((select public.meymultiverse_role_at_least(workspace_id, 'editor')));
create policy meymultiverse_powers_update on public.meymultiverse_powers
  for update to authenticated
  using ((select public.meymultiverse_role_at_least(workspace_id, 'editor')))
  with check ((select public.meymultiverse_role_at_least(workspace_id, 'editor')));
create policy meymultiverse_powers_delete on public.meymultiverse_powers
  for delete to authenticated
  using ((select public.meymultiverse_role_at_least(workspace_id, 'editor')));

create policy meymultiverse_grants_read on public.meymultiverse_grants
  for select to authenticated
  using ((select public.meymultiverse_is_member(workspace_id)));
create policy meymultiverse_grants_write on public.meymultiverse_grants
  for insert to authenticated
  with check ((select public.meymultiverse_role_at_least(workspace_id, 'editor')));
create policy meymultiverse_grants_update on public.meymultiverse_grants
  for update to authenticated
  using ((select public.meymultiverse_role_at_least(workspace_id, 'editor')))
  with check ((select public.meymultiverse_role_at_least(workspace_id, 'editor')));
create policy meymultiverse_grants_delete on public.meymultiverse_grants
  for delete to authenticated
  using ((select public.meymultiverse_role_at_least(workspace_id, 'editor')));
