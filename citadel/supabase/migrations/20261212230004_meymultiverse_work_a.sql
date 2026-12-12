-- meymultiverse work a: issues, cards, jobs + RLS.
-- Applied via Supabase MCP apply_migration named after this file.

create table public.meymultiverse_issues (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.meymultiverse_workspaces (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  spine jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index meymultiverse_issues_ws_idx
  on public.meymultiverse_issues (workspace_id, updated_at desc);

create table public.meymultiverse_cards (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.meymultiverse_workspaces (id) on delete cascade,
  character_id uuid not null references public.meymultiverse_characters (id) on delete cascade,
  issue_id uuid references public.meymultiverse_issues (id) on delete set null,
  status text not null default 'rendered' check (status in ('rendered', 'failed')),
  rendered_character_updated_at timestamptz,
  storage_path text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index meymultiverse_cards_ws_idx
  on public.meymultiverse_cards (workspace_id, character_id, created_at desc);

create table public.meymultiverse_jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.meymultiverse_workspaces (id) on delete cascade,
  kind text not null check (kind in ('card_png', 'issue_pdf', 'bible_zip')),
  params jsonb not null default '{}'::jsonb,
  status text not null default 'queued' check (status in ('queued', 'running', 'done', 'failed')),
  result_path text not null default '',
  error text not null default '',
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index meymultiverse_jobs_ws_idx
  on public.meymultiverse_jobs (workspace_id, created_at desc);

-- RLS: members read; editors write (routes re-check + render server-side).
do $$
declare t text;
  tables text[] := array['meymultiverse_issues', 'meymultiverse_cards', 'meymultiverse_jobs'];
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
