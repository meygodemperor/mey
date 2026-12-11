-- ============================================================================
-- Migration: meyvanguard_hero_core
-- Purpose:   Hero identity completion + the acts/points engine — profile
--            ward/corps/avatar/weight inputs, act ledger (pending ->
--            verified at neighbour quorum), endorsements, points minted
--            at verification, badges, rank thresholds, stewardship
--            offices, notifications, and the avatar bucket.
-- Notes:     Rank is DERIVED from the ledger (never stored as truth);
--            the stored heroes.rank column stays only for legacy reads.
--            Weight inputs feed the Council formula (see council SQL).
-- ============================================================================

alter table public.meyvanguard_heroes
  add column if not exists ward_id uuid references public.meyvanguard_wards (id) on delete set null,
  add column if not exists corps text not null default '',
  add column if not exists display_name text not null default '',
  add column if not exists avatar_path text,
  add column if not exists stake integer not null default 10 check (stake between 0 and 100),
  add column if not exists competence integer not null default 10 check (competence between 0 and 100),
  add column if not exists trust_score integer not null default 10 check (trust_score between 0 and 100),
  add column if not exists age_years integer not null default 0 check (age_years between 0 and 60),
  add column if not exists is_custodian boolean not null default false,
  add column if not exists is_mentor boolean not null default false,
  add column if not exists open_to_squad boolean not null default true;
comment on column public.meyvanguard_heroes.is_custodian is
  'The Avatar Vision custodian seat — may veto Party Realm issues (Clause 32).';
comment on column public.meyvanguard_heroes.ward_id is
  'The hero''s ward (Agency territory) — ward counts derive from this.';
create index meyvanguard_heroes_ward_idx on public.meyvanguard_heroes (ward_id);

create table public.meyvanguard_actions (
  id          uuid not null primary key default gen_random_uuid(),
  hero_id     uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  ward_id     uuid references public.meyvanguard_wards (id) on delete set null,
  title       text not null check (length(title) between 3 and 200),
  kind        text not null default 'other' check (kind in ('repair', 'care', 'patrol', 'teach', 'build', 'vigil', 'other')),
  detail      text not null default '' check (length(detail) <= 1000),
  tags        text[] not null default '{}',
  points      integer not null check (points > 0),
  status      text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  quorum      integer not null default 2 check (quorum >= 1),
  verified_at timestamptz,
  created_at  timestamptz not null default now()
);
comment on table public.meyvanguard_actions is
  'Acts ledger — logged pending, verified ONLY at quorum of distinct neighbour endorsements; points mint then.';
create index meyvanguard_actions_hero_idx on public.meyvanguard_actions (hero_id, created_at desc);
create index meyvanguard_actions_status_idx on public.meyvanguard_actions (status, created_at desc);

create table public.meyvanguard_action_endorsements (
  id         uuid not null primary key default gen_random_uuid(),
  action_id  uuid not null references public.meyvanguard_actions (id) on delete cascade,
  hero_id    uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (action_id, hero_id)
);
comment on table public.meyvanguard_action_endorsements is
  'Neighbour endorsements of a pending act — unique per hero+act; no self-endorsement (trigger below).';

create or replace function public.meyvanguard_guard_endorsement() returns trigger
  language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.meyvanguard_actions a where a.id = new.action_id and a.hero_id = new.hero_id) then
    raise exception 'a hero cannot endorse their own act' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger meyvanguard_guard_endorsement_trg before insert on public.meyvanguard_action_endorsements
  for each row execute function public.meyvanguard_guard_endorsement();

create table public.meyvanguard_points_ledger (
  id         uuid not null primary key default gen_random_uuid(),
  hero_id    uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  action_id  uuid not null unique references public.meyvanguard_actions (id) on delete cascade,
  points     integer not null check (points > 0),
  created_at timestamptz not null default now()
);
comment on table public.meyvanguard_points_ledger is
  'Points minted at act verification — rank derives from SUM(points) per hero.';

create table public.meyvanguard_badges (
  id          uuid not null primary key default gen_random_uuid(),
  slug        text not null unique,
  label       text not null,
  description text not null default '',
  sort_order  integer not null default 0
);
create table public.meyvanguard_hero_badges (
  id         uuid not null primary key default gen_random_uuid(),
  hero_id    uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  badge_id   uuid not null references public.meyvanguard_badges (id) on delete cascade,
  context    text not null default '',
  awarded_at timestamptz not null default now(),
  unique (hero_id, badge_id)
);
create table public.meyvanguard_rank_config (
  rank       text not null primary key check (rank in ('S', 'A', 'B', 'C', 'D')),
  min_points integer not null check (min_points >= 0),
  sort_order integer not null default 0
);
comment on table public.meyvanguard_rank_config is 'Rank thresholds over ledger points — S/A/B/C derived server-side.';

create table public.meyvanguard_offices (
  id          uuid not null primary key default gen_random_uuid(),
  hero_id     uuid not null references public.meyvanguard_heroes (id) on delete cascade,
  office      text not null,
  agency_name text not null default '',
  started_on  date,
  ended_on    date,
  note        text not null default '',
  created_at  timestamptz not null default now()
);
comment on table public.meyvanguard_offices is 'Stewardship offices held (Part II) — recall events recorded in note.';
