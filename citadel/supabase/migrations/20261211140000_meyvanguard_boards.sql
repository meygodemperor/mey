-- ============================================================================
-- Migration: meyvanguard_boards
-- Purpose:   MeyVanguard live boards behind the seven direction pages —
--            heroes (profiles), wards, the Agency service board with
--            fault reports + backs, Council issues with votes and
--            per-topic delegations, Call squads with signups, and
--            Academy modules with per-hero progress. All tables carry
--            the meyvanguard_ prefix on the shared project.
-- Notes:     FK-ordered: heroes/wards first, then dependents. Seed rows
--            mirror the live site's board content (named heroes, the
--            Bellville ward stats, service lines, squads + looking-for,
--            six academy modules) as REAL rows — pages read tallies,
--            counts and states derived from them. Two demo auth seats
--            (nomsa@ / sipho@meyvanguard.demo) link to their hero
--            profiles via seed-auth.mjs + the link update in
--            20261211141000_meyvanguard_demo_seats.sql.
--            RLS: board content is publicly readable (open ledger);
--            hero-owned rows (votes, delegations, signups, progress,
--            backs, reports) are writable only by their hero, where
--            "their hero" is the profile whose user_id is auth.uid().
--            Report status advances: reporter, or an S/A-rank hero.
-- ============================================================================

-- ---------------------------------------------------------------- heroes
create table public.meyvanguard_heroes (
  id         uuid not null primary key default gen_random_uuid(),
  user_id    uuid unique references auth.users (id) on delete set null,
  slug       text not null unique,
  name       text not null,
  handle     text not null default '',
  town       text not null default '',
  rank       text not null default 'C' check (rank in ('S', 'A', 'B', 'C', 'D')),
  skill      text not null default '',
  looking_for text not null default '',
  created_at timestamptz not null default now()
);
comment on table public.meyvanguard_heroes is
  'MeyVanguard hero profiles (the Legion roll) — demo seats link user_id to Supabase Auth.';

-- ---------------------------------------------------------------- wards
create table public.meyvanguard_wards (
  id           uuid not null primary key default gen_random_uuid(),
  slug         text not null unique,
  name         text not null unique,
  region       text not null default '',
  heroes_count integer not null default 0 check (heroes_count >= 0),
  acts_count   integer not null default 0 check (acts_count >= 0),
  trend        text not null default '',
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);
comment on table public.meyvanguard_wards is
  'MeyVanguard wards — seeded board stats (Bellville mirrors the live Agency card).';

-- ---------------------------------------------------------------- services + reports + backs
create table public.meyvanguard_services (
  id         uuid not null primary key default gen_random_uuid(),
  ward_id    uuid not null references public.meyvanguard_wards (id) on delete cascade,
  name       text not null,
  status     text not null default 'OK' check (status in ('OK', 'Degraded', 'Down')),
  when_label text not null default '',
  sort_order integer not null default 0,
  unique (ward_id, name)
);
comment on table public.meyvanguard_services is
  'Ward service-board lines (Water, Electricity, Roads…) with live status.';

create table public.meyvanguard_reports (
  id         uuid not null primary key default gen_random_uuid(),
  ward_id    uuid not null references public.meyvanguard_wards (id) on delete cascade,
  service_id uuid references public.meyvanguard_services (id) on delete set null,
  hero_id    uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  detail     text not null check (length(detail) between 3 and 500),
  status     text not null default 'open' check (status in ('open', 'in progress', 'fixed')),
  created_at timestamptz not null default now()
);
comment on table public.meyvanguard_reports is
  'Fault reports from heroes — move open → in progress → fixed on the service board.';

create table public.meyvanguard_report_backs (
  id         uuid not null primary key default gen_random_uuid(),
  service_id uuid not null references public.meyvanguard_services (id) on delete cascade,
  hero_id    uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (service_id, hero_id)
);
comment on table public.meyvanguard_report_backs is
  'Heroes backing a service repair — one back per hero per service.';

-- ---------------------------------------------------------------- council: issues, delegations, votes
create table public.meyvanguard_issues (
  id         uuid not null primary key default gen_random_uuid(),
  slug       text not null unique,
  title      text not null,
  body       text not null default '',
  topic      text not null default 'general',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
comment on table public.meyvanguard_issues is
  'Council issues heroes vote on (Community Realm, weighted in the constitution).';

create table public.meyvanguard_delegations (
  id                uuid not null primary key default gen_random_uuid(),
  hero_id           uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  mode              text not null check (mode in ('self', 'hero', 'ai')),
  delegate_hero_id  uuid references public.meyvanguard_heroes (id) on delete set null,
  ai_proxy          text,
  topic             text not null default 'general',
  revoked_at        timestamptz,
  created_at        timestamptz not null default now(),
  check (
    (mode = 'hero' and delegate_hero_id is not null and ai_proxy is null) or
    (mode = 'ai' and ai_proxy is not null and delegate_hero_id is null) or
    (mode = 'self' and delegate_hero_id is null and ai_proxy is null)
  )
);
comment on table public.meyvanguard_delegations is
  'Liquid-democracy delegations — per-topic, transitive in law, revocable (revoked_at). One active per hero+topic.';
create unique index meyvanguard_delegations_active_idx
  on public.meyvanguard_delegations (hero_id, topic) where revoked_at is null;

create table public.meyvanguard_votes (
  id         uuid not null primary key default gen_random_uuid(),
  hero_id    uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  issue_id   uuid not null references public.meyvanguard_issues (id) on delete cascade,
  choice     text not null check (choice in ('for', 'against')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (hero_id, issue_id)
);
comment on table public.meyvanguard_votes is
  'Council votes — one per hero per issue, changeable; tallies derive from rows.';

-- ---------------------------------------------------------------- call: squads + signups
create table public.meyvanguard_squads (
  id          uuid not null primary key default gen_random_uuid(),
  ward_id     uuid references public.meyvanguard_wards (id) on delete set null,
  leader_id   uuid references public.meyvanguard_heroes (id) on delete set null,
  name        text not null,
  looking_for text not null default '',
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);
comment on table public.meyvanguard_squads is
  'Squads on the Call board — a team of heroes around a campaign, led by a named hero.';

create table public.meyvanguard_squad_signups (
  id         uuid not null primary key default gen_random_uuid(),
  squad_id   uuid not null references public.meyvanguard_squads (id) on delete cascade,
  hero_id    uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (squad_id, hero_id)
);
comment on table public.meyvanguard_squad_signups is
  'Squad-up hand-raises — one per hero per squad; board counts derive from rows.';

-- ---------------------------------------------------------------- academy: modules + progress
create table public.meyvanguard_modules (
  id         uuid not null primary key default gen_random_uuid(),
  n          text not null unique,
  title      text not null,
  minutes    integer not null check (minutes > 0),
  body       text not null default '',
  unlock     text not null default 'Recruit',
  sort_order integer not null default 0
);
comment on table public.meyvanguard_modules is
  'Academy curriculum — the six modules, unlocked sequentially per hero.';

create table public.meyvanguard_module_progress (
  id           uuid not null primary key default gen_random_uuid(),
  hero_id      uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  module_id    uuid not null references public.meyvanguard_modules (id) on delete cascade,
  started_at   timestamptz not null default now(),
  completed_at timestamptz,
  unique (hero_id, module_id)
);
comment on table public.meyvanguard_module_progress is
  'Per-hero module progress — Start writes started_at, Complete writes completed_at; next module unlocks.';

-- ---------------------------------------------------------------- RLS
do $$
declare
  t text;
  public_tables text[] := array[
    'meyvanguard_heroes', 'meyvanguard_wards', 'meyvanguard_services',
    'meyvanguard_issues', 'meyvanguard_squads', 'meyvanguard_modules'
  ];
  open_tables text[] := array[
    'meyvanguard_reports', 'meyvanguard_report_backs', 'meyvanguard_votes',
    'meyvanguard_squad_signups', 'meyvanguard_module_progress'
  ];
begin
  foreach t in array public_tables loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select on table public.%I to anon, authenticated', t);
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_public_read', t);
  end loop;
  foreach t in array open_tables loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select on table public.%I to anon', t);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_public_read', t);
  end loop;
end $$;

-- Hero-owned writes: the profile row must belong to the caller.
create policy meyvanguard_delegations_own_insert on public.meyvanguard_delegations
  for insert to authenticated
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_delegations.hero_id and h.user_id = auth.uid()));
create policy meyvanguard_delegations_own_update on public.meyvanguard_delegations
  for update to authenticated
  using (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_delegations.hero_id and h.user_id = auth.uid()))
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_delegations.hero_id and h.user_id = auth.uid()));

create policy meyvanguard_votes_own_insert on public.meyvanguard_votes
  for insert to authenticated
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_votes.hero_id and h.user_id = auth.uid()));
create policy meyvanguard_votes_own_update on public.meyvanguard_votes
  for update to authenticated
  using (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_votes.hero_id and h.user_id = auth.uid()))
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_votes.hero_id and h.user_id = auth.uid()));
create policy meyvanguard_votes_own_delete on public.meyvanguard_votes
  for delete to authenticated
  using (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_votes.hero_id and h.user_id = auth.uid()));

create policy meyvanguard_signups_own_insert on public.meyvanguard_squad_signups
  for insert to authenticated
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_squad_signups.hero_id and h.user_id = auth.uid()));
create policy meyvanguard_signups_own_delete on public.meyvanguard_squad_signups
  for delete to authenticated
  using (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_squad_signups.hero_id and h.user_id = auth.uid()));

create policy meyvanguard_progress_own_insert on public.meyvanguard_module_progress
  for insert to authenticated
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_module_progress.hero_id and h.user_id = auth.uid()));
create policy meyvanguard_progress_own_update on public.meyvanguard_module_progress
  for update to authenticated
  using (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_module_progress.hero_id and h.user_id = auth.uid()))
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_module_progress.hero_id and h.user_id = auth.uid()));

create policy meyvanguard_backs_own_insert on public.meyvanguard_report_backs
  for insert to authenticated
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_report_backs.hero_id and h.user_id = auth.uid()));
create policy meyvanguard_backs_own_delete on public.meyvanguard_report_backs
  for delete to authenticated
  using (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_report_backs.hero_id and h.user_id = auth.uid()));

create policy meyvanguard_reports_own_insert on public.meyvanguard_reports
  for insert to authenticated
  with check (exists (select 1 from public.meyvanguard_heroes h where h.id = meyvanguard_reports.hero_id and h.user_id = auth.uid()));
create policy meyvanguard_reports_advance on public.meyvanguard_reports
  for update to authenticated
  using (exists (
    select 1 from public.meyvanguard_heroes h
    where h.id = meyvanguard_reports.hero_id and h.user_id = auth.uid()
  ) or exists (
    select 1 from public.meyvanguard_heroes h
    where h.user_id = auth.uid() and h.rank in ('S', 'A')
  ))
  with check (exists (
    select 1 from public.meyvanguard_heroes h
    where h.id = meyvanguard_reports.hero_id and h.user_id = auth.uid()
  ) or exists (
    select 1 from public.meyvanguard_heroes h
    where h.user_id = auth.uid() and h.rank in ('S', 'A')
  ));

-- Delegations are readable only by signed-in heroes (own state +
-- picker context); anon gets no delegation rows, the roll stays private.
alter table public.meyvanguard_delegations enable row level security;
revoke all on table public.meyvanguard_delegations from anon, authenticated;
grant select, insert, update on table public.meyvanguard_delegations to authenticated;
drop policy if exists meyvanguard_delegations_public_read on public.meyvanguard_delegations;
create policy meyvanguard_delegations_read on public.meyvanguard_delegations
  for select to authenticated using (true);

create index meyvanguard_reports_ward_idx on public.meyvanguard_reports (ward_id, created_at desc);
create index meyvanguard_votes_issue_idx on public.meyvanguard_votes (issue_id);
create index meyvanguard_signups_squad_idx on public.meyvanguard_squad_signups (squad_id);
create index meyvanguard_progress_hero_idx on public.meyvanguard_module_progress (hero_id);

-- ---------------------------------------------------------------- seed: heroes (Legion roll)
insert into public.meyvanguard_heroes (slug, name, handle, town, rank, skill, looking_for) values
  ('nomsa-d', 'Nomsa D.', '@nomsa', 'Bellville', 'S', 'Grid & water repairs', 'A Squad for the water mains'),
  ('pieter-v', 'Pieter V.', '@pieter', 'Brackenfell', 'B', 'Night patrols, street lighting', 'Any Squad — weeknights'),
  ('ayanda-m', 'Ayanda M.', '@ayanda', 'Stellenbosch', 'A', 'Kitchens & care work', 'A Squad to feed the ward'),
  ('jan-p', 'Jan P.', '@janp', 'Kraaifontein', 'A', 'Trees, soil, waste', 'A Squad for the winter drive'),
  ('sara-k', 'Sara K.', '@sara', 'Durbanville', 'B', 'Tutoring, the ledger', 'A Squad to teach and record'),
  ('sipho-n', 'Sipho N.', '@sipho', 'Observatory', 'C', 'Stormwater, tools', 'A Squad for the rainy season');

-- ---------------------------------------------------------------- seed: wards + services
insert into public.meyvanguard_wards (slug, name, region, heroes_count, acts_count, trend, sort_order) values
  ('bellville', 'Bellville', 'Ward · Cape Town Metro', 412, 84, '+18%', 1),
  ('kraaifontein', 'Kraaifontein', 'Cape Town Metro', 0, 0, '', 2),
  ('stellenbosch', 'Stellenbosch', 'Stellenbosch Municipality', 0, 0, '', 3),
  ('brackenfell', 'Brackenfell', 'Cape Town Metro', 0, 0, '', 4),
  ('durbanville', 'Durbanville', 'Cape Town Metro', 0, 0, '', 5),
  ('observatory', 'Observatory', 'City of Cape Town', 0, 0, '', 6);

insert into public.meyvanguard_services (ward_id, name, status, when_label, sort_order)
select w.id, v.name, v.status, v.when_label, v.sort_order
from public.meyvanguard_wards w
join (values
  ('Water', 'OK', '2h ago', 1),
  ('Electricity', 'Degraded', '1d ago', 2),
  ('Roads', 'Down', '3d ago', 3),
  ('Street lighting', 'Degraded', '1d ago', 4),
  ('Waste collection', 'OK', '5h ago', 5),
  ('Safety & patrols', 'OK', '30m ago', 6)
) as v(name, status, when_label, sort_order) on w.slug = 'bellville';

-- ---------------------------------------------------------------- seed: squads (Call board)
insert into public.meyvanguard_squads (ward_id, leader_id, name, looking_for, sort_order)
select w.id, h.id, v.name, v.looking_for, v.sort_order
from (values
  ('nomsa-d', 'bellville', 'Grid & water repairs', 'A Squad for the water mains', 1),
  ('pieter-v', 'brackenfell', 'Night patrols, street lighting', 'Any Squad — weeknights', 2),
  ('ayanda-m', 'stellenbosch', 'Kitchens & care work', 'A Squad to feed the ward', 3),
  ('jan-p', 'kraaifontein', 'Trees, soil, waste', 'A Squad for the winter drive', 4),
  ('sara-k', 'durbanville', 'Tutoring, the ledger', 'A Squad to teach and record', 5),
  ('sipho-n', 'observatory', 'Stormwater, tools', 'A Squad for the rainy season', 6)
) as v(hero_slug, ward_slug, name, looking_for, sort_order)
join public.meyvanguard_heroes h on h.slug = v.hero_slug
join public.meyvanguard_wards w on w.slug = v.ward_slug;

-- ---------------------------------------------------------------- seed: issues (Council)
insert into public.meyvanguard_issues (slug, title, body, topic, sort_order) values
  ('open-ledger-ward-budget', 'Open the ward budget ledger', 'Publish every cent of ward spend in the open ledger before the next budget vote.', 'ledger', 1),
  ('borehole-first', 'Boreholes before roads', 'Put the ward''s first capital rand into water — boreholes and mains — ahead of road resurfacing.', 'water', 2),
  ('night-patrol-funding', 'Fund the weeknight patrols', 'Pay for lighting and weeknight patrol rosters from the ward budget.', 'safety', 3);

-- ---------------------------------------------------------------- seed: academy modules
insert into public.meyvanguard_modules (n, title, minutes, body, unlock, sort_order) values
  ('01', 'Liquid Democracy 101', 8, 'How voting, delegation and recall actually work.', 'Recruit', 1),
  ('02', 'Found an Agency', 10, 'Start your own, or join the one on your street.', 'Recruit', 2),
  ('03', 'Run a Campaign', 12, 'Scope a job, price it, set the quorum it needs.', 'Organizer', 3),
  ('04', 'Stand a Squad', 15, 'Build a team of heroes around a mission.', 'Organizer', 4),
  ('05', 'Absorb & Return Power', 18, 'Take real authority — then hand it back.', 'Leader', 5),
  ('06', 'The Avatar & the Vision', 20, 'The founding vision, and the hand that guards it.', 'Hero', 6);

-- ---------------------------------------------------------------- seed: lived rows (tallies + counts start real)
insert into public.meyvanguard_votes (hero_id, issue_id, choice)
select h.id, i.id, v.choice
from (values
  ('nomsa-d', 'open-ledger-ward-budget', 'for'),
  ('pieter-v', 'open-ledger-ward-budget', 'for'),
  ('jan-p', 'borehole-first', 'for'),
  ('ayanda-m', 'borehole-first', 'against'),
  ('sara-k', 'night-patrol-funding', 'for')
) as v(hero_slug, issue_slug, choice)
join public.meyvanguard_heroes h on h.slug = v.hero_slug
join public.meyvanguard_issues i on i.slug = v.issue_slug;

insert into public.meyvanguard_delegations (hero_id, mode, delegate_hero_id, ai_proxy, topic)
select h.id, 'hero', d.id, null, 'general'
from public.meyvanguard_heroes h
join public.meyvanguard_heroes d on d.slug = 'nomsa-d'
where h.slug = 'sipho-n';

insert into public.meyvanguard_delegations (hero_id, mode, ai_proxy, topic)
select h.id, 'ai', 'steward', 'water'
from public.meyvanguard_heroes h where h.slug = 'jan-p';

insert into public.meyvanguard_squad_signups (squad_id, hero_id)
select s.id, h.id
from (values
  ('Grid & water repairs', 'sipho-n'),
  ('Grid & water repairs', 'jan-p'),
  ('Kitchens & care work', 'sara-k'),
  ('Night patrols, street lighting', 'sipho-n')
) as v(squad_name, hero_slug)
join public.meyvanguard_squads s on s.name = v.squad_name
join public.meyvanguard_heroes h on h.slug = v.hero_slug;

insert into public.meyvanguard_report_backs (service_id, hero_id)
select sv.id, h.id
from (values
  ('Water', 'jan-p'),
  ('Roads', 'nomsa-d'),
  ('Roads', 'pieter-v'),
  ('Electricity', 'ayanda-m')
) as v(service_name, hero_slug)
join public.meyvanguard_services sv on sv.name = v.service_name
join public.meyvanguard_heroes h on h.slug = v.hero_slug;

insert into public.meyvanguard_reports (ward_id, service_id, hero_id, detail, status)
select w.id, sv.id, h.id, 'Pothole cluster at Weltevreden & Old Oak — cones out, repair crew booked.', 'in progress'
from public.meyvanguard_wards w
join public.meyvanguard_services sv on sv.ward_id = w.id and sv.name = 'Roads'
join public.meyvanguard_heroes h on h.slug = 'nomsa-d'
where w.slug = 'bellville';

insert into public.meyvanguard_module_progress (hero_id, module_id, started_at, completed_at)
select h.id, m.id, now() - interval '2 days', now() - interval '2 days'
from (values ('nomsa-d', '01'), ('nomsa-d', '02'), ('sipho-n', '01')) as v(hero_slug, module_n)
join public.meyvanguard_heroes h on h.slug = v.hero_slug
join public.meyvanguard_modules m on m.n = v.module_n;

insert into public.meyvanguard_module_progress (hero_id, module_id, started_at, completed_at)
select h.id, m.id, now() - interval '3 hours', null
from public.meyvanguard_heroes h
join public.meyvanguard_modules m on m.n = '03'
where h.slug = 'nomsa-d';
