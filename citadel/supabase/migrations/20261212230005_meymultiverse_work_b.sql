-- meymultiverse work b: findings, activity, storage bucket + RLS.
-- Applied via Supabase MCP apply_migration named after this file.
-- Findings/activity are written only by route handlers (service client
-- after a membership check): members SELECT, no client write policy.

create table public.meymultiverse_findings (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.meymultiverse_workspaces (id) on delete cascade,
  rule text not null,
  message text not null,
  entity_id uuid,
  run_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index meymultiverse_findings_ws_idx
  on public.meymultiverse_findings (workspace_id, run_at desc);

create table public.meymultiverse_activity (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.meymultiverse_workspaces (id) on delete cascade,
  actor_id uuid,
  actor_email text not null default '',
  verb text not null,
  entity text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index meymultiverse_activity_ws_idx
  on public.meymultiverse_activity (workspace_id, created_at desc);

alter table public.meymultiverse_findings enable row level security;
alter table public.meymultiverse_findings force row level security;
alter table public.meymultiverse_activity enable row level security;
alter table public.meymultiverse_activity force row level security;
grant select on public.meymultiverse_findings to authenticated;
grant select on public.meymultiverse_activity to authenticated;

create policy meymultiverse_findings_read on public.meymultiverse_findings
  for select to authenticated
  using ((select public.meymultiverse_is_member(workspace_id)));
create policy meymultiverse_activity_read on public.meymultiverse_activity
  for select to authenticated
  using ((select public.meymultiverse_is_member(workspace_id)));

-- Export artefacts bucket: {workspace_id}/{character_id}/... paths,
-- readable by members, writable by editors (routes upload as service).
insert into storage.buckets (id, name, public)
values ('meymultiverse', 'meymultiverse', false)
on conflict (id) do nothing;

create policy meymultiverse_storage_read on storage.objects
  for select to authenticated
  using (bucket_id = 'meymultiverse'
    and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    and (select public.meymultiverse_is_member((storage.foldername(name))[1]::uuid)));
create policy meymultiverse_storage_write on storage.objects
  for insert to authenticated
  with check (bucket_id = 'meymultiverse'
    and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    and (select public.meymultiverse_role_at_least((storage.foldername(name))[1]::uuid, 'editor')));
create policy meymultiverse_storage_update on storage.objects
  for update to authenticated
  using (bucket_id = 'meymultiverse'
    and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    and (select public.meymultiverse_role_at_least((storage.foldername(name))[1]::uuid, 'editor')))
  with check (bucket_id = 'meymultiverse'
    and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    and (select public.meymultiverse_role_at_least((storage.foldername(name))[1]::uuid, 'editor')));
create policy meymultiverse_storage_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'meymultiverse'
    and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    and (select public.meymultiverse_role_at_least((storage.foldername(name))[1]::uuid, 'editor')));
