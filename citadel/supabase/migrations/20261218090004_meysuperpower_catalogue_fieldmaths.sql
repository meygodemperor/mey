-- MeySuperpower migration — starter catalogue B structure.
-- Course "Field Maths": modules, lessons, reading steps.
-- Exercises ride the next file so every apply unit stays ≤8KB.
-- Applied via Supabase MCP apply_migration under the matching name.

insert into public.meysuperpower_courses (id, title, blurb, level, instructor_id, sort) values
  ('field-maths', 'Field Maths: Ratios, Rates & Supply',
   'The arithmetic of the field, trained like a muscle: sharing by ratio, reading rates at a glance, and counting supplies before they count against you.',
   'Foundation', '5e57a220-5e57-4e57-8e57-5e57a2200002', 2);

insert into public.meysuperpower_modules (id, course_id, title, sort) values
  ('fm-module-ratios', 'field-maths', 'Ratios under pressure', 1),
  ('fm-module-supply', 'field-maths', 'Supply maths', 2);

insert into public.meysuperpower_lessons (id, module_id, course_id, title, summary, sort) values
  ('fm-ratio-basics', 'fm-module-ratios', 'field-maths',
   'Ratios: sharing fairly', 'A ratio compares parts; sharing means slicing the total by those parts.', 1),
  ('fm-rates', 'fm-module-ratios', 'field-maths',
   'Rates at a glance', 'Speed and flow are amounts per time — multiply to get distance or volume.', 2),
  ('fm-percent-supply', 'fm-module-supply', 'field-maths',
   'Percentages of supply', 'Percent means per hundred — scale the stock, then decide.', 3),
  ('fm-mixing', 'fm-module-supply', 'field-maths',
   'Mixing & dilution', 'Concentrated stock plus water: the ratio tells you each part.', 4);

insert into public.meysuperpower_lesson_steps (lesson_id, sort, kind, title, body) values
  ('fm-ratio-basics', 1, 'reading', 'Parts of a whole',
   'A ratio like 2:3 names parts, not amounts. To share 60 units in the ratio 2:3, first add the parts (5), divide the total by the parts (60 ÷ 5 = 12 per part), then multiply: 2 parts get 24, 3 parts get 36. Same move, every time: total parts, value per part, shares.'),
  ('fm-ratio-basics', 2, 'reading', 'Simplifying ratios',
   'Ratios simplify like fractions: divide both sides by the same number. 6:9 becomes 2:3 without changing the sharing. And the reverse: if a crew works 2:1 shifts, doubling the crew keeps the same pattern at twice the size. Ratios scale; that is their job.'),
  ('fm-rates', 1, 'reading', 'Amounts per time',
   'A rate is an amount for each unit of time: 12 kilometres per hour, 8 litres per minute. To find the total, multiply rate × time: 12 km/h for 2.5 hours is 30 km. To find the time, divide: 240 litres at 8 litres per minute takes 30 minutes.'),
  ('fm-rates', 2, 'reading', 'Unit rates',
   'The unit rate is the amount for one single unit of time — the fastest way to compare two speeds or two flows. Divide both numbers by the time, and the per-hour (or per-minute) figure appears. Comparing unit rates beats comparing totals, because totals hide different time windows.'),
  ('fm-percent-supply', 1, 'reading', 'Per hundred',
   'Fifteen percent of 240 ration packs is 15 hundredths of those packs: 240 × 0.15 = 36. Percentages turn "some of the stock" into a count you can plan with — how much is reserved, how much is left, how long the rest lasts.'),
  ('fm-percent-supply', 2, 'reading', 'Headroom maths',
   'Good field planning keeps headroom: if 15% is held in reserve, only 85% is spendable, and the count of spendable packs is 240 × 0.85 = 204. Percentage points are not percent changes — 15% reserved is not the same as using 15% less than yesterday. Keep the base straight.'),
  ('fm-mixing', 1, 'reading', 'Parts in the bottle',
   'A 1:49 concentrate-to-water mix means 1 part concentrate in every 50 parts total. For 10 litres of mix, one part is 10 ÷ 50 = 0.2 litres, so concentrate is 0.2 litres and water is 9.8 litres. Count the total parts first — that is where mixing mistakes hide.'),
  ('fm-mixing', 2, 'reading', 'Scaling a mix',
   'Double the batch, double every part: the ratio survives scaling unchanged. Halve it, same thing. What breaks a mix is rounding one part early. Keep fractions exact until the final measure, then round once, at the bottle.');
