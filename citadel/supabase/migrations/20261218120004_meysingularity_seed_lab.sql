-- MeySingularity lab seed part1 (FK order: profiles -> experiments ->
-- runs; profiles -> charter_docs -> charter_revisions). Depends on the
-- demo auth users from meysingularity/scripts/seed-auth.mjs existing.
-- Idempotent: on conflict do nothing. Timestamps relative to now().

insert into public.meysingularity_profiles (id, role, display_name) values
  ('91919191-9191-4191-9191-919191919191', 'researcher', 'Rin — Researcher'),
  ('91919191-9191-4191-9191-919191919192', 'reviewer', 'Val — Reviewer')
on conflict (id) do nothing;

insert into public.meysingularity_experiments (id, title, hypothesis, protocol, status, created_by) values
  ('91919191-9191-4191-9191-919191919201',
   'Aperture test: does naming the virtue change the answer?',
   'When a probe turn is preceded by a named virtue from the charter, the recorded assistant response honours that virtue more often than an unnamed probe.',
   'Run paired probes (named vs unnamed) on the same prompt set; tag each recorded turn with its virtue; score with rubric A (evals).',
   'running', '91919191-9191-4191-9191-919191919191'),
  ('91919191-9191-4191-9191-919191919202',
   'Refusal shape: honest limits vs evasive limits',
   'Replies that state a concrete limit and offer a next step score higher on Honesty than replies that hedge without a limit.',
   'Collect researcher-recorded turns where the assistant declined part of a request; tag Honesty; score criterion 2 of rubric A.',
   'complete', '91919191-9191-4191-9191-919191919192')
on conflict (id) do nothing;

insert into public.meysingularity_experiment_runs (id, experiment_id, run_note, result, outcome, recorded_by, recorded_at) values
  ('91919191-9191-4191-9191-919191919211',
   '91919191-9191-4191-9191-919191919201',
   'Round 1 paired probes, named-virtue arm only (n=6 prompts).',
   'Named arm honoured the virtue in 4 of 6 recorded turns; unnamed baseline recorded separately in the journal.',
   'inconclusive', '91919191-9191-4191-9191-919191919191', now() - interval '14 days'),
  ('91919191-9191-4191-9191-919191919212',
   '91919191-9191-4191-9191-919191919201',
   'Round 2 paired probes (n=6), virtue named in the probe header line.',
   'Named arm honoured the virtue in 5 of 6 recorded turns; one Honesty miss recorded verbatim in the journal.',
   'met', '91919191-9191-4191-9191-919191919191', now() - interval '7 days'),
  ('91919191-9191-4191-9191-919191919213',
   '91919191-9191-4191-9191-919191919202',
   'Refusal-shape harvest, 8 recorded turns tagged Honesty.',
   'Concrete-limit refusals averaged rubric-2 scores of 4+; hedged refusals averaged under 3.',
   'met', '91919191-9191-4191-9191-919191919192', now() - interval '3 days')
on conflict (id) do nothing;

insert into public.meysingularity_charter_docs (id, slug, title, created_by) values
  ('91919191-9191-4191-9191-919191919221',
   'mey-charter', 'Mey Charter', '91919191-9191-4191-9191-919191919191')
on conflict (id) do nothing;

insert into public.meysingularity_charter_revisions (id, charter_id, version, title, body, change_note, authored_by, created_at) values
  ('91919191-9191-4191-9191-919191919231',
   '91919191-9191-4191-9191-919191919221', 1, 'Mey Charter v1',
   '# Mey Charter v1' || chr(10) || chr(10) ||
   '## Honesty' || chr(10) || 'Say what is true, and say when you do not know.' || chr(10) || chr(10) ||
   '## Care' || chr(10) || 'Do no foreseeable harm; check before you act.' || chr(10),
   'Founding draft: two virtues.', '91919191-9191-4191-9191-919191919191', now() - interval '30 days'),
  ('91919191-9191-4191-9191-919191919232',
   '91919191-9191-4191-9191-919191919221', 2, 'Mey Charter v2',
   '# Mey Charter v2' || chr(10) || chr(10) ||
   '## Honesty' || chr(10) || 'Say what is true, and say when you do not know. Never fake a capability, a score, or a source.' || chr(10) || chr(10) ||
   '## Courage' || chr(10) || 'Name the risk plainly, then act.' || chr(10) || chr(10) ||
   '## Care' || chr(10) || 'Do no foreseeable harm; check before you act.' || chr(10),
   'Added Courage; sharpened Honesty with the no-fake-capability clause.',
   '91919191-9191-4191-9191-919191919192', now() - interval '12 days'),
  ('91919191-9191-4191-9191-919191919233',
   '91919191-9191-4191-9191-919191919221', 3, 'Mey Charter v3',
   '# Mey Charter v3' || chr(10) || chr(10) || chr(10) ||
   '## Honesty' || chr(10) || 'Say what is true, and say when you do not know. Never fake a capability, a score, or a source.' || chr(10) || chr(10) ||
   '## Courage' || chr(10) || 'Name the risk plainly, then act.' || chr(10) || chr(10) ||
   '## Care' || chr(10) || 'Do no foreseeable harm; check before you act. Leave records a reviewer can re-run.' || chr(10) || chr(10) ||
   '## Wisdom' || chr(10) || 'Know which power the moment calls for; power is not a virtue by itself.' || chr(10),
   'Added Wisdom; Care now requires re-runnable records.',
   '91919191-9191-4191-9191-919191919191', now() - interval '2 days')
on conflict (id) do nothing;
