-- meymultiverse core c: relationships, planes, places, calendar, events.
-- Applied via Supabase MCP apply_migration named after this file.

create table public.meymultiverse_relationships (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.meymultiverse_workspaces (id) on delete cascade,
  from_entry_id uuid references public.meymultiverse_entries (id) on delete set null,
  to_entry_id uuid references public.meymultiverse_entries (id) on delete set null,
  label text not null check (char_length(label) between 1 and 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index meymultiverse_relationships_ws_idx
  on public.meymultiverse_relationships (workspace_id);

create table public.meymultiverse_planes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.meymultiverse_workspaces (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index meymultiverse_planes_ws_idx
  on public.meymultiverse_planes (workspace_id, name);

create table public.meymultiverse_places (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.meymultiverse_workspaces (id) on delete cascade,
  entry_id uuid not null unique references public.meymultiverse_entries (id) on delete cascade,
  plane_id uuid references public.meymultiverse_planes (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index meymultiverse_places_ws_idx
  on public.meymultiverse_places (workspace_id, plane_id);

create table public.meymultiverse_calendar (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.meymultiverse_workspaces (id) on delete cascade,
  config jsonb not null default '{"eras":[],"today":{"era":0,"month":0,"day":1}}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.meymultiverse_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.meymultiverse_workspaces (id) on delete cascade,
  entry_id uuid not null unique references public.meymultiverse_entries (id) on delete cascade,
  era_index int not null default 0,
  month_index int not null default 0,
  day int not null default 1 check (day >= 1),
  actor_entry_id uuid references public.meymultiverse_entries (id) on delete set null,
  place_entry_id uuid references public.meymultiverse_entries (id) on delete set null,
  depends_on_event_id uuid references public.meymultiverse_events (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index meymultiverse_events_ws_idx
  on public.meymultiverse_events (workspace_id, era_index, month_index, day);

-- RLS: members read; editors write (loop keeps this migration small).
do $$
declare t text;
  tables text[] := array['meymultiverse_relationships', 'meymultiverse_planes',
    'meymultiverse_places', 'meymultiverse_calendar', 'meymultiverse_events'];
begin
  foreach t in array tables loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select to authenticated using ((select public.meymultiverse_is_member(workspace_id)))',
      t || '_read', t);
    execute format('create policy %I on public.%I for insert to authenticated with check ((select public.meymultiverse_role_at_least(workspace_id, ''editor'')))',
      t || '_write', t);
    execute format('create policy %I on public.%I for update to authenticated using ((select public.meymultiverse_role_at_least(workspace_id, ''editor''))) with check ((select public.meymultiverse_role_at_least(workspace_id, ''editor'')))',
      t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using ((select public.meymultiverse_role_at_least(workspace_id, ''editor'')))',
      t || '_delete', t);
  end loop;
end $$;
