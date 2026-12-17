-- MeyAgency quests + objectives. A quest lives in a world, carries a
-- place (text + optional lat/lng pin for the Places seat), a reward in
-- points (minted once to the completing hero at settlement), and an
-- outcome market: stakes open while status is open/in_play and settle
-- exactly once when the quest resolves completed or failed.

create table if not exists public.meyagency_quests (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references public.meyagency_worlds (id) on delete cascade,
  owner_id uuid not null references public.meyagency_profiles (id) on delete cascade,
  title text not null,
  brief text not null default '',
  place text not null default '',
  lat double precision,
  lng double precision,
  reward_points int not null default 50 check (reward_points between 5 and 500),
  status text not null default 'open'
    check (status in ('open', 'in_play', 'completed', 'failed', 'cancelled')),
  outcome text check (outcome in ('completed', 'failed')),
  deadline_at timestamptz,
  commons_query text not null default '',
  cover_url text,
  cover_credit text not null default '',
  client_op_id uuid unique,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists meyagency_quests_world_idx
  on public.meyagency_quests (world_id, created_at desc);
create index if not exists meyagency_quests_status_idx
  on public.meyagency_quests (status, created_at desc);

create table if not exists public.meyagency_objectives (
  id uuid primary key default gen_random_uuid(),
  quest_id uuid not null references public.meyagency_quests (id) on delete cascade,
  label text not null,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists meyagency_objectives_quest_idx
  on public.meyagency_objectives (quest_id, sort);
