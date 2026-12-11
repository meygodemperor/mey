-- MeyHeroix engine: challenges + objectives, progress, the append-only
-- impact ledger (the ONLY source of Impact Score), and notifications.
-- Ledger weights: deed_verified = deed.impact_points (minted when a deed is
-- logged/verified), objective_completed = objective.points,
-- challenge_completed = challenge.bonus_points,
-- support_received = 2, inspired_received = 1 (weighted less, by design).
-- Unique (hero, kind, ref) guards make every mint idempotent under retries.

create table if not exists public.meyheroix_challenges (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  blurb text not null default '',
  category text not null default 'Community',
  difficulty text not null default 'Moderate',
  bonus_points int not null default 0 check (bonus_points >= 0),
  photo_url text,
  commons_query text not null default '',
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.meyheroix_objectives (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.meyheroix_challenges (id) on delete cascade,
  title text not null,
  detail text not null default '',
  points int not null default 0 check (points >= 0),
  sort int not null default 0
);

create index if not exists meyheroix_objectives_challenge_idx
  on public.meyheroix_objectives (challenge_id, sort);

create table if not exists public.meyheroix_challenge_progress (
  id uuid primary key default gen_random_uuid(),
  hero_id uuid not null references public.meyheroix_profiles (id) on delete cascade,
  challenge_id uuid not null references public.meyheroix_challenges (id) on delete cascade,
  status text not null default 'accepted' check (status in ('accepted', 'completed')),
  accepted_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (hero_id, challenge_id)
);

create table if not exists public.meyheroix_objective_progress (
  id uuid primary key default gen_random_uuid(),
  progress_id uuid not null references public.meyheroix_challenge_progress (id) on delete cascade,
  objective_id uuid not null references public.meyheroix_objectives (id) on delete cascade,
  hero_id uuid not null references public.meyheroix_profiles (id) on delete cascade,
  done_at timestamptz not null default now(),
  unique (progress_id, objective_id)
);

create table if not exists public.meyheroix_impact_ledger (
  id uuid primary key default gen_random_uuid(),
  hero_id uuid not null references public.meyheroix_profiles (id) on delete cascade,
  kind text not null check (kind in (
    'deed_verified', 'objective_completed', 'challenge_completed',
    'support_received', 'inspired_received'
  )),
  points int not null check (points <> 0),
  ref_type text not null default '',
  ref_id uuid,
  actor_id uuid references public.meyheroix_profiles (id) on delete set null,
  note text not null default '',
  created_at timestamptz not null default now()
);

-- Idempotency: one mint per (hero, kind, ref, actor-or-null). Ref-less
-- kinds (none today) fall back to the plain triple.
create unique index if not exists meyheroix_ledger_idem_actor_idx
  on public.meyheroix_impact_ledger (hero_id, kind, ref_type, ref_id, actor_id)
  where ref_id is not null and actor_id is not null;
create unique index if not exists meyheroix_ledger_idem_idx
  on public.meyheroix_impact_ledger (hero_id, kind, ref_type, ref_id)
  where ref_id is not null and actor_id is null;

create index if not exists meyheroix_ledger_hero_idx
  on public.meyheroix_impact_ledger (hero_id, created_at desc);

create table if not exists public.meyheroix_notifications (
  id uuid primary key default gen_random_uuid(),
  hero_id uuid not null references public.meyheroix_profiles (id) on delete cascade,
  kind text not null default 'info',
  title text not null,
  body text not null default '',
  ref_type text not null default '',
  ref_id uuid,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists meyheroix_notifications_hero_idx
  on public.meyheroix_notifications (hero_id, created_at desc);

-- Realtime: feed, supports, challenge progress and alerts stream live.
alter publication supabase_realtime add table public.meyheroix_deeds;
alter publication supabase_realtime add table public.meyheroix_deed_reactions;
alter publication supabase_realtime add table public.meyheroix_objective_progress;
alter publication supabase_realtime add table public.meyheroix_challenge_progress;
alter publication supabase_realtime add table public.meyheroix_notifications;
alter publication supabase_realtime add table public.meyheroix_impact_ledger;
