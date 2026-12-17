-- MeyFoundry derived views — every number on the floor derives from
-- the ledger, never from a stored counter. meyfoundry_stock: per
-- material on-hand / reserved / available + remaining stock value.
-- meyfoundry_order_costs: per order the consumed material cost (what
-- the build actually spent) and the still-reserved value outstanding.

create or replace view public.meyfoundry_stock as
select
  m.id as material_id,
  m.sku,
  m.name,
  m.unit,
  m.reorder_threshold,
  coalesce(sum(case l.kind
    when 'in' then l.qty
    when 'return' then l.qty
    when 'consume' then -l.qty
    else 0 end), 0) as on_hand,
  coalesce(sum(case l.kind
    when 'reserve' then l.qty
    when 'consume' then -l.qty
    when 'release' then -l.qty
    else 0 end), 0) as reserved,
  coalesce(sum(case l.kind
    when 'in' then l.qty
    when 'return' then l.qty
    when 'consume' then -l.qty
    else 0 end), 0)
  - coalesce(sum(case l.kind
    when 'reserve' then l.qty
    when 'consume' then -l.qty
    when 'release' then -l.qty
    else 0 end), 0) as available,
  round(coalesce(sum(case l.kind
    when 'in' then l.qty * l.unit_cost_cents
    when 'return' then l.qty * l.unit_cost_cents
    when 'consume' then -l.qty * l.unit_cost_cents
    else 0 end), 0))::integer as stock_value_cents
from public.meyfoundry_materials m
left join public.meyfoundry_ledger l on l.material_id = m.id
group by m.id, m.sku, m.name, m.unit, m.reorder_threshold;

create or replace view public.meyfoundry_order_costs as
select
  o.id as order_id,
  round(coalesce(sum(case when l.kind = 'consume'
    then l.qty * l.unit_cost_cents else 0 end), 0))::integer as material_cost_cents,
  round(coalesce(sum(case l.kind
    when 'reserve' then l.qty * l.unit_cost_cents
    when 'consume' then -l.qty * l.unit_cost_cents
    when 'release' then -l.qty * l.unit_cost_cents
    else 0 end), 0))::integer as reserved_cents
from public.meyfoundry_orders o
left join public.meyfoundry_ledger l on l.order_id = o.id
group by o.id;
