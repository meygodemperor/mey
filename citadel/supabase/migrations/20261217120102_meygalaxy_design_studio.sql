-- MeyGalaxy design studio: user-built parts catalogue + probe designs
-- (revisions) + design compositions. FK order: parts, designs (self-FK),
-- design_parts. All owner-scoped.

create table public.meygalaxy_parts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  kind text not null check (kind in (
    'structure', 'propulsion', 'power', 'compute', 'refinery', 'fabricator', 'sensor', 'comms')),
  mass_kg numeric not null check (mass_kg > 0),
  power_w numeric not null default 0 check (power_w >= 0),
  compute_gflops numeric not null default 0 check (compute_gflops >= 0),
  cost_units numeric not null default 0 check (cost_units >= 0),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table public.meygalaxy_designs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  revision int not null default 1 check (revision >= 1),
  parent_id uuid references public.meygalaxy_designs (id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'review')),
  summary text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.meygalaxy_design_parts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  design_id uuid not null references public.meygalaxy_designs (id) on delete cascade,
  part_id uuid not null references public.meygalaxy_parts (id) on delete restrict,
  qty int not null default 1 check (qty >= 1),
  unique (design_id, part_id)
);

create index meygalaxy_parts_owner_idx on public.meygalaxy_parts (owner_id);
create index meygalaxy_designs_owner_idx on public.meygalaxy_designs (owner_id);
create index meygalaxy_design_parts_design_idx on public.meygalaxy_design_parts (design_id);

alter table public.meygalaxy_parts enable row level security;
alter table public.meygalaxy_designs enable row level security;
alter table public.meygalaxy_design_parts enable row level security;

create policy meygalaxy_parts_owner on public.meygalaxy_parts
  for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy meygalaxy_designs_owner on public.meygalaxy_designs
  for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy meygalaxy_design_parts_owner on public.meygalaxy_design_parts
  for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
