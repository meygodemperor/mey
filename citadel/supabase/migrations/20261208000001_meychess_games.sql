-- ============================================================================
-- Migration: meychess_games
-- Purpose:   MeyChess game archive — every game played on chesspi and every
--            move in it, for future analysis. Two tables: one row per game,
--            one row per ply. The Pi appliance owns the ids (`gc-<uuid>`)
--            and pushes from its local SQLite archive when it can reach the
--            network; the appliance is offline-first, so this database is
--            where its local truth converges, never the other way round.
-- Notes:     Fail-closed RLS. The Pi writes with the service role (same
--            pattern as the MeyStream Pi manager), so anon and authenticated
--            get NO write grants — only owner-scoped reads, so future
--            analysis apps can read their owner's games.
--            Apply in the Supabase dashboard SQL editor.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. meychess_games — one row per game
-- ----------------------------------------------------------------------------
create table public.meychess_games (
  id          text not null primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  device      text not null default 'chesspi',
  level       text not null default 'Casual',
  human_color text not null default 'w' check (human_color in ('w', 'b')),
  status      text not null default 'ongoing'
              check (status in ('ongoing', 'finished', 'abandoned')),
  result      text,
  ply_count   integer not null default 0,
  takebacks   integer not null default 0,
  pgn         text,
  final_fen   text,
  started_at  timestamptz not null default now(),
  ended_at    timestamptz,
  updated_at  timestamptz not null default now()
);

comment on table public.meychess_games is
  'MeyChess games — one row per game played on a MeyChess appliance. Written by the Pi (service role); result/ply_count/pgn fill in at game end.';

create index if not exists meychess_games_user_started_idx
  on public.meychess_games (user_id, started_at desc);

alter table public.meychess_games enable row level security;

revoke all on table public.meychess_games from anon, authenticated;
grant select on table public.meychess_games to authenticated;

create policy "meychess_games: owner select"
  on public.meychess_games for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Scoped updated_at touch (this project has no meygod_touch_updated_at).
create or replace function public.meychess_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

revoke execute on function public.meychess_touch_updated_at() from public, anon, authenticated;

create trigger meychess_games_touch_updated_at
  before update on public.meychess_games
  for each row execute function public.meychess_touch_updated_at();

-- ----------------------------------------------------------------------------
-- 2. meychess_moves — one row per ply (1-based; ply 1 = white's first move)
-- ----------------------------------------------------------------------------
create table public.meychess_moves (
  game_id   text not null references public.meychess_games(id) on delete cascade,
  ply       integer not null check (ply >= 1),
  side      text not null check (side in ('w', 'b')),
  actor     text not null check (actor in ('human', 'engine')),
  san       text not null,
  uci       text not null,
  fen_after text not null,
  moved_at  timestamptz not null,
  primary key (game_id, ply)
);

comment on table public.meychess_moves is
  'MeyChess moves — one row per ply, final version per ply. Think time derives from moved_at deltas; takeback count lives on the game row.';

alter table public.meychess_moves enable row level security;

revoke all on table public.meychess_moves from anon, authenticated;
grant select on table public.meychess_moves to authenticated;

create policy "meychess_moves: owner select"
  on public.meychess_moves for select
  to authenticated
  using (
    exists (
      select 1 from public.meychess_games g
      where g.id = meychess_moves.game_id
        and (select auth.uid()) = g.user_id
    )
  );
