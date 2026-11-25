-- meyagency_godotprototype_scores — Ember Forge score log, one row per finished run.
-- Prototype-only table (prefix law: meyagency_godotprototype_*). The client writes
-- scores directly through @meymatrix/supabase; a production game would verify
-- score events server-side before they land here.
-- RLS template: owner-only, same shape as meyavatar_transcend.
create table if not exists public.meyagency_godotprototype_scores (
  user_id     uuid not null references auth.users(id) on delete cascade,
  score       int  not null,
  wave        int  not null default 1,
  total       int  not null default 0,
  player_name text not null default '',
  created_at  timestamptz not null default now()
);

alter table public.meyagency_godotprototype_scores enable row level security;

grant select, insert, delete on public.meyagency_godotprototype_scores to authenticated;

create policy "meyagency_godotprototype_scores: owner select" on public.meyagency_godotprototype_scores
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "meyagency_godotprototype_scores: owner insert" on public.meyagency_godotprototype_scores
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "meyagency_godotprototype_scores: owner delete" on public.meyagency_godotprototype_scores
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Live leaderboard across players: postgres_changes over this table,
-- with FULL replica identity so payloads always carry the row
-- (same pattern as meyawakening_transcend_realtime).
alter publication supabase_realtime add table public.meyagency_godotprototype_scores;
alter table public.meyagency_godotprototype_scores replica identity full;
