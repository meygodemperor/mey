-- ============================================================================
-- Migration: meyawakening_transcend realtime
-- Purpose:   Live Transcend board everywhere (app sessions, desktop
--            wallpaper poll aside, Pi proxy). postgres_changes needs the
--            table in the realtime publication, and FULL replica identity
--            so UPDATE payloads always carry the row — never just the PK.
--            Reads stay owner-gated by the existing RLS policies; the Pi
--            uses the service_role key and an explicit user_id filter.
-- ============================================================================

alter publication supabase_realtime add table public.meyawakening_transcend;
alter table public.meyawakening_transcend replica identity full;
