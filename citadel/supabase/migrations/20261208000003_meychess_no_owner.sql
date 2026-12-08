-- ============================================================================
-- Migration: meychess_no_owner
-- Purpose:   MeyChess is a single-operator archive — no accounts. The
--            user_id column becomes optional and is kept only as an
--            optional operator tag for writers that have one (the
--            appliance config); the phone app writes without any user.
-- Notes:     The app's server routes read/write via the service role with
--            no user filtering; the owner policies from meychess_pwa stay
--            harmless (no client in this app authenticates).
-- ============================================================================

alter table public.meychess_games alter column user_id drop not null;

comment on column public.meychess_games.user_id is
  'Optional operator tag — MeyChess is single-owner; the phone app writes NULL.';

-- Nothing else changes: anon stays locked out, the service role stays the
-- appliance write path, and the app server stays the phone write path.
