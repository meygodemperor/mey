-- ============================================================================
-- Migration: meyvanguard_seed_people
-- Purpose:   Seed the original boards as real rows — hero ward/corps/
--            weight inputs + custodian/mentor seats, the Newlands ward,
--            services for every ward, rank thresholds, badge catalogue,
--            and Part II stewardship offices.
-- ============================================================================

insert into public.meyvanguard_wards (slug, name, region, sort_order)
values ('newlands', 'Newlands', 'City of Cape Town', 7)
on conflict (slug) do nothing;

insert into public.meyvanguard_services (ward_id, name, status, when_label, sort_order)
select w.id, v.name, v.status, v.when_label, v.sort_order
from public.meyvanguard_wards w
cross join (values
  ('Water', 'OK', '2h ago', 1),
  ('Electricity', 'Degraded', '1d ago', 2),
  ('Roads', 'Down', '3d ago', 3),
  ('Street lighting', 'Degraded', '1d ago', 4),
  ('Waste collection', 'OK', '5h ago', 5),
  ('Safety & patrols', 'OK', '30m ago', 6)
) as v(name, status, when_label, sort_order)
on conflict (ward_id, name) do nothing;

update public.meyvanguard_heroes h set
  ward_id = w.id, corps = v.corps, display_name = h.name,
  stake = v.stake, competence = v.competence, trust_score = v.trust_score, age_years = v.age_years,
  is_custodian = v.custodian, is_mentor = v.mentor
from public.meyvanguard_wards w
join (values
  ('nomsa-d', 'bellville', 'Works', 92, 90, 95, 12, true, true),
  ('pieter-v', 'brackenfell', 'Patrols', 55, 60, 58, 4, false, false),
  ('ayanda-m', 'stellenbosch', 'Care', 80, 85, 88, 6, false, true),
  ('jan-p', 'kraaifontein', 'Land', 70, 75, 72, 8, false, false),
  ('sara-k', 'durbanville', 'Ledger', 65, 80, 75, 5, false, false),
  ('sipho-n', 'observatory', 'Works', 25, 35, 40, 1, false, false)
) as v(slug, ward_slug, corps, stake, competence, trust_score, age_years, custodian, mentor)
  on w.slug = v.ward_slug
where h.slug = v.slug;

insert into public.meyvanguard_rank_config (rank, min_points, sort_order) values
  ('S', 555, 1), ('A', 222, 2), ('B', 66, 3), ('C', 0, 4)
on conflict (rank) do nothing;

insert into public.meyvanguard_badges (slug, label, description, sort_order) values
  ('first-vigil', 'First Vigil', 'First verified act on the ledger.', 1),
  ('twelve-vigils', 'Twelve Vigils', 'Twelve verified acts — the long haul.', 2),
  ('mentor', 'Mentor', 'Trusted to carry others — Academy mentor seat.', 3),
  ('oath-sealed', 'Oath Sealed', 'Full Academy track completed, certificate minted.', 4),
  ('founder', 'Agency Founder', 'Founded an Agency — threshold-free, by the constitution.', 5)
on conflict (slug) do nothing;

insert into public.meyvanguard_offices (hero_id, office, agency_name, started_on, ended_on, note)
select h.id, v.office, v.agency_name, v.started_on::date, v.ended_on::date, v.note
from (values
  ('nomsa-d', 'Ward Steward', 'Bellville', '2026-09-01', null, 'Standing office — recallable by the ward roll.'),
  ('ayanda-m', 'Kitchen Lead', 'Stellenbosch', '2026-09-14', null, ''),
  ('jan-p', 'Land & Trees', 'Kraaifontein', '2026-08-20', null, 'Previously held Roads rota (recalled 2026-10-02, returned in order).'),
  ('sara-k', 'Ledger Keeper', 'Durbanville', '2026-09-06', null, '')
) as v(hero_slug, office, agency_name, started_on, ended_on, note)
join public.meyvanguard_heroes h on h.slug = v.hero_slug
where not exists (select 1 from public.meyvanguard_offices o where o.hero_id = h.id and o.office = v.office);
