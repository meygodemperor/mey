-- meygateway_enterprise_status: honest deployment state per enterprise
-- eye for the MeyGateway app. 'live' rows carry the deployed subdomain;
-- 'building' = an app exists in progress; 'founding' = founding-round
-- stage, no public app yet. Seeded 2026-12-17 from live probes:
-- meyfoundry/meyhero/meyavatar/meyvanguard .meyempire.com answered 200;
-- meyagency is under construction (parallel build); meypower.meyempire.com
-- did not resolve, so MeySuperpower stays 'building' with no live link.
--
-- RLS: enabled + forced, public read (status is public information),
-- no write policies — owner updates via dashboard / service role.

create table public.meygateway_enterprise_status (
  element text primary key check (
    element in (
      'fire','earth','water','air','sun','sky','abyss','shadow','cross','lightning','tree','wheel'
    )
  ),
  status text not null check (status in ('live','building','founding')),
  live_url text,
  updated_at timestamptz not null default now(),
  check ((status = 'live') = (live_url is not null))
);

alter table public.meygateway_enterprise_status enable row level security;
alter table public.meygateway_enterprise_status force row level security;

create policy meygateway_enterprise_status_public_read
  on public.meygateway_enterprise_status
  for select
  to anon, authenticated
  using (true);

insert into public.meygateway_enterprise_status (element, status, live_url) values
  ('fire',      'building', null),
  ('earth',     'live',     'https://meyfoundry.meyempire.com'),
  ('water',     'live',     'https://meyhero.meyempire.com'),
  ('air',       'founding', null),
  ('sun',       'live',     'https://meyavatar.meyempire.com'),
  ('sky',       'founding', null),
  ('abyss',     'live',     'https://meyvanguard.meyempire.com'),
  ('shadow',    'founding', null),
  ('cross',     'founding', null),
  ('lightning', 'building', null),
  ('tree',      'founding', null),
  ('wheel',     'founding', null)
on conflict (element) do nothing;
