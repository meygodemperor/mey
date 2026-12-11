-- ============================================================================
-- Migration: meyvanguard_seed_academy_a
-- Purpose:   Course content for modules 01-03 — lesson steps and quiz
--            questions with server-only answers (quiz_answers).
-- ============================================================================

insert into public.meyvanguard_module_steps (module_id, sort_order, title, body)
select m.id, v.sort_order, v.title, v.body
from public.meyvanguard_modules m
join (values
  ('01', 1, 'Your voice, three ways', 'Vote yourself, lend your voice to a hero you trust per topic, or delegate to an AI that votes as you would. All three are recorded; all three can be changed.'),
  ('01', 2, 'Recall is always loaded', 'Delegation is revocable at any time before a vote closes — one tap, no five-year wait. Power held in trust gets paid back on demand.'),
  ('02', 1, 'No threshold, no permission', 'Any hero may found an Agency in any community, with no minimum number of heroes and no permission from any higher structure.'),
  ('02', 2, 'Officers serve, ledgers stay open', 'An Agency names its officers, keeps its own open ledger of acts, and works to make every office unnecessary.'),
  ('03', 1, 'Scope it, price it, quorum it', 'Pick a real job you can see from your window. Set the price and the quorum it needs before anyone raises a hand.'),
  ('03', 2, 'Endorse it, then go do it', 'Neighbours endorse the plan, the Squad does the work, and the act lands in the ledger when verified — points mint at verification, not at logging.')
) as v(module_n, sort_order, title, body) on m.n = v.module_n
on conflict (module_id, sort_order) do nothing;

insert into public.meyvanguard_quiz_questions (module_id, sort_order, prompt, choices)
select m.id, v.sort_order, v.prompt, v.choices
from public.meyvanguard_modules m
join (values
  ('01', 1, 'What does delegating your vote mean in MeyVanguard?', array['You give your seat away for a term', 'You lend your voice per topic, revocable any time', 'Your vote is counted twice']::text[]),
  ('01', 2, 'When can you revoke a delegation?', array['Only at the next election', 'Never', 'Any time before the vote closes']::text[]),
  ('01', 3, 'What is buying or selling a vote?', array['Misconduct under Clause 31.6', 'Normal campaigning', 'A duty of ward heroes']::text[]),
  ('02', 1, 'How many heroes must join before an Agency can be founded?', array['Twelve', 'None — no minimum number', 'Fifty signatures']::text[]),
  ('02', 2, 'Whose permission do you need to found an Agency?', array['The province', 'No permission from any higher structure', 'The founding Avatar']::text[]),
  ('02', 3, 'What happens to a Private Agency inside an Alliance?', array['It is dissolved into the Party', 'It keeps its own identity and structure', 'It loses its vote']::text[]),
  ('03', 1, 'Before a campaign starts, what must be set?', array['Only a slogan', 'Price and quorum', 'A permanent leader']::text[]),
  ('03', 2, 'When do an act''s points mint?', array['When the act is logged', 'At verification by neighbour quorum', 'At the end of the year']::text[]),
  ('03', 3, 'Who can endorse a pending act?', array['Anyone, including its author', 'Distinct neighbours — never the author', 'Only the Avatar']::text[])
) as v(module_n, sort_order, prompt, choices) on m.n = v.module_n
on conflict (module_id, sort_order) do nothing;

insert into public.meyvanguard_quiz_answers (question_id, correct_index)
select q.id, v.correct_index
from (values
  ('01', 1, 1), ('01', 2, 2), ('01', 3, 0),
  ('02', 1, 1), ('02', 2, 1), ('02', 3, 1),
  ('03', 1, 1), ('03', 2, 1), ('03', 3, 1)
) as v(module_n, sort_order, correct_index)
join public.meyvanguard_modules m on m.n = v.module_n
join public.meyvanguard_quiz_questions q on q.module_id = m.id and q.sort_order = v.sort_order
on conflict (question_id) do nothing;
