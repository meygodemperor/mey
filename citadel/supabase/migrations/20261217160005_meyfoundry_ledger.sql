-- MeyFoundry materials ledger — append-only stock truth. Kinds:
--   in      receipt into a lot (the receive_lot RPC writes lot + in)
--   reserve stock held for an order (on-hand unchanged, available drops)
--   consume reserved stock turned into product (on-hand + reserved drop)
--   release reservation given back (cancel) — reserved drops, on-hand stays
--   return  stock physically back (rework/scrap recovery) — on-hand rises
-- Derived per material (view 07): on_hand = in + return - consume;
-- reserved = reserve - consume - release; available = on_hand - reserved.
-- No INSERT/UPDATE/DELETE policies exist for anon/authenticated — only
-- the SECURITY DEFINER RPCs (08/09) write here, atomically with the
-- order flip or lot receipt they belong to. client_op_id is the offline
-- idempotency key: multi-row moves store '<op>:<material>:<kind>'.

create table if not exists public.meyfoundry_ledger (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references public.meyfoundry_materials (id) on delete restrict,
  lot_id uuid references public.meyfoundry_lots (id) on delete set null,
  order_id uuid references public.meyfoundry_orders (id) on delete set null,
  kind text not null check (kind in ('in', 'reserve', 'consume', 'release', 'return')),
  qty numeric not null check (qty > 0),
  unit_cost_cents integer not null default 0 check (unit_cost_cents >= 0),
  note text not null default '',
  actor_id uuid references public.meyfoundry_profiles (id) on delete set null,
  client_op_id text unique,
  created_at timestamptz not null default now()
);

create index if not exists meyfoundry_ledger_material_idx
  on public.meyfoundry_ledger (material_id, created_at desc);
create index if not exists meyfoundry_ledger_order_idx
  on public.meyfoundry_ledger (order_id, created_at);
