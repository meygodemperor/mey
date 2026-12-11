-- ============================================================================
-- Migration: meyvanguard_seed_acts
-- Purpose:   Acts engine seed — verified acts with minted ledger points
--            (rank derives from these sums: Nomsa S, Ayanda/Jan A,
--            Pieter/Sara B, Sipho C), two endorsements per verified
--            act, two pending acts awaiting neighbour quorum, campaign
--            tags, and the earned badges.
-- ============================================================================

insert into public.meyvanguard_actions (hero_id, ward_id, campaign_id, title, kind, detail, tags, points, status, quorum, verified_at, created_at)
select h.id, h.ward_id, c.id, v.title, v.kind, v.detail, v.tags, v.points, 'verified', 2,
  now() - v.days_ago * interval '1 day', now() - v.days_ago * interval '1 day'
from (values
  ('nomsa-d', 'Cleared the Weltevreden water main blockage', 'repair', 'Mains cleared, cones out, taps back by evening.', array['water','mains']::text[], 110, 'Winter water mains', 20),
  ('nomsa-d', 'Night patrol rota stood up for Old Oak', 'patrol', 'Weeknight roster published to the board.', array['safety']::text[], 95, null, 18),
  ('nomsa-d', 'Streetlight column 14 rewired', 'repair', 'Column 14 burning again.', array['lighting']::text[], 88, null, 15),
  ('nomsa-d', 'Borehole test drilled at Bellville South', 'build', 'Test yield logged in the open ledger.', array['water','borehole']::text[], 102, 'Winter water mains', 9),
  ('nomsa-d', 'Storm drain cleared before the rains', 'repair', 'Drain run swept end to end.', array['stormwater']::text[], 76, null, 6),
  ('nomsa-d', 'Ward vigil — counted the muster roll', 'vigil', 'Muster roll counted and published.', array['vigil']::text[], 84, null, 3),
  ('ayanda-m', 'Ward kitchen rota fed 300 homes', 'care', 'Saturday kitchen served the ward list.', array['food','care']::text[], 90, 'Feed the ward kitchens', 14),
  ('ayanda-m', 'Winter blanket drive sorted and delivered', 'care', 'Blankets sorted by size, delivered by street.', array['care']::text[], 85, null, 8),
  ('ayanda-m', 'School meal garden planted', 'build', 'Beds dug and planted with the school.', array['food']::text[], 80, null, 4),
  ('jan-p', 'Winter tree drive — 40 trees planted', 'build', 'Forty trees in, staked and watered.', array['trees']::text[], 85, null, 16),
  ('jan-p', 'Illegal dump cleared at Kraaifontein siding', 'repair', 'Siding cleared, loads booked to the transfer station.', array['waste']::text[], 80, null, 10),
  ('jan-p', 'Compost hub opened for the ward gardens', 'care', 'Hub opened, first loads weighed.', array['soil']::text[], 75, null, 5),
  ('pieter-v', 'Weeknight patrols covered the lighting gaps', 'patrol', 'Rota covered the dark corners until relight.', array['safety']::text[], 45, null, 12),
  ('pieter-v', 'Streetlight faults mapped and reported', 'repair', 'Fault map handed to the board.', array['lighting']::text[], 40, null, 7),
  ('sara-k', 'Ledger reconciled and published for September', 'teach', 'Every cent accounted, totals checked in public.', array['ledger']::text[], 50, null, 11),
  ('sara-k', 'Tutoring circle for the matric class', 'teach', 'Two evenings a week through term.', array['teaching']::text[], 42, null, 4),
  ('sipho-n', 'Observatory stormwater grate cleared with Jan', 'repair', 'Grate cleared ahead of the front.', array['stormwater']::text[], 30, null, 6)
) as v(hero_slug, title, kind, detail, tags, points, campaign_title, days_ago)
join public.meyvanguard_heroes h on h.slug = v.hero_slug
left join public.meyvanguard_campaigns c on c.title = v.campaign_title
on conflict do nothing;

insert into public.meyvanguard_points_ledger (hero_id, action_id, points, created_at)
select a.hero_id, a.id, a.points, a.verified_at
from public.meyvanguard_actions a
where a.status = 'verified'
on conflict (action_id) do nothing;

insert into public.meyvanguard_action_endorsements (action_id, hero_id)
select a.id, e.id
from public.meyvanguard_actions a
join public.meyvanguard_heroes owner on owner.id = a.hero_id
join lateral (
  select id from public.meyvanguard_heroes h
  where h.id <> a.hero_id order by h.name limit 2
) e on true
where a.status = 'verified'
on conflict (action_id, hero_id) do nothing;

insert into public.meyvanguard_actions (hero_id, ward_id, title, kind, detail, tags, points, status, quorum, created_at)
select h.id, h.ward_id, v.title, v.kind, v.detail, v.tags, v.points, 'pending', 2, now() - interval '1 day'
from (values
  ('sipho-n', 'Clear the Observatory canal grate before the rains', 'repair', 'Grate two-thirds cleared; needs two more hands and a neighbour''s eye.', array['stormwater']::text[], 30),
  ('pieter-v', 'Relight the Brackenfell underpass lamps', 'repair', 'Two columns down; crew booked once endorsed.', array['lighting']::text[], 40)
) as v(hero_slug, title, kind, detail, tags, points)
join public.meyvanguard_heroes h on h.slug = v.hero_slug
where not exists (select 1 from public.meyvanguard_actions a where a.title = v.title);

insert into public.meyvanguard_action_endorsements (action_id, hero_id)
select a.id, h.id
from (values
  ('Clear the Observatory canal grate before the rains', 'nomsa-d'),
  ('Relight the Brackenfell underpass lamps', 'sara-k')
) as v(title, hero_slug)
join public.meyvanguard_actions a on a.title = v.title
join public.meyvanguard_heroes h on h.slug = v.hero_slug
on conflict (action_id, hero_id) do nothing;

insert into public.meyvanguard_hero_badges (hero_id, badge_id, context)
select h.id, b.id, 'Seeded ledger standing'
from public.meyvanguard_heroes h
cross join public.meyvanguard_badges b
where b.slug = 'first-vigil'
on conflict (hero_id, badge_id) do nothing;

insert into public.meyvanguard_hero_badges (hero_id, badge_id, context)
select h.id, b.id, 'Mentor seat'
from public.meyvanguard_heroes h
join public.meyvanguard_badges b on b.slug = 'mentor'
where h.is_mentor
on conflict (hero_id, badge_id) do nothing;

insert into public.meyvanguard_hero_badges (hero_id, badge_id, context)
select distinct h.id, b.id, 'Founded ' || g.name
from public.meyvanguard_agencies g
join public.meyvanguard_heroes h on h.id = g.founder_hero_id
join public.meyvanguard_badges b on b.slug = 'founder'
on conflict (hero_id, badge_id) do nothing;
