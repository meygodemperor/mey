-- ============================================================================
-- Migration: meyvanguard_seed_alliance
-- Purpose:   Seed the network — seven ward agencies at the landing
--            diagram positions + one Private Agency, the Cape Town
--            Current Alliance with all memberships, the ten routes as
--            link rows, and two shared campaigns.
-- ============================================================================

insert into public.meyvanguard_agencies (slug, name, ward_id, founder_hero_id, kind, status, purpose, x, y)
select v.slug, v.name, w.id, h.id, v.kind, 'active', v.purpose, v.x, v.y
from (values
  ('bellville', 'Bellville', 'bellville', 'nomsa-d', 'ward', 'The base unit on the ground.', 200, 44),
  ('kraaifontein', 'Kraaifontein', 'kraaifontein', 'jan-p', 'ward', 'Trees, soil and the winter drive.', 66, 110),
  ('stellenbosch', 'Stellenbosch', 'stellenbosch', 'ayanda-m', 'ward', 'Kitchens and care work.', 332, 104),
  ('brackenfell', 'Brackenfell', 'brackenfell', 'pieter-v', 'ward', 'Night patrols and street lighting.', 132, 196),
  ('durbanville', 'Durbanville', 'durbanville', 'sara-k', 'ward', 'Tutoring and the open ledger.', 272, 196),
  ('observatory', 'Observatory', 'observatory', 'sipho-n', 'ward', 'Stormwater and tools.', 96, 288),
  ('newlands', 'Newlands', 'newlands', 'nomsa-d', 'ward', 'The spring and the forest edge.', 202, 312),
  ('harbour-community-kitchen', 'Harbour Community Kitchen', null, 'ayanda-m', 'private', 'Private Agency — identity intact, people vote as individuals.', 332, 268)
) as v(slug, name, ward_slug, hero_slug, kind, purpose, x, y)
join public.meyvanguard_heroes h on h.slug = v.hero_slug
left join public.meyvanguard_wards w on w.slug = v.ward_slug
on conflict (slug) do nothing;

insert into public.meyvanguard_alliances (slug, name, purpose)
values ('cape-town-current', 'Cape Town Current Alliance', 'A group of Agencies, one current — pooled acts around a shared purpose.')
on conflict (slug) do nothing;

insert into public.meyvanguard_alliance_members (alliance_id, agency_id, status)
select a.id, g.id, 'member'
from public.meyvanguard_alliances a
cross join public.meyvanguard_agencies g
where a.slug = 'cape-town-current'
on conflict (alliance_id, agency_id) do nothing;

insert into public.meyvanguard_agency_links (agency_a_id, agency_b_id)
select least(x.id, y.id), greatest(x.id, y.id)
from (values
  ('bellville', 'kraaifontein'), ('bellville', 'stellenbosch'), ('bellville', 'durbanville'),
  ('bellville', 'brackenfell'), ('kraaifontein', 'brackenfell'), ('brackenfell', 'observatory'),
  ('durbanville', 'harbour-community-kitchen'), ('observatory', 'newlands'),
  ('newlands', 'harbour-community-kitchen'), ('stellenbosch', 'durbanville')
) as v(a_slug, b_slug)
join public.meyvanguard_agencies x on x.slug = v.a_slug
join public.meyvanguard_agencies y on y.slug = v.b_slug
on conflict do nothing;

insert into public.meyvanguard_campaigns (alliance_id, agency_id, host_hero_id, title, purpose)
select a.id, null, h.id, 'Winter water mains', 'Boreholes and mains before roads — pooled across the alliance.'
from public.meyvanguard_alliances a
join public.meyvanguard_heroes h on h.slug = 'nomsa-d'
where a.slug = 'cape-town-current'
  and not exists (select 1 from public.meyvanguard_campaigns c where c.title = 'Winter water mains');
insert into public.meyvanguard_campaigns (alliance_id, agency_id, host_hero_id, title, purpose)
select null, g.id, h.id, 'Feed the ward kitchens', 'Stellenbosch kitchen rota — care work as campaign.'
from public.meyvanguard_agencies g
join public.meyvanguard_heroes h on h.slug = 'ayanda-m'
where g.slug = 'stellenbosch'
  and not exists (select 1 from public.meyvanguard_campaigns c where c.title = 'Feed the ward kitchens');
