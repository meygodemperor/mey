-- ============================================================================
-- Migration: meychess_realtime_anon
-- Purpose:   The phone seat's live board follows the appliance over
--            Supabase realtime — and the app has no login (single-owner
--            app). Realtime delivers only what the client can SELECT, so
--            the archive gets public READ (the meystream pattern: the
--            stage reads anonymously, writes stay locked). Anon still has
--            NO write grants anywhere; the Pi keeps the service role and
--            the app keeps its server routes.
-- ============================================================================

grant select on table public.meychess_games to anon;
grant select on table public.meychess_moves to anon;

create policy "meychess_games: public read"
  on public.meychess_games for select
  to anon
  using (true);

create policy "meychess_moves: public read"
  on public.meychess_moves for select
  to anon
  using (true);
