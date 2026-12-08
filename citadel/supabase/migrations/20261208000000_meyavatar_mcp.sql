-- ============================================================================
-- Migration: meyavatar_mcp
-- Purpose:   MeyAvatar MCP — OAuth credentials for agent access to the
--            account. One row per issued authorization code, access token or
--            refresh token; only SHA-256 hashes are stored, never the raw
--            credential. The MCP server reads through the service role
--            (RLS never sees MCP requests); users list and revoke their own
--            rows from the /mcp seat. Plus: journals and mandalas join the
--            realtime publication, so MCP writes land live in the app — the
--            transcend board already does.
-- ============================================================================

create table if not exists public.meyavatar_mcp_tokens (
  id             uuid not null default gen_random_uuid() primary key,
  user_id        uuid not null references auth.users(id) on delete cascade,
  kind           text not null check (kind in ('code', 'access', 'refresh')),
  token_hash     text not null unique,
  client_id      text not null default '',
  scopes         text not null default 'meyavatar:full',
  code_challenge text not null default '',
  redirect_uri   text not null default '',
  timezone       text not null default '',
  family_id      uuid not null default gen_random_uuid(),
  expires_at     timestamptz not null,
  revoked_at     timestamptz,
  created_at     timestamptz not null default now(),
  last_used_at   timestamptz
);

comment on table public.meyavatar_mcp_tokens is
  'Meyavatar MCP credentials — hashed authorization codes, access and refresh tokens per user.';

create index if not exists meyavatar_mcp_tokens_user_idx
  on public.meyavatar_mcp_tokens (user_id, created_at desc);

create index if not exists meyavatar_mcp_tokens_family_idx
  on public.meyavatar_mcp_tokens (family_id);

alter table public.meyavatar_mcp_tokens enable row level security;

-- No insert grant — only the MCP server (service role) mints credentials.
grant select, update, delete on public.meyavatar_mcp_tokens to authenticated;

create policy "meyavatar_mcp_tokens: owner select"
  on public.meyavatar_mcp_tokens for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "meyavatar_mcp_tokens: owner update"
  on public.meyavatar_mcp_tokens for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "meyavatar_mcp_tokens: owner delete"
  on public.meyavatar_mcp_tokens for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- DCR fallback registry — server-managed only: RLS on, no policies, no grants
-- to anon/authenticated. CIMD clients never appear here.
-- ----------------------------------------------------------------------------

create table if not exists public.meyavatar_mcp_clients (
  client_id     text not null primary key,
  client_name   text not null default '',
  redirect_uris jsonb not null default '[]'::jsonb,
  created_at    timestamptz not null default now()
);

comment on table public.meyavatar_mcp_clients is
  'MeyAvatar MCP dynamically registered clients — the redirect registry behind the DCR fallback.';

alter table public.meyavatar_mcp_clients enable row level security;

-- ----------------------------------------------------------------------------
-- Realtime — journals and mandalas go live, matching the transcend pattern:
-- FULL replica identity so UPDATE payloads always carry the row.
-- ----------------------------------------------------------------------------

alter publication supabase_realtime add table public.meyavatar_enlighten_journals;
alter table public.meyavatar_enlighten_journals replica identity full;

alter publication supabase_realtime add table public.meyavatar_mandalas;
alter table public.meyavatar_mandalas replica identity full;
