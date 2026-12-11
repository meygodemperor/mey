-- ============================================================================
-- Migration: meyvanguard_seed_academy_b
-- Purpose:   Course content for modules 04-06 — lesson steps and quiz
--            questions with server-only answers (quiz_answers).
-- ============================================================================

insert into public.meyvanguard_module_steps (module_id, sort_order, title, body)
select m.id, v.sort_order, v.title, v.body
from public.meyvanguard_modules m
join (values
  ('04', 1, 'A Squad is a Watch', 'A Squad is a team of heroes inside your Agency, formed around a campaign. It holds no public power — its purpose is service and stewardship.'),
  ('04', 2, 'Open slots, named captain', 'The captain sets the target size; hand-raises fill slots by name. When the captain steps down, leadership transfers or the Squad archives with confirm.'),
  ('05', 1, 'Absorb power lawfully', 'Win office, contracts, patrols, soft power — take real authority by lawful means only, and record every bit of it in the open ledger.'),
  ('05', 2, 'Return it by duty', 'Every Vanguard works to make their own office unnecessary. Authority is a loan from the people, paid back by duty, not by mood.'),
  ('06', 1, 'The Avatar guards values', 'The Avatar is the founder''s seat: one voice, reasoned, recorded, answerable to no throne. Its veto protects the founding values — nothing else.'),
  ('06', 2, 'The Vision, entrenched', 'Awakening before dogma, power to the lowest, authority as trust, the open ledger, the duty of redundancy — the values outlive every office.')
) as v(module_n, sort_order, title, body) on m.n = v.module_n
on conflict (module_id, sort_order) do nothing;

insert into public.meyvanguard_quiz_questions (module_id, sort_order, prompt, choices)
select m.id, v.sort_order, v.prompt, v.choices
from public.meyvanguard_modules m
join (values
  ('04', 1, 'What public power does a Squad hold?', array['Full ward authority', 'None — it is a Watch for service', 'The power to tax']::text[]),
  ('04', 2, 'Where do open slots come from?', array['Target size minus members', 'The captain''s mood', 'A provincial quota']::text[]),
  ('04', 3, 'If the captain leaves, what happens?', array['The Squad vanishes', 'Leadership transfers or it archives, with confirm', 'The ward dissolves it']::text[]),
  ('05', 1, 'How may authority be absorbed?', array['By lawful means only, recorded openly', 'By any means available', 'By appointment from above']::text[]),
  ('05', 2, 'What is the duty of redundancy?', array['Hiring deputies forever', 'The leader works to make themselves unnecessary', 'Duplicating every office']::text[]),
  ('05', 3, 'To whom is power returned?', array['The founding family', 'The people it was drawn from', 'No one']::text[]),
  ('06', 1, 'What does the Avatar Vision Veto protect?', array['The founding values', 'The custodian''s preferences', 'Any party policy']::text[]),
  ('06', 2, 'Which bloc names the six founding values?', array['Value 1–6, entrenched (Clause 5)', 'A party manifesto', 'The ward budget']::text[]),
  ('06', 3, 'How are decisions kept?', array['In private minutes', 'In the immutable open ledger', 'In the custodian''s memory']::text[])
) as v(module_n, sort_order, prompt, choices) on m.n = v.module_n
on conflict (module_id, sort_order) do nothing;

insert into public.meyvanguard_quiz_answers (question_id, correct_index)
select q.id, v.correct_index
from (values
  ('04', 1, 1), ('04', 2, 0), ('04', 3, 1),
  ('05', 1, 0), ('05', 2, 1), ('05', 3, 1),
  ('06', 1, 0), ('06', 2, 0), ('06', 3, 1)
) as v(module_n, sort_order, correct_index)
join public.meyvanguard_modules m on m.n = v.module_n
join public.meyvanguard_quiz_questions q on q.module_id = m.id and q.sort_order = v.sort_order
on conflict (question_id) do nothing;
