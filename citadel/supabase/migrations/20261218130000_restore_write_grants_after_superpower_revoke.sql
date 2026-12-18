-- ============================================================================
-- Migration: restore_write_grants_after_superpower_revoke
-- Purpose:   Undo the schema-wide grant strip of the MeySuperpower RLS
--            migration (20261218090009, line 58), whose blanket
--            `revoke insert, update, delete on all tables in schema public
--            from anon, authenticated` — copied from the MeyLearn template
--            (20261211000005, the 2026-12-11 incident) — removed every
--            app's client write grants on the shared project. Reads kept
--            working, writes returned 403, so MeyAvatar board marks stayed
--            device-local and never synced (2026-12-18 incident: earth/
--            cross/water marks never reached meyavatar_transcend).
--
--            This restores exactly the write privileges each table's RLS
--            policies imply (write policy to the role, privilege missing),
--            with the deliberate server-only designs preserved:
--              - meysuperpower_* untouched (its own scoped design; the
--                enrolments insert grant from 20261218090009 stands).
--              - meychess_games / meychess_moves stay grant-less
--                (revoke-all in their creating migration; Pi service role
--                writes).
--              - meyvanguard_certificates insert, meyvanguard_badges,
--                meyvanguard_points_ledger, meyvanguard_rank_config stay
--                revoked (explicit per-table revokes, 2026-12-11).
--              - meyvanguard_academy_progress gets insert+update only —
--                its creating grant deliberately excluded delete.
--              - meyavatar_mcp_tokens gets update+delete, no insert
--                (matches 20261212190000: MCP server mints with service
--                role).
--              - meymultiverse_* and meyheroix_* are NOT restored: both
--                apps are archived/decommissioned to abyss; their tables
--                are left as-is rather than re-opening dead surfaces.
--            RLS policies are unchanged throughout; grants alone never
--            widen a row past its policy.
-- ============================================================================

-- MeyAvatar (+ shared push subscriptions) -----------------------------------
grant insert, update, delete on public.meyavatar_transcend to authenticated;
grant insert, update, delete on public.meyavatar_transcend_exercise to authenticated;
grant insert, update, delete on public.meyavatar_transcend_exercise_config to authenticated;
grant insert, update, delete on public.meyavatar_transcend_read to authenticated;
grant insert, update, delete on public.meyavatar_transcend_read_config to authenticated;
grant insert, update, delete on public.meyavatar_seat_state to authenticated;
grant insert, update, delete on public.meyavatar_enlighten_journals to authenticated;
grant insert, update, delete on public.meyavatar_mandalas to authenticated;
grant insert, update, delete on public.meyavatar_manifestations to authenticated;
grant insert, update, delete on public.meyavatar_quests to authenticated;
grant insert, update, delete on public.meyavatar_quest_awards to authenticated;
grant insert, update, delete on public.meyavatar_bug_reports to authenticated;
grant update, delete on public.meyavatar_mcp_tokens to authenticated;
grant insert, update, delete on public.mey_push_subscriptions to authenticated;

-- MeyAgency ------------------------------------------------------------------
grant insert, update on public.meyagency_profiles to authenticated;
grant insert, update on public.meyagency_worlds to authenticated;
grant insert on public.meyagency_quests to authenticated;
grant insert on public.meyagency_signings to authenticated;
grant insert on public.meyagency_crews to authenticated;
grant insert on public.meyagency_crew_members to authenticated;
grant insert on public.meyagency_acceptances to authenticated;
grant insert on public.meyagency_stakes to authenticated;
grant insert, delete on public.meyagency_godotprototype_scores to authenticated;

-- MeyCitadel / MeyParadise profiles ------------------------------------------
grant update on public.meycitadel_profiles to authenticated;
grant update on public.meyparadise_profiles to authenticated;

-- MeyFoundry -----------------------------------------------------------------
grant insert, update on public.meyfoundry_profiles to authenticated;
grant insert, update on public.meyfoundry_materials to authenticated;
grant insert, update on public.meyfoundry_items to authenticated;
grant insert, delete on public.meyfoundry_loadouts to authenticated;
grant insert, delete on public.meyfoundry_loadout_items to authenticated;

-- MeyHero --------------------------------------------------------------------
grant insert, update on public.meyhero_profiles to authenticated;
grant insert, update on public.meyhero_deeds to authenticated;
grant insert on public.meyhero_attestations to authenticated;
grant insert, delete on public.meyhero_squad_signups to authenticated;
grant update on public.meyhero_notifications to authenticated;
grant insert on public.meyhero_applications to authenticated, anon;

-- MeyVanguard ----------------------------------------------------------------
grant insert, update on public.meyvanguard_heroes to authenticated;
grant insert, update on public.meyvanguard_issues to authenticated;
grant insert, update on public.meyvanguard_squads to authenticated;
grant insert, update, delete on public.meyvanguard_actions to authenticated;
grant insert on public.meyvanguard_action_endorsements to authenticated;
grant insert, update, delete on public.meyvanguard_hero_badges to authenticated;
grant insert, update, delete on public.meyvanguard_offices to authenticated;
grant insert, update on public.meyvanguard_agencies to authenticated;
grant insert on public.meyvanguard_agency_links to authenticated;
grant insert on public.meyvanguard_alliance_members to authenticated;
grant insert on public.meyvanguard_alliance_posts to authenticated;
grant insert on public.meyvanguard_campaigns to authenticated;
grant insert on public.meyvanguard_decisions to authenticated;
grant insert, update on public.meyvanguard_delegations to authenticated;
grant insert, update on public.meyvanguard_reports to authenticated;
grant insert, delete on public.meyvanguard_report_backs to authenticated;
grant insert, update, delete on public.meyvanguard_votes to authenticated;
grant insert, delete on public.meyvanguard_squad_signups to authenticated;
grant insert, update on public.meyvanguard_module_progress to authenticated;
grant insert, update on public.meyvanguard_opportunities to authenticated;
grant insert, delete on public.meyvanguard_opportunity_responders to authenticated;
grant insert on public.meyvanguard_opportunity_updates to authenticated;
grant insert, delete on public.meyvanguard_event_rsvps to authenticated;
grant insert, update on public.meyvanguard_events to authenticated;
grant insert on public.meyvanguard_report_events to authenticated;
grant insert on public.meyvanguard_squad_posts to authenticated;
grant insert on public.meyvanguard_issue_posts to authenticated;
grant update on public.meyvanguard_notifications to authenticated;
grant insert, update on public.meyvanguard_academy_progress to authenticated;
grant insert on public.meyvanguard_muster to authenticated, anon;

-- MeyGateway public signup (anon insert by design) ---------------------------
grant insert on public.meygateway_interest_signups to anon;
