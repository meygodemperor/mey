-- MeyHeroix content: deeds (the Heartbeat feed) + Support/Inspired reactions.
-- There is intentionally NO like table and NO follower table anywhere in
-- MeyHeroix — reactions are the only applause, and they carry ledger weight.
-- Deed photos: photo_url may be a Commons thumb resolved server-side from
-- commons_query, or an upload in the meyheroix-deeds bucket (photo_source).

create table if not exists public.meyheroix_deeds (
  id uuid primary key default gen_random_uuid(),
  hero_id uuid not null references public.meyheroix_profiles (id) on delete cascade,
  title text not null,
  story text not null default '',
  category text not null default 'Community',
  impact_points int not null default 0 check (impact_points >= 0),
  photo_url text,
  photo_credit text not null default '',
  photo_source text not null default 'commons' check (photo_source in ('commons', 'upload')),
  commons_query text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists meyheroix_deeds_created_idx
  on public.meyheroix_deeds (created_at desc);
create index if not exists meyheroix_deeds_hero_idx
  on public.meyheroix_deeds (hero_id, created_at desc);
create index if not exists meyheroix_deeds_category_idx
  on public.meyheroix_deeds (category);

-- Support and Inspired are the only two reactions. One row per actor+kind
-- per deed (unique) — toggling off deletes the row via the route handler.
create table if not exists public.meyheroix_deed_reactions (
  id uuid primary key default gen_random_uuid(),
  deed_id uuid not null references public.meyheroix_deeds (id) on delete cascade,
  actor_id uuid not null references public.meyheroix_profiles (id) on delete cascade,
  kind text not null check (kind in ('support', 'inspired')),
  created_at timestamptz not null default now(),
  unique (deed_id, actor_id, kind)
);

create index if not exists meyheroix_deed_reactions_deed_idx
  on public.meyheroix_deed_reactions (deed_id, kind);
