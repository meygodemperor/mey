-- ============================================================================
-- Migration: meyawakening_wallpaper_tokens_drop
-- Purpose:   Revert the sessionless wallpaper keys — the wallpaper stays
--            the plain site (session auth) with only a taskbar spacing mode.
--            Drops the RPC helpers first, then the token table.
-- ============================================================================

drop function if exists public.mey_wallpaper_toggle(text, text, text, text, text);
drop function if exists public.mey_wallpaper_board(text, text);
drop function if exists public.mey_wallpaper_user_id(text);
drop table if exists public.mey_wallpaper_tokens;
