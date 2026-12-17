-- ============================================================================
-- Migration: meyvanguard_v2_platform
-- Purpose:   MeyVanguard v2 platform schema (PLAN.md §9) — additive only.
--            Heroes gain open-SA place + birth-year + app_admin; issues
--            gain realm scope, matter type, authority basis, topic tags,
--            mandate/execution fields and opportunity links; votes gain
--            weight snapshots with factor breakdowns and cast_via;
--            delegations gain scope/expiry; AI proxies gain owner-scoped
--            personal proxies; decisions gain hash-chained snapshots.
--            New: opportunities (the Call system), responders, updates,
--            alliance posts, academy progress.
-- Notes:     The legacy custodian veto path is retired in app code; the
--            closer policy below replaces is_custodian with app_admin.
--            Legacy columns (stake/competence/trust_score/age_years) stay
--            for old rows; v2 weight evidence derives from acts, agency
--            membership, opportunity participation and birth_year.
-- ============================================================================

-- ------------------------------------------------------------------ heroes
alter table public.meyvanguard_heroes
  add column if not exists birth_year integer check (birth_year between 1900 and 2100),
  add column if not exists province text not null default '',
  add column if not exists city text not null default '',
  add column if not exists suburb text not null default '',
  add column if not exists public_bio text not null default '' check (length(public_bio) <= 280),
  add column if not exists show_handle_only boolean not null default false,
  add column if not exists app_admin boolean not null default false;
comment on column public.meyvanguard_heroes.app_admin is
  'App-admin office (PLAN §8.7) — moderation/admin actions, all logged. Distinct from the symbolic Avatar seat.';
comment on column public.meyvanguard_heroes.birth_year is
  'Birth year only (POPIA minimisation) — drives age-scaled weight and 14+ / adult-matter gating. Displayed as a band.';

-- ---------------------------------------------------------------- agencies
alter table public.meyvanguard_agencies
  add column if not exists charter_version text not null default 'core-v1',
  add column if not exists province text not null default '',
  add column if not exists city text not null default '',
  add column if not exists suburb text not null default '';

-- ------------------------------------------------------------------ issues
alter table public.meyvanguard_issues
  add column if not exists scope_type text not null default 'national' check (scope_type in ('agency', 'alliance', 'national')),
  add column if not exists scope_id uuid,
  add column if not exists topic_tags text[] not null default '{}',
  add column if not exists authority_basis text not null default 'community-voice' check (authority_basis in ('movement-binding', 'community-voice', 'open-position')),
  add column if not exists matter_type text not null default 'advisory' check (matter_type in ('advisory', 'binding-movement', 'constitutional', 'treasury')),
  add column if not exists weight_policy text not null default 'WEIGHT_POLICY_V1',
  add column if not exists source_opportunity_id uuid,
  add column if not exists owner_hero_id uuid references public.meyvanguard_heroes (id) on delete set null,
  add column if not exists execution_status text check (execution_status in ('mandated', 'in_progress', 'done', 'failed_openly')),
  add column if not exists execution_note text not null default '',
  add column if not exists mandate_opened_at timestamptz,
  add column if not exists mandate_updated_at timestamptz,
  add column if not exists adult_reserved boolean not null default false,
  add column if not exists disclosure text not null default '';
comment on column public.meyvanguard_issues.authority_basis is
  'What a passed vote binds: movement-binding (Party Realm) / community-voice (stewarded matters) / open-position (statement). The platform never simulates a state election.';
create index meyvanguard_issues_scope_idx on public.meyvanguard_issues (scope_type, scope_id, status);

-- ------------------------------------------------------------------- votes
alter table public.meyvanguard_votes
  add column if not exists weight numeric,
  add column if not exists factors jsonb,
  add column if not exists cast_via text check (cast_via in ('direct', 'delegate', 'proxy')),
  add column if not exists delegate_hero_id uuid references public.meyvanguard_heroes (id) on delete set null,
  add column if not exists proxy_id text references public.meyvanguard_ai_proxies (slug) on delete set null,
  add column if not exists rationale text not null default '',
  add column if not exists declared_interest boolean not null default false;
comment on column public.meyvanguard_votes.factors is
  'Weight factor breakdown snapshot (WEIGHT_POLICY_V1) — frozen at cast/finalize for audit.';

-- -------------------------------------------------------------- delegations
alter table public.meyvanguard_delegations
  add column if not exists scope_type text not null default 'topic' check (scope_type in ('issue', 'topic', 'global', 'agency')),
  add column if not exists scope_key text not null default '',
  add column if not exists expires_at timestamptz;
comment on column public.meyvanguard_delegations.scope_key is
  'Issue slug for issue-scoped delegation; agency uuid (text) for agency scope; topic name for topic scope; empty for global.';

-- --------------------------------------------------------------- ai proxies
-- Personal proxies are owner-scoped rows; seeded public personas keep owner null.
alter table public.meyvanguard_ai_proxies
  add column if not exists owner_hero_id uuid references public.meyvanguard_heroes (id) on delete cascade,
  add column if not exists enabled boolean not null default true,
  add column if not exists values_text text not null default '',
  add column if not exists topic_positions jsonb not null default '{}'::jsonb,
  add column if not exists suggestions jsonb not null default '[]'::jsonb;
comment on column public.meyvanguard_ai_proxies.topic_positions is
  'Owner-recorded positions per topic: {"topic": "for|against|abstain"}. The proxy abstains where no position matches.';
create index meyvanguard_ai_proxies_owner_idx on public.meyvanguard_ai_proxies (owner_hero_id) where owner_hero_id is not null;

-- ---------------------------------------------------------------- decisions
alter table public.meyvanguard_decisions
  add column if not exists authority_basis text,
  add column if not exists matter_type text,
  add column if not exists snapshot jsonb,
  add column if not exists snapshot_hash text,
  add column if not exists prev_hash text,
  add column if not exists scope_chain_key text not null default 'global';
comment on column public.meyvanguard_decisions.snapshot is
  'Canonical ArchivalSnapshot (gov engine) frozen at close — the hash-chained public record.';

-- ------------------------------------------------------------------- acts
alter table public.meyvanguard_actions
  add column if not exists opportunity_id uuid,
  add column if not exists issue_id uuid references public.meyvanguard_issues (id) on delete set null;

-- ------------------------------------------------------- closer policy swap
-- The Avatar veto path is retired: proposer or app_admin closes a matter.
drop policy if exists meyvanguard_issues_closer_update on public.meyvanguard_issues;
create policy meyvanguard_issues_closer_update on public.meyvanguard_issues
  for update to authenticated
  using (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_issues.proposer_hero_id and h.user_id = (select auth.uid()))
      or exists (select 1 from public.meyvanguard_heroes h where h.user_id = (select auth.uid()) and h.app_admin))
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_issues.proposer_hero_id and h.user_id = (select auth.uid()))
      or exists (select 1 from public.meyvanguard_heroes h where h.user_id = (select auth.uid()) and h.app_admin));

-- Decision inserts: proposer or app_admin only (finalize is server-mediated).
drop policy if exists meyvanguard_decisions_insert on public.meyvanguard_decisions;
create policy meyvanguard_decisions_insert on public.meyvanguard_decisions
  for insert to authenticated with check (
    exists (select 1 from public.meyvanguard_issues i
            join public.meyvanguard_heroes h on h.id = i.proposer_hero_id
            where i.id = meyvanguard_decisions.issue_id and h.user_id = (select auth.uid()))
    or exists (select 1 from public.meyvanguard_heroes h where h.user_id = (select auth.uid()) and h.app_admin)
  );

-- ============================================================ opportunities
create table public.meyvanguard_opportunities (
  id               uuid not null primary key default gen_random_uuid(),
  kind             text not null check (kind in ('help-request', 'task', 'concern')),
  title            text not null check (length(title) between 3 and 200),
  detail           text not null default '' check (length(detail) <= 2000),
  urgency          text not null default 'normal' check (urgency in ('normal', 'soon', 'now')),
  needed_by        timestamptz,
  status           text not null default 'open' check (status in ('open', 'claimed', 'in_progress', 'done', 'closed')),
  province         text not null default '',
  city             text not null default '',
  suburb           text not null default '',
  agency_id        uuid references public.meyvanguard_agencies (id) on delete set null,
  requester_hero_id uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  source_issue_id  uuid references public.meyvanguard_issues (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
comment on table public.meyvanguard_opportunities is
  'The Call system — raised concerns / help opportunities anyone can answer. No vote required to help (PLAN §8.2/§4.2).';
create index meyvanguard_opportunities_status_idx on public.meyvanguard_opportunities (status, created_at desc);
create index meyvanguard_opportunities_requester_idx on public.meyvanguard_opportunities (requester_hero_id, created_at desc);

alter table public.meyvanguard_issues
  add constraint meyvanguard_issues_source_opportunity_fk
  foreign key (source_opportunity_id) references public.meyvanguard_opportunities (id) on delete set null;
alter table public.meyvanguard_actions
  add constraint meyvanguard_actions_opportunity_fk
  foreign key (opportunity_id) references public.meyvanguard_opportunities (id) on delete set null;

create table public.meyvanguard_opportunity_responders (
  opportunity_id uuid not null references public.meyvanguard_opportunities (id) on delete cascade,
  hero_id        uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  role           text not null default 'responder' check (role in ('responder', 'owner')),
  joined_at      timestamptz not null default now(),
  primary key (opportunity_id, hero_id)
);
comment on table public.meyvanguard_opportunity_responders is
  'Heroes answering a Call opportunity — responder status feeds stake weight on linked matters.';

create table public.meyvanguard_opportunity_updates (
  id             uuid not null primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.meyvanguard_opportunities (id) on delete cascade,
  hero_id        uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  body           text not null check (length(body) between 1 and 1000),
  created_at     timestamptz not null default now()
);
create index meyvanguard_opportunity_updates_idx on public.meyvanguard_opportunity_updates (opportunity_id, created_at);

create table public.meyvanguard_alliance_posts (
  id          uuid not null primary key default gen_random_uuid(),
  alliance_id uuid not null references public.meyvanguard_alliances (id) on delete cascade,
  hero_id     uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  body        text not null check (length(body) between 1 and 2000),
  created_at  timestamptz not null default now()
);
comment on table public.meyvanguard_alliance_posts is
  'Alliance comms thread — agencies coordinating with one another (PLAN §7).';
create index meyvanguard_alliance_posts_idx on public.meyvanguard_alliance_posts (alliance_id, created_at);

create table public.meyvanguard_academy_progress (
  hero_id      uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  guide_id     text not null,
  read_at      timestamptz,
  completed_at timestamptz,
  primary key (hero_id, guide_id)
);
comment on table public.meyvanguard_academy_progress is
  'Guide read/completion marks for @meymatrix/academy content (app-prefixed progress; no gating).';

-- --------------------------------------------------------------- RLS: Call
do $$
declare t text;
  pub text[] := array['meyvanguard_opportunities','meyvanguard_opportunity_responders',
    'meyvanguard_opportunity_updates','meyvanguard_alliance_posts'];
begin
  foreach t in array pub loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select on table public.%I to anon, authenticated', t);
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_public_read', t);
  end loop;
end $$;

grant insert, update on public.meyvanguard_opportunities to authenticated;
create policy meyvanguard_opportunities_insert on public.meyvanguard_opportunities
  for insert to authenticated
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_opportunities.requester_hero_id and h.user_id = (select auth.uid())));
create policy meyvanguard_opportunities_update on public.meyvanguard_opportunities
  for update to authenticated
  using (
    exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_opportunities.requester_hero_id and h.user_id = (select auth.uid()))
    or exists (select 1 from public.meyvanguard_opportunity_responders r
               join public.meyvanguard_heroes h on h.id = r.hero_id
               where r.opportunity_id = meyvanguard_opportunities.id and r.role = 'owner' and h.user_id = (select auth.uid()))
    or exists (select 1 from public.meyvanguard_heroes h where h.user_id = (select auth.uid()) and h.app_admin)
  )
  with check (
    exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_opportunities.requester_hero_id and h.user_id = (select auth.uid()))
    or exists (select 1 from public.meyvanguard_opportunity_responders r
               join public.meyvanguard_heroes h on h.id = r.hero_id
               where r.opportunity_id = meyvanguard_opportunities.id and r.role = 'owner' and h.user_id = (select auth.uid()))
    or exists (select 1 from public.meyvanguard_heroes h where h.user_id = (select auth.uid()) and h.app_admin)
  );

grant insert, delete on public.meyvanguard_opportunity_responders to authenticated;
create policy meyvanguard_responders_insert on public.meyvanguard_opportunity_responders
  for insert to authenticated
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_opportunity_responders.hero_id and h.user_id = (select auth.uid())));
create policy meyvanguard_responders_delete on public.meyvanguard_opportunity_responders
  for delete to authenticated
  using (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_opportunity_responders.hero_id and h.user_id = (select auth.uid())));

grant insert on public.meyvanguard_opportunity_updates to authenticated;
create policy meyvanguard_opp_updates_insert on public.meyvanguard_opportunity_updates
  for insert to authenticated
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_opportunity_updates.hero_id and h.user_id = (select auth.uid())));

grant insert on public.meyvanguard_alliance_posts to authenticated;
create policy meyvanguard_alliance_posts_insert on public.meyvanguard_alliance_posts
  for insert to authenticated
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_alliance_posts.hero_id and h.user_id = (select auth.uid())));

-- ----------------------------------------------------------- RLS: academy
alter table public.meyvanguard_academy_progress enable row level security;
revoke all on table public.meyvanguard_academy_progress from anon, authenticated;
grant select, insert, update on public.meyvanguard_academy_progress to authenticated;
create policy meyvanguard_academy_progress_own on public.meyvanguard_academy_progress
  for all to authenticated
  using (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_academy_progress.hero_id and h.user_id = (select auth.uid())))
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_academy_progress.hero_id and h.user_id = (select auth.uid())));

-- ---------------------------------------------------------------- realtime
do $$ begin
  alter publication supabase_realtime add table public.meyvanguard_opportunities;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.meyvanguard_opportunity_updates;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.meyvanguard_alliance_posts;
exception when duplicate_object then null; end $$;
alter table public.meyvanguard_opportunity_updates replica identity full;
alter table public.meyvanguard_alliance_posts replica identity full;
alter table public.meyvanguard_opportunities replica identity full;
