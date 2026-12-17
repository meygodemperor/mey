-- MeySaviour shelters, stock and after-action reviews. Occupancy and
-- stock levels are derived: opening/current sums over append-only
-- movement rows, never a hand-kept counter that can drift.

create table public.meysaviour_shelters (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  area_name text not null default '',
  capacity_beds int not null check (capacity_beds > 0),
  facilities text not null default '',
  contact_label text not null default '',
  created_at timestamptz not null default now()
);

create table public.meysaviour_shelter_movements (
  id uuid primary key default gen_random_uuid(),
  shelter_id uuid not null references public.meysaviour_shelters (id) on delete cascade,
  delta_beds int not null check (delta_beds <> 0),
  reason text not null default '',
  moved_at timestamptz not null default now(),
  recorded_by uuid,
  created_at timestamptz not null default now()
);
create index meysaviour_shelter_movements_shelter_idx
  on public.meysaviour_shelter_movements (shelter_id, moved_at desc);

create table public.meysaviour_stock_items (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  unit text not null default '',
  opening_qty numeric not null default 0,
  reorder_level numeric not null default 0,
  created_at timestamptz not null default now()
);

create table public.meysaviour_stock_movements (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.meysaviour_stock_items (id) on delete cascade,
  shelter_id uuid references public.meysaviour_shelters (id) on delete set null,
  delta_qty numeric not null check (delta_qty <> 0),
  reason text not null default '',
  moved_at timestamptz not null default now(),
  recorded_by uuid,
  created_at timestamptz not null default now()
);
create index meysaviour_stock_movements_item_idx
  on public.meysaviour_stock_movements (item_id, moved_at desc);

create table public.meysaviour_reviews (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.meysaviour_incidents (id) on delete cascade,
  author_user_id uuid,
  author_label text not null default '',
  effectiveness int not null check (effectiveness between 1 and 5),
  summary text not null default '',
  lessons text not null default '',
  filed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index meysaviour_reviews_incident_idx on public.meysaviour_reviews (incident_id, filed_at desc);

alter table public.meysaviour_shelters enable row level security;
alter table public.meysaviour_shelter_movements enable row level security;
alter table public.meysaviour_stock_items enable row level security;
alter table public.meysaviour_stock_movements enable row level security;
alter table public.meysaviour_reviews enable row level security;
