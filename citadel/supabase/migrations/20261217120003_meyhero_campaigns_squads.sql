-- MeyHero campaigns + applications (the celebrity-campaign funnel) +
-- squads + notifications. The old waitlist merged in here: kind='waitlist'
-- rows carry no campaign; kind='campaign' rows apply to join as a campaign
-- hero. Accepting an application creates the applicant's hero profile
-- (route handler, service client) and stamps hero_id back on the row.
-- Squads are campaign crews heroes join for a deed run (persisted rows).

create table if not exists public.meyhero_campaigns (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  brief text not null default '',
  target_kind text not null default 'heroes',
  status text not null default 'open' check (status in ('open', 'closed')),
  commons_query text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.meyhero_applications (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references public.meyhero_campaigns (id) on delete set null,
  kind text not null check (kind in ('campaign', 'waitlist')),
  email text not null,
  name text not null default '',
  handle text not null default '',
  city text not null default '',
  path text not null default 'Guardian'
    check (path in ('Guardian', 'Sage', 'Spark', 'Warden')),
  message text not null default '',
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined')),
  hero_id uuid references public.meyhero_profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists meyhero_applications_status_idx
  on public.meyhero_applications (status, created_at desc);
create index if not exists meyhero_applications_email_idx
  on public.meyhero_applications (lower(email));

create table if not exists public.meyhero_squads (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references public.meyhero_campaigns (id) on delete set null,
  name text not null,
  brief text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.meyhero_squad_signups (
  squad_id uuid not null references public.meyhero_squads (id) on delete cascade,
  hero_id uuid not null references public.meyhero_profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (squad_id, hero_id)
);

create index if not exists meyhero_squad_signups_hero_idx
  on public.meyhero_squad_signups (hero_id);

create table if not exists public.meyhero_notifications (
  id uuid primary key default gen_random_uuid(),
  hero_id uuid not null references public.meyhero_profiles (id) on delete cascade,
  kind text not null default '',
  text text not null default '',
  href text not null default '',
  actor_id uuid references public.meyhero_profiles (id) on delete set null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists meyhero_notifications_hero_idx
  on public.meyhero_notifications (hero_id, created_at desc);
