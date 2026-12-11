-- ============================================================================
-- Migration: meyvanguard_seed_ops
-- Purpose:   Operations seed — squad target sizes/corps, member thread
--            posts, ward events + RSVPs, extra fault reports sitting
--            at honest points in the status machine (with stamped
--            transitions), and Academy progress backfill (seeded
--            completions carry viewed steps + a due revisit).
-- ============================================================================

update public.meyvanguard_squads s set target_size = v.target, corps = v.corps, purpose = s.looking_for
from (values
  ('Grid & water repairs', 8, 'Works'),
  ('Night patrols, street lighting', 6, 'Patrols'),
  ('Kitchens & care work', 6, 'Care'),
  ('Trees, soil, waste', 5, 'Land'),
  ('Tutoring, the ledger', 4, 'Teaching'),
  ('Stormwater, tools', 6, 'Works')
) as v(name, target, corps)
where s.name = v.name;

insert into public.meyvanguard_squad_posts (squad_id, hero_id, body)
select s.id, h.id, v.body
from (values
  ('Grid & water repairs', 'sipho-n', 'Tools are in the bakkie Thursday — who is on the Weltevreden stretch with me?'),
  ('Grid & water repairs', 'nomsa-d', 'Sipho and Jan on Weltevreden; I will take Old Oak. Cones are in the depot cage.'),
  ('Kitchens & care work', 'sara-k', 'Rota sheet is on the board — two more names and Saturday is covered.')
) as v(squad_name, hero_slug, body)
join public.meyvanguard_squads s on s.name = v.squad_name
join public.meyvanguard_heroes h on h.slug = v.hero_slug
where not exists (select 1 from public.meyvanguard_squad_posts p where p.squad_id = s.id and p.hero_id = h.id and p.body = v.body);

insert into public.meyvanguard_events (ward_id, host_hero_id, title, place, starts_at)
select w.id, h.id, v.title, v.place, now() + v.days * interval '1 day'
from (values
  ('bellville', 'nomsa-d', 'Ward Vigil — Saturday mender session', 'Old Oak Hall', 6),
  ('stellenbosch', 'ayanda-m', 'Kitchen rota planning night', 'Stellenbosch kitchen', 3)
) as v(ward_slug, hero_slug, title, place, days)
join public.meyvanguard_wards w on w.slug = v.ward_slug
join public.meyvanguard_heroes h on h.slug = v.hero_slug
where not exists (select 1 from public.meyvanguard_events e where e.title = v.title);

insert into public.meyvanguard_event_rsvps (event_id, hero_id)
select e.id, h.id
from (values
  ('Ward Vigil — Saturday mender session', 'jan-p'),
  ('Ward Vigil — Saturday mender session', 'sara-k'),
  ('Kitchen rota planning night', 'sara-k')
) as v(title, hero_slug)
join public.meyvanguard_events e on e.title = v.title
join public.meyvanguard_heroes h on h.slug = v.hero_slug
on conflict (event_id, hero_id) do nothing;

insert into public.meyvanguard_reports (ward_id, service_id, hero_id, detail, status, last_actor_hero_id, last_actor_at)
select w.id, sv.id, h.id, v.detail, v.status, lh.id, now() - interval '1 day'
from (values
  ('bellville', 'Electricity', 'ayanda-m', 'Feeder trips when the evening load peaks — lights along Racecourse go with it.', 'triaged', 'nomsa-d'),
  ('bellville', 'Roads', 'pieter-v', 'Sunken manhole cover at the Old Oak crossing — marked with cones, needs a crew.', 'reported', 'pieter-v'),
  ('stellenbosch', 'Water', 'ayanda-m', 'Communal tap pressure low on the kitchen street — roster the bucket rota till it lifts.', 'reported', 'ayanda-m')
) as v(ward_slug, service_name, hero_slug, detail, status, actor_slug)
join public.meyvanguard_wards w on w.slug = v.ward_slug
join public.meyvanguard_services sv on sv.ward_id = w.id and sv.name = v.service_name
join public.meyvanguard_heroes h on h.slug = v.hero_slug
join public.meyvanguard_heroes lh on lh.slug = v.actor_slug
where not exists (select 1 from public.meyvanguard_reports r where r.detail = v.detail);

insert into public.meyvanguard_report_events (report_id, from_status, to_status, hero_id)
select r.id, v.from_status, v.to_status, h.id
from (values
  ('Feeder trips when the evening load peaks — lights along Racecourse go with it.', null, 'reported', 'ayanda-m', 1),
  ('Feeder trips when the evening load peaks — lights along Racecourse go with it.', 'reported', 'triaged', 'nomsa-d', 2)
) as v(detail, from_status, to_status, hero_slug, ord)
join public.meyvanguard_reports r on r.detail = v.detail
join public.meyvanguard_heroes h on h.slug = v.hero_slug
where not exists (select 1 from public.meyvanguard_report_events e where e.report_id = r.id and e.to_status = v.to_status and e.hero_id = h.id);

-- Academy backfill: seeded completions viewed every step, passed at
-- 100%, and carry a revisit now due (1d stage after completion).
update public.meyvanguard_module_progress p set
  viewed_steps = coalesce((select array_agg(s.sort_order) from public.meyvanguard_module_steps s where s.module_id = p.module_id), '{}'),
  quiz_attempts = greatest(p.quiz_attempts, 1),
  quiz_best = greatest(p.quiz_best, 100),
  next_review_at = case when p.completed_at is not null then p.completed_at + interval '1 day' else p.next_review_at end
where p.completed_at is not null;
