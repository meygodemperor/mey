-- MeyHeroix core: hero profiles + badge catalogue (FK roots — no deps).
-- Impact Score is NEVER stored here; it is summed from meyheroix_impact_ledger.

create table if not exists public.meyheroix_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]*$'),
  display_name text not null,
  title_line text not null default '',
  persona text not null default '',
  location text not null default '',
  avatar_url text,
  joined_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.meyheroix_badges (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  blurb text not null default '',
  sort int not null default 0
);

create table if not exists public.meyheroix_hero_badges (
  hero_id uuid not null references public.meyheroix_profiles (id) on delete cascade,
  badge_id uuid not null references public.meyheroix_badges (id) on delete cascade,
  awarded_at timestamptz not null default now(),
  primary key (hero_id, badge_id)
);

create index if not exists meyheroix_hero_badges_badge_idx
  on public.meyheroix_hero_badges (badge_id);
