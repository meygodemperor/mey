-- ============================================================================
-- Migration: meyavatar_restore_write_grants
-- Purpose:   Restore the authenticated write grants the MeyLearn RLSfn
--            migration (20261211000005) revoked schema-wide. Its blanket
--            `revoke insert, update, delete on all tables in schema public`
--            was scoped for the learning engine but stripped every other
--            app's client writes too: MeyAvatar board/journal/mandala
--            upserts returned 403 from 2026-12-11 evening while reads kept
--            working, so device-local marks never reached the backend.
--            This restores exactly the grants each table's creating
--            migration issued. RLS policies are unchanged throughout.
--            meyavatar_mcp_tokens keeps its no-insert design (the MCP
--            server mints credentials with the service role) and
--            meyavatar_mcp_clients stays grant-less (server-managed).
-- ============================================================================

grant select, insert, update, delete on public.meyavatar_transcend to authenticated;
grant select, insert, update, delete on public.meyavatar_transcend_exercise to authenticated;
grant select, insert, update, delete on public.meyavatar_transcend_exercise_config to authenticated;
grant select, insert, update, delete on public.meyavatar_transcend_read to authenticated;
grant select, insert, update, delete on public.meyavatar_transcend_read_config to authenticated;
grant select, insert, update, delete on public.meyavatar_seat_state to authenticated;
grant select, insert, update, delete on public.meyavatar_enlighten_journals to authenticated;
grant select, insert, update, delete on public.meyavatar_mandalas to authenticated;
grant select, insert, update, delete on public.meyavatar_bug_reports to authenticated;
grant select, insert, update, delete on public.mey_push_subscriptions to authenticated;
grant select, update, delete on public.meyavatar_mcp_tokens to authenticated;
