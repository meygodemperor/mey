-- meygateway_enterprise_status refresh (2026-12-17, later same day):
-- every enterprise now has a workspace app; five subdomains answer 200.
-- 'live' = prod subdomain deployed; 'building' = app exists in the
-- workspace (dev port known) but prod subdomain not yet answering.
-- Probes: meyagency/meyfoundry/meyhero/meyavatar/meyvanguard 200;
-- meycitadel/meyparadise/meymatrix/meysaviour/meysuperpower/meygalaxy/
-- meysingularity .meyempire.com did not resolve at refresh time.

update public.meygateway_enterprise_status
set status = 'live', live_url = 'https://meyagency.meyempire.com', updated_at = now()
where element = 'fire';

update public.meygateway_enterprise_status
set status = 'building', live_url = null, updated_at = now()
where element in ('air', 'sky', 'shadow', 'cross', 'lightning', 'tree', 'wheel');
