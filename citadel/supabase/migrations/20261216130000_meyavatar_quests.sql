-- ============================================================================
-- Migration: meyavatar_quests (+ awards + manifestations)
-- Purpose:   Script-driven quests and parameterized manifestations. Quests
--            carry an interpreted script (data, not code — AI authors them
--            via MCP in production, no redeploy); manifestations are recipe
--            instances with own node states. Client owns ids + updated_at;
--            sync is last-writer-wins. Awards are day-keyed so daily bonuses
--            are idempotent. Server evaluator converges state from rows.
-- ============================================================================

create table if not exists public.meyavatar_quests (
  id          text not null primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null default '',
  description text not null default '',
  multi       boolean not null default false,
  status      text not null default 'backlog',
  primary_eye text not null default 'sun',
  done        boolean not null default false,
  bonus_marks jsonb not null default '[]'::jsonb,
  parts       jsonb not null default '[]'::jsonb,
  script      text not null default '',
  script_state jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  unique (user_id, id)
);

comment on table public.meyavatar_quests is
  'Script-driven quests — parts (optionally bound to manifestations), interpreted script text, engine state (threshold roll).';

create table if not exists public.meyavatar_quest_awards (
  id       text not null primary key,
  user_id  uuid not null references auth.users(id) on delete cascade,
  quest_id text not null default '',
  part_id  text,
  day      text not null default '',
  points   integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (user_id, id)
);

comment on table public.meyavatar_quest_awards is
  'Banked bonus points per quest/part — deterministic ids make payouts idempotent across client and cloud.';

create index if not exists meyavatar_quest_awards_user_day_idx
  on public.meyavatar_quest_awards (user_id, day);

create table if not exists public.meyavatar_manifestations (
  id        text not null primary key,
  user_id   uuid not null references auth.users(id) on delete cascade,
  recipe_id text not null default '',
  name      text not null default '',
  eye       text not null default 'sun',
  params    jsonb not null default '{}'::jsonb,
  nodes     jsonb not null default '[]'::jsonb,
  edges     jsonb not null default '[]'::jsonb,
  root_id   text not null default '',
  status    text not null default 'active',
  updated_at timestamptz not null default now(),
  unique (user_id, id)
);

comment on table public.meyavatar_manifestations is
  'Recipe instances — parameterized graphs with per-node completion states; root completion can trigger quest parts.';

alter publication supabase_realtime add table public.meyavatar_quests;
alter publication supabase_realtime add table public.meyavatar_quest_awards;
alter publication supabase_realtime add table public.meyavatar_manifestations;

alter table public.meyavatar_quests enable row level security;
alter table public.meyavatar_quest_awards enable row level security;
alter table public.meyavatar_manifestations enable row level security;

grant select, insert, update, delete on public.meyavatar_quests to authenticated;
grant select, insert, update, delete on public.meyavatar_quest_awards to authenticated;
grant select, insert, update, delete on public.meyavatar_manifestations to authenticated;

create policy "meyavatar_quests: owner select"
  on public.meyavatar_quests for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "meyavatar_quests: owner insert"
  on public.meyavatar_quests for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "meyavatar_quests: owner update"
  on public.meyavatar_quests for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "meyavatar_quests: owner delete"
  on public.meyavatar_quests for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "meyavatar_quest_awards: owner select"
  on public.meyavatar_quest_awards for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "meyavatar_quest_awards: owner insert"
  on public.meyavatar_quest_awards for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "meyavatar_quest_awards: owner update"
  on public.meyavatar_quest_awards for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "meyavatar_quest_awards: owner delete"
  on public.meyavatar_quest_awards for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "meyavatar_manifestations: owner select"
  on public.meyavatar_manifestations for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "meyavatar_manifestations: owner insert"
  on public.meyavatar_manifestations for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "meyavatar_manifestations: owner update"
  on public.meyavatar_manifestations for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "meyavatar_manifestations: owner delete"
  on public.meyavatar_manifestations for delete to authenticated
  using ((select auth.uid()) = user_id);
