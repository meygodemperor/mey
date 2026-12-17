-- MeySuperpower migration — starter catalogue A structure.
-- Course "Heroic Discipline & Craft": modules, lessons, reading steps.
-- Exercises ride the next file so every apply unit stays ≤8KB.
-- Applied via Supabase MCP apply_migration under the matching name.

insert into public.meysuperpower_courses (id, title, blurb, level, instructor_id, sort) values
  ('discipline-craft', 'Heroic Discipline & Craft',
   'The strength already inside you, trained into something deployable: showing up daily, practising deliberately, and learning to see a problem clearly before you move.',
   'Foundation', '5e57a220-5e57-4e57-8e57-5e57a2200002', 1);

insert into public.meysuperpower_modules (id, course_id, title, sort) values
  ('disc-module-discipline', 'discipline-craft', 'The Discipline', 1),
  ('disc-module-craft', 'discipline-craft', 'The Craft', 2);

insert into public.meysuperpower_lessons (id, module_id, course_id, title, summary, sort) values
  ('disc-showing-up', 'disc-module-discipline', 'discipline-craft',
   'Showing up, daily', 'Discipline is a practice you return to, not a mood you wait for.', 1),
  ('disc-deliberate-hour', 'disc-module-discipline', 'discipline-craft',
   'The deliberate hour', 'Short, focused, edge-of-ability practice beats long vague effort.', 2),
  ('disc-skill-first', 'disc-module-craft', 'discipline-craft',
   'Skill before strength', 'Technique multiplies force; strength without skill wastes it.', 3),
  ('disc-seeing', 'disc-module-craft', 'discipline-craft',
   'Seeing the problem', 'Observe first: name what is actually in front of you.', 4);

insert into public.meysuperpower_lesson_steps (lesson_id, sort, kind, title, body) values
  ('disc-showing-up', 1, 'reading', 'The practice, not the mood',
   'Motivation visits. Discipline stays. The academy rule is simple: you train on the days you feel like it and on the days you do not, because the plan was made by the version of you who already decided. Showing up is the first rep — everything else in this course is built on top of it.'),
  ('disc-showing-up', 2, 'reading', 'Small enough to start',
   'A session you can always start is a session that happens. Keep the entry cost low: lace up, open the notebook, do the first five minutes. Momentum does the rest. Track the streak proudly, but when a day is missed, the rule is never miss twice — restart small, today.'),
  ('disc-deliberate-hour', 1, 'reading', 'Work at your edge',
   'Deliberate practice means choosing work just beyond what you can already do cleanly, with feedback close by. Too easy and nothing grows; too hard and you only rehearse failing. The sweet spot feels like effort with occasional success — that is where skill compounds fastest.'),
  ('disc-deliberate-hour', 2, 'reading', 'Focus in blocks',
   'Attention is the ration everything draws on. Work in blocks (25 minutes on, 5 off is a proven shape), one target per block, phone away. End each block by writing one line: what the attempt taught you. That line is the feedback that turns repetition into learning.'),
  ('disc-skill-first', 1, 'reading', 'Technique multiplies force',
   'Strength applied through clean technique reaches further and lasts longer. Before the load goes up, the movement gets precise: position, timing, breathing. A small increase in skill often beats a large increase in effort — and it is usually the safer path too.'),
  ('disc-skill-first', 2, 'reading', 'Progress in small loads',
   'Raise the difficulty in small steps you can repeat cleanly — roughly a tenth more once the current level is solid. Big jumps feel heroic and mostly rehearse compensation: other muscles and habits quietly taking over the work the target skill was meant to learn.'),
  ('disc-seeing', 1, 'reading', 'Observe before you act',
   'Every rescue, every craft problem, every hard conversation starts the same way: look properly. Name the facts — what is here, what is missing, what changed. Acting on a misread problem spends your effort on the wrong target, however strong the effort was.'),
  ('disc-seeing', 2, 'reading', 'Name the real constraint',
   'Once you see clearly, find the binding constraint: the one limit that decides the outcome. Water, time, reach, a missing tool. Plans improve fast when they aim at the constraint instead of decorating the parts that were never the problem.');
