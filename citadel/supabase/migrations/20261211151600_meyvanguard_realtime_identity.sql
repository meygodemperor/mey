-- ============================================================================
-- Migration: meyvanguard_realtime_identity
-- Purpose:   Realtime filter support — postgres_changes filters on
--            squad_id / issue_id / recipient_hero_id need REPLICA
--            IDENTITY FULL so the server can evaluate the filter.
-- ============================================================================

alter table public.meyvanguard_squad_posts replica identity full;
alter table public.meyvanguard_issue_posts replica identity full;
alter table public.meyvanguard_notifications replica identity full;
