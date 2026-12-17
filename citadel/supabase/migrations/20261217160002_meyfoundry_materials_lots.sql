-- MeyFoundry materials + lots. A material is a stock line (plasteel,
-- carbon weave, servo motors…); a lot is one received batch of it with
-- its own lot code and received cost. On-hand/reserved/available are NOT
-- stored — they derive from meyfoundry_ledger (migration 05, view 07).
-- unit_cost_cents is the catalogue cost stamped onto new order lines;
-- lot cost wins on receipts (latest lot cost, see receive_lot RPC).

create table if not exists public.meyfoundry_materials (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique check (sku ~ '^[A-Z0-9][A-Z0-9-]*$'),
  name text not null,
  unit text not null check (unit in ('kg', 'm', 'pc', 'L')),
  unit_cost_cents integer not null default 0 check (unit_cost_cents >= 0),
  reorder_threshold numeric not null default 0 check (reorder_threshold >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.meyfoundry_lots (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references public.meyfoundry_materials (id) on delete cascade,
  lot_code text not null check (lot_code <> ''),
  supplier text not null default '',
  qty_received numeric not null check (qty_received > 0),
  unit_cost_cents integer not null default 0 check (unit_cost_cents >= 0),
  note text not null default '',
  received_at timestamptz not null default now(),
  received_by uuid references public.meyfoundry_profiles (id) on delete set null,
  unique (material_id, lot_code)
);

create index if not exists meyfoundry_lots_material_idx
  on public.meyfoundry_lots (material_id, received_at);
