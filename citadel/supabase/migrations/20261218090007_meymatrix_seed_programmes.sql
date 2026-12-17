-- MeyMatrix seed 1/3: authored programmes and skills.
-- Stages seed in 90008 after scenarios (stage scenario_slug FK).
-- Idempotent on slugs.

insert into public.meymatrix_programmes (slug, title, blurb, level, sort, is_starter) values
  ('first-light', 'First Light', 'The starter programme: breathe, aim, move through a crowd, then walk the night route. Failure costs nothing here — run the stage again.', 'foundation', 1, true),
  ('range-discipline', 'Rangecraft', 'Range work with intent: hold precision under time, then track targets that refuse to stand still.', 'intermediate', 2, false),
  ('rescue-lines', 'Rescue Lines', 'Advanced rescue drills in flood water and rubble, where composure is the skill being scored.', 'advanced', 3, false)
on conflict (slug) do nothing;

insert into public.meymatrix_skills (slug, title, blurb, sort) values
  ('locomotion', 'Locomotion & stance', 'Moving through virtual space without wasting the body you brought.', 1),
  ('targeting', 'Targeting', 'Aim, lead and release under time pressure.', 2),
  ('situational-awareness', 'Situational awareness', 'Reading the room before the room reads you.', 3),
  ('threat-assessment', 'Threat assessment', 'Sorting danger from noise, fast and out loud.', 4),
  ('gear-handling', 'Gear handling', 'Headset, controllers and kit handled like they are borrowed — because they are.', 5),
  ('composure', 'Composure under load', 'Heart rate down, hands steady, decisions clean.', 6)
on conflict (slug) do nothing;
