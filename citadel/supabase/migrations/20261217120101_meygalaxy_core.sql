-- MeyGalaxy core: profiles + target-world dossier library.
-- Worlds: public-read library (catalogue snapshot rows from NASA JPL SBDB,
-- fetched 2026-12-17 — see 20261217120105 seed; api.le-systeme-solaire.net
-- probed 2026-12-17 returned HTTP 401 key-required, not used). User-added
-- worlds are owner-scoped for writes. FK order: none (roots).

create table public.meygalaxy_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'researcher' check (role in ('researcher', 'reviewer')),
  display_name text not null default '',
  created_at timestamptz not null default now()
);

create table public.meygalaxy_worlds (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  kind text not null default 'catalogue' check (kind in ('catalogue', 'user')),
  designation text,
  class text,
  diameter_km numeric,
  density_g_cm3 numeric,
  abs_mag_h numeric,
  albedo numeric,
  rotation_h numeric,
  orbit_period_d numeric,
  semimajor_au numeric,
  eccentricity numeric,
  inclination_deg numeric,
  source text not null,
  source_fetched_on date,
  source_ref text,
  owner_id uuid references auth.users (id) on delete cascade,
  notes text not null default '',
  created_at timestamptz not null default now(),
  check (kind = 'catalogue' or owner_id is not null)
);

create index meygalaxy_worlds_owner_idx on public.meygalaxy_worlds (owner_id);

alter table public.meygalaxy_profiles enable row level security;
alter table public.meygalaxy_worlds enable row level security;

-- profiles: readable by any signed-in seat (author names), writable own row.
create policy meygalaxy_profiles_select on public.meygalaxy_profiles
  for select to authenticated using ((select auth.uid()) is not null);
create policy meygalaxy_profiles_insert on public.meygalaxy_profiles
  for insert to authenticated with check (id = (select auth.uid()));
create policy meygalaxy_profiles_update on public.meygalaxy_profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- worlds: the library is public-read; writes are owner-scoped.
create policy meygalaxy_worlds_select on public.meygalaxy_worlds
  for select using (true);
create policy meygalaxy_worlds_insert on public.meygalaxy_worlds
  for insert to authenticated
  with check (owner_id = (select auth.uid()) and kind = 'user');
create policy meygalaxy_worlds_update on public.meygalaxy_worlds
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy meygalaxy_worlds_delete on public.meygalaxy_worlds
  for delete to authenticated using (owner_id = (select auth.uid()));

comment on table public.meygalaxy_worlds is
  'Target-world dossiers. Catalogue rows are a labelled JPL SBDB snapshot (source + fetched date on every row); user rows are owner-added.';
