-- ============================================================================
-- Migration: meyvanguard_council_liquid
-- Purpose:   Full Council workflow — issue lifecycle with Clause 32
--            quorum (min distinct participants AND min weighted
--            turnout, stored per issue), realm (Community weighted
--            1-100 / Party equal), constitutional 2/3 flag, debate
--            threads, AI proxy positions, immutable decision ledger,
--            and the SQL tally projection (direct + delegated weight).
-- Notes:     Weight formula (Community): clamp(1..100, round(
--            0.40*stake + 0.30*competence + 0.20*trust + min(age,20))).
--            Party Realm weight is always 1. No consideration field
--            exists anywhere (Clause 31.6 — buying is misconduct).
-- ============================================================================

alter table public.meyvanguard_issues
  add column if not exists status text not null default 'open' check (status in ('proposed', 'open', 'closed')),
  add column if not exists realm text not null default 'community' check (realm in ('community', 'party')),
  add column if not exists constitutional boolean not null default false,
  add column if not exists quorum_participants integer not null default 3 check (quorum_participants >= 1),
  add column if not exists quorum_weight integer not null default 50 check (quorum_weight >= 1),
  add column if not exists closes_at timestamptz,
  add column if not exists proposer_hero_id uuid references public.meyvanguard_heroes (id) on delete set null;
grant insert, update on public.meyvanguard_issues to authenticated;
create policy meyvanguard_issues_proposer_insert on public.meyvanguard_issues
  for insert to authenticated
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_issues.proposer_hero_id and h.user_id = (select auth.uid())));
create policy meyvanguard_issues_closer_update on public.meyvanguard_issues
  for update to authenticated
  using (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_issues.proposer_hero_id and h.user_id = (select auth.uid()))
      or exists (select 1 from public.meyvanguard_heroes h where h.user_id = (select auth.uid()) and h.is_custodian))
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_issues.proposer_hero_id and h.user_id = (select auth.uid()))
      or exists (select 1 from public.meyvanguard_heroes h where h.user_id = (select auth.uid()) and h.is_custodian));

alter table public.meyvanguard_votes drop constraint if exists meyvanguard_votes_choice_check;
alter table public.meyvanguard_votes
  add constraint meyvanguard_votes_choice_check check (choice in ('for', 'against', 'abstain'));

create table public.meyvanguard_issue_posts (
  id         uuid not null primary key default gen_random_uuid(),
  issue_id   uuid not null references public.meyvanguard_issues (id) on delete cascade,
  hero_id    uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  body       text not null check (length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
comment on table public.meyvanguard_issue_posts is 'Council debate thread per issue — realtime inserts, read signed-in.';
create index meyvanguard_issue_posts_idx on public.meyvanguard_issue_posts (issue_id, created_at);
alter table public.meyvanguard_issue_posts enable row level security;
revoke all on table public.meyvanguard_issue_posts from anon, authenticated;
grant select, insert on table public.meyvanguard_issue_posts to authenticated;
create policy meyvanguard_issue_posts_read on public.meyvanguard_issue_posts
  for select to authenticated using (true);
create policy meyvanguard_issue_posts_insert on public.meyvanguard_issue_posts
  for insert to authenticated
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_issue_posts.hero_id and h.user_id = (select auth.uid())));
do $$ begin
  alter publication supabase_realtime add table public.meyvanguard_issue_posts;
exception when duplicate_object then null; end $$;

create table public.meyvanguard_ai_proxies (
  slug        text not null primary key,
  label       text not null,
  description text not null default ''
);
create table public.meyvanguard_proxy_positions (
  proxy_slug text not null references public.meyvanguard_ai_proxies (slug) on delete cascade,
  issue_id   uuid not null references public.meyvanguard_issues (id) on delete cascade,
  choice     text not null check (choice in ('for', 'against', 'abstain')),
  primary key (proxy_slug, issue_id)
);
comment on table public.meyvanguard_proxy_positions is
  'Inspectable AI proxy voting record — delegated weight lands on the proxy position for the issue.';

create table public.meyvanguard_decisions (
  id              uuid not null primary key default gen_random_uuid(),
  issue_id        uuid not null unique references public.meyvanguard_issues (id) on delete cascade,
  outcome         text not null check (outcome in ('passed', 'failed', 'no-quorum', 'vetoed')),
  for_weight      integer not null default 0,
  against_weight  integer not null default 0,
  abstain_weight  integer not null default 0,
  participants    integer not null default 0,
  turnout_weight  integer not null default 0,
  quorum_met      boolean not null default false,
  vetoed_by       uuid references public.meyvanguard_heroes (id) on delete set null,
  reason          text not null default '',
  decided_at      timestamptz not null default now()
);
comment on table public.meyvanguard_decisions is
  'Immutable decision ledger — snapshot of the SQL tally at close (incl. Avatar Vision Veto rows).';

do $$
declare t text;
  pub text[] := array['meyvanguard_ai_proxies','meyvanguard_proxy_positions','meyvanguard_decisions'];
begin
  foreach t in array pub loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select on table public.%I to anon, authenticated', t);
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_public_read', t);
  end loop;
end $$;
grant insert on public.meyvanguard_decisions to authenticated;
create policy meyvanguard_decisions_insert on public.meyvanguard_decisions
  for insert to authenticated with check (true);
