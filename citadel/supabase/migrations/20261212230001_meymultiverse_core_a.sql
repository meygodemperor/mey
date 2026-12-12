-- meymultiverse core a: workspaces + memberships + RLS helpers.
-- Applied via Supabase MCP apply_migration named after this file.

create table public.meymultiverse_workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  points_pool int not null default 100 check (points_pool >= 0),
  is_starter boolean not null default false,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.meymultiverse_memberships (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.meymultiverse_workspaces (id) on delete cascade,
  user_id uuid,
  email text not null check (char_length(email) between 3 and 254),
  role text not null default 'viewer' check (role in ('owner', 'editor', 'viewer')),
  accepted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, email)
);
create index meymultiverse_memberships_user_idx
  on public.meymultiverse_memberships (user_id, accepted);

-- Membership helpers (security definer; the memberships SELECT policy is
-- own-row only, so helper queries terminate instead of recursing).
create function public.meymultiverse_my_role(ws uuid)
returns text language sql security definer set search_path = '' stable as $$
  select role from public.meymultiverse_memberships
  where workspace_id = ws and user_id = (select auth.uid()) and accepted = true
  limit 1
$$;
create function public.meymultiverse_is_member(ws uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (select 1 from public.meymultiverse_memberships
    where workspace_id = ws and user_id = (select auth.uid()) and accepted = true)
$$;
create function public.meymultiverse_role_at_least(ws uuid, min_role text)
returns boolean language sql security definer set search_path = '' stable as $$
  select coalesce((case public.meymultiverse_my_role(ws)
    when 'owner' then 3 when 'editor' then 2 when 'viewer' then 1 else 0 end)
    >= (case min_role when 'owner' then 3 when 'editor' then 2 else 1 end), false)
$$;
revoke all on function public.meymultiverse_my_role(uuid) from public;
revoke all on function public.meymultiverse_is_member(uuid) from public;
revoke all on function public.meymultiverse_role_at_least(uuid, text) from public;
grant execute on function public.meymultiverse_my_role(uuid) to authenticated;
grant execute on function public.meymultiverse_is_member(uuid) to authenticated;
grant execute on function public.meymultiverse_role_at_least(uuid, text) to authenticated;

alter table public.meymultiverse_workspaces enable row level security;
alter table public.meymultiverse_workspaces force row level security;
alter table public.meymultiverse_memberships enable row level security;
alter table public.meymultiverse_memberships force row level security;
grant select, insert, update, delete on public.meymultiverse_workspaces to authenticated;
grant select, insert, update, delete on public.meymultiverse_memberships to authenticated;

create policy meymultiverse_workspaces_read on public.meymultiverse_workspaces
  for select to authenticated
  using ((select public.meymultiverse_is_member(id)));
create policy meymultiverse_workspaces_insert on public.meymultiverse_workspaces
  for insert to authenticated
  with check (created_by = (select auth.uid()));
create policy meymultiverse_workspaces_update on public.meymultiverse_workspaces
  for update to authenticated
  using ((select public.meymultiverse_role_at_least(id, 'owner')))
  with check ((select public.meymultiverse_role_at_least(id, 'owner')));
create policy meymultiverse_workspaces_delete on public.meymultiverse_workspaces
  for delete to authenticated
  using ((select public.meymultiverse_role_at_least(id, 'owner')));

create policy meymultiverse_memberships_own_read on public.meymultiverse_memberships
  for select to authenticated
  using (user_id = (select auth.uid()));
create policy meymultiverse_memberships_insert on public.meymultiverse_memberships
  for insert to authenticated
  with check ((select public.meymultiverse_role_at_least(workspace_id, 'owner'))
    or user_id = (select auth.uid()));
create policy meymultiverse_memberships_update on public.meymultiverse_memberships
  for update to authenticated
  using (user_id = (select auth.uid())
    or (select public.meymultiverse_role_at_least(workspace_id, 'owner')))
  with check (user_id = (select auth.uid())
    or (select public.meymultiverse_role_at_least(workspace_id, 'owner')));
create policy meymultiverse_memberships_delete on public.meymultiverse_memberships
  for delete to authenticated
  using ((select public.meymultiverse_role_at_least(workspace_id, 'owner')));
