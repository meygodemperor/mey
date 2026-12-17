-- MeyFoundry floor counts for the public front door. Orders are seat
-- data (authenticated read), so signed-out visitors would otherwise
-- see a false zero. This owner-run view exposes ONLY the two status
-- tallies (no titles, heroes or costs) — the stock-view precedent.

create or replace view public.meyfoundry_floor_counts as
select
  count(*) filter (where status not in ('delivered', 'cancelled'))::int as orders_open,
  count(*) filter (where status = 'delivered')::int as orders_delivered
from public.meyfoundry_orders;

grant select on public.meyfoundry_floor_counts to anon, authenticated;
