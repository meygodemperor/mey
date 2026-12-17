-- MeyFoundry loadouts: a hero profile's equipped catalogue (the
-- character loadout planner). Slots are worn/carried/stowed words the
-- planner groups by; the graph/chain surface renders hero -> loadout ->
-- items from these rows. Assignment quantity is per slot line.

create table if not exists public.meyfoundry_loadouts (
  id uuid primary key default gen_random_uuid(),
  hero_profile_id uuid not null references public.meyfoundry_profiles (id) on delete cascade,
  created_by uuid references public.meyfoundry_profiles (id) on delete set null,
  name text not null,
  note text not null default '',
  created_at timestamptz not null default now(),
  unique (hero_profile_id, name)
);

create table if not exists public.meyfoundry_loadout_items (
  id uuid primary key default gen_random_uuid(),
  loadout_id uuid not null references public.meyfoundry_loadouts (id) on delete cascade,
  item_id uuid not null references public.meyfoundry_items (id) on delete cascade,
  slot text not null default 'carried'
    check (slot in ('worn', 'carried', 'stowed')),
  qty integer not null default 1 check (qty > 0),
  assigned_by uuid references public.meyfoundry_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (loadout_id, item_id, slot)
);

create index if not exists meyfoundry_loadout_items_loadout_idx
  on public.meyfoundry_loadout_items (loadout_id, slot);
