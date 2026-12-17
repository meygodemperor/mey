-- MeyMatrix seed 2/3: scenarios, their skills, equipment, stages.
-- FK order: scenarios + skills exist (90007) before links;
-- stages last (their scenario_slug FK resolves now).

insert into public.meymatrix_scenarios (slug, title, kind, difficulty, blurb, sort) values
  ('breathing-room', 'Breathing Room', 'regulation', 'beginner', 'A quiet void, a pacing light, your own pulse on the wall. Nothing to hit but your heart rate.', 1),
  ('target-range-101', 'Target Range 101', 'range', 'beginner', 'Paper targets at honest distances. The first place reps become skill.', 2),
  ('crowd-calm', 'Crowd Calm', 'rescue', 'beginner', 'One door, forty panicked people, you. Calm is contagious if you carry it.', 3),
  ('night-route', 'Night Route', 'navigation', 'intermediate', 'A dark city block. Landmarks, echoes and a route that must be walked twice.', 4),
  ('precision-ladder', 'Precision Ladder', 'range', 'intermediate', 'Targets shrink as your score climbs. The ladder only goes up.', 5),
  ('moving-targets', 'Moving Targets', 'range', 'advanced', 'Traversing targets at speed. Lead the target, not the sight picture.', 6),
  ('flood-line', 'Flood Line', 'rescue', 'advanced', 'Moving water, a casualty on a board, and a line that must hold.', 7),
  ('rubble-search', 'Rubble Search', 'rescue', 'advanced', 'Unstable rubble after the quake. Listen first, move second.', 8)
on conflict (slug) do nothing;

insert into public.meymatrix_scenario_skills (scenario_id, skill_id)
select s.id, k.id
from public.meymatrix_scenarios s
join (values
  ('breathing-room', 'composure'),
  ('target-range-101', 'targeting'),
  ('target-range-101', 'gear-handling'),
  ('crowd-calm', 'situational-awareness'),
  ('crowd-calm', 'composure'),
  ('night-route', 'locomotion'),
  ('night-route', 'situational-awareness'),
  ('precision-ladder', 'targeting'),
  ('precision-ladder', 'composure'),
  ('moving-targets', 'targeting'),
  ('moving-targets', 'threat-assessment'),
  ('flood-line', 'locomotion'),
  ('flood-line', 'threat-assessment'),
  ('rubble-search', 'situational-awareness'),
  ('rubble-search', 'threat-assessment')
) as v(scenario_slug, skill_slug) on v.scenario_slug = s.slug
join public.meymatrix_skills k on k.slug = v.skill_slug
on conflict (scenario_id, skill_id) do nothing;

insert into public.meymatrix_equipment (slug, name, kind, notes, sort) values
  ('xr-headset', 'XR headset (Quest-class)', 'headset', 'Inside-out tracking, 120Hz. Guardian boundary checked before every session.', 1),
  ('sense-controllers', 'Sense controllers', 'controller', 'Charged, strapped, matched left/right. Dead batteries end more sessions than difficulty does.', 2),
  ('hr-strap', 'Heart-rate strap', 'biometric', 'Chest strap feeding bpm into exports — composure scoring needs it.', 3),
  ('haptic-vest', 'Haptic vest', 'haptics', 'Impact and load cues for rescue scenarios. Off for regulation work.', 4),
  ('guardian-mats', 'Guardian mats', 'accessory', 'Physical floor markers under the play boundary. No blind steps.', 5),
  ('debrief-tablet', 'Debrief tablet', 'accessory', 'Runs the MeyMatrix board beside the range. Exports land here first.', 6)
on conflict (slug) do nothing;

insert into public.meymatrix_programme_stages (programme_id, title, objective, scenario_slug, target_score, sort)
select p.id, v.title, v.objective, v.scenario_slug, v.target_score, v.sort
from public.meymatrix_programmes p
join (values
  ('first-light', 'Breathing Room', 'Settle your heart rate before you touch a target. Score follows calm.', 'breathing-room', 50, 1),
  ('first-light', 'First Targets', 'Stand, aim, breathe out, fire. Ten clean reps beat one lucky streak.', 'target-range-101', 60, 2),
  ('first-light', 'Crowd Calm', 'Move a panicked crowd through one door without losing anyone.', 'crowd-calm', 60, 3),
  ('first-light', 'Night Route', 'Navigate the dark block by sound and landmarks alone.', 'night-route', 70, 4),
  ('range-discipline', 'Precision Ladder', 'Shrinking targets, rising calm. Misses are data, not verdicts.', 'precision-ladder', 70, 1),
  ('range-discipline', 'Moving Targets', 'Track, lead, release. The range stops being polite.', 'moving-targets', 65, 2),
  ('rescue-lines', 'Flood Line', 'Cross moving water with a casualty and keep your bearings.', 'flood-line', 70, 1),
  ('rescue-lines', 'Rubble Search', 'Search unstable rubble by sound, dust and patience.', 'rubble-search', 75, 2)
) as v(programme_slug, title, objective, scenario_slug, target_score, sort)
  on v.programme_slug = p.slug
on conflict (programme_id, sort) do nothing;
