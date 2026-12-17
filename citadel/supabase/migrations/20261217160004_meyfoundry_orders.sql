-- MeyFoundry fabrication orders + bill-of-materials lines.
-- Status machine (advanced ONLY by the meyfoundry_advance_order RPC,
-- migration 09 — attribution-stamped, ledger moves atomic with the flip):
--   design -> reserved -> in_forge -> quality_check -> delivered
--   quality_check -> in_forge (rework) · any open state -> cancelled
-- status_history is the append-only audit trail inside the row;
-- last_client_op_id makes offline replays idempotent.

create sequence if not exists public.meyfoundry_order_seq;

create table if not exists public.meyfoundry_orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code <> ''),
  item_id uuid references public.meyfoundry_items (id) on delete set null,
  hero_profile_id uuid references public.meyfoundry_profiles (id) on delete set null,
  created_by uuid references public.meyfoundry_profiles (id) on delete set null,
  title text not null,
  status text not null default 'design'
    check (status in ('design', 'reserved', 'in_forge', 'quality_check', 'delivered', 'cancelled')),
  status_by uuid references public.meyfoundry_profiles (id) on delete set null,
  status_at timestamptz,
  status_history jsonb not null default '[]'::jsonb,
  note text not null default '',
  client_op_id text unique,
  last_client_op_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists meyfoundry_orders_status_idx
  on public.meyfoundry_orders (status, created_at desc);
create index if not exists meyfoundry_orders_hero_idx
  on public.meyfoundry_orders (hero_profile_id, created_at desc);

create table if not exists public.meyfoundry_order_lines (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.meyfoundry_orders (id) on delete cascade,
  material_id uuid not null references public.meyfoundry_materials (id) on delete restrict,
  lot_id uuid references public.meyfoundry_lots (id) on delete set null,
  qty numeric not null check (qty > 0),
  unit_cost_cents integer not null default 0 check (unit_cost_cents >= 0),
  unique (order_id, material_id)
);

create index if not exists meyfoundry_order_lines_order_idx
  on public.meyfoundry_order_lines (order_id);
