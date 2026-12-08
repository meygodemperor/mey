-- ============================================================================
-- Migration: meychess_pwa
-- Purpose:   MeyChess phone companion — the PWA is a peer writer. Owner
--            INSERT/UPDATE policies for authenticated users (the Pi keeps
--            the service role as its only write path; DELETE stays
--            service-role-only), realtime publication for the live board,
--            and updated_at on moves for the sync kit's convergence.
-- Notes:     Fail-closed as before: anon still has nothing.
--            Apply in the Supabase dashboard SQL editor.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. moves gets updated_at (games already have it from meychess_games)
-- ----------------------------------------------------------------------------
alter table public.meychess_moves
  add column if not exists updated_at timestamptz not null default now();

create trigger meychess_moves_touch_updated_at
  before update on public.meychess_moves
  for each row execute function public.meychess_touch_updated_at();

comment on column public.meychess_moves.updated_at is
  'Kit convergence stamp — the sync kit converges stores on updated_at.';

-- ----------------------------------------------------------------------------
-- 2. The phone writes as the signed-in owner (its own games only)
-- ----------------------------------------------------------------------------
grant insert, update on table public.meychess_games to authenticated;
grant insert, update on table public.meychess_moves to authenticated;

create policy "meychess_games: owner insert"
  on public.meychess_games for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "meychess_games: owner update"
  on public.meychess_games for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "meychess_moves: owner insert"
  on public.meychess_moves for insert
  to authenticated
  with check (
    exists (
      select 1 from public.meychess_games g
      where g.id = meychess_moves.game_id
        and (select auth.uid()) = g.user_id
    )
  );

create policy "meychess_moves: owner update"
  on public.meychess_moves for update
  to authenticated
  using (
    exists (
      select 1 from public.meychess_games g
      where g.id = meychess_moves.game_id
        and (select auth.uid()) = g.user_id
    )
  );

-- ----------------------------------------------------------------------------
-- 3. Realtime — the live board follows the game move by move
-- ----------------------------------------------------------------------------
alter publication supabase_realtime add table public.meychess_games;
alter publication supabase_realtime add table public.meychess_moves;
