# MeyMatrix — superhero VR training

The shadow enterprise (Layer: Integration). The training OS around the
headset: the headset work happens elsewhere; MeyMatrix is everything
around it — starter programmes, session imports, derived skills, and a
practice log where failure costs nothing.

Published at meymatrix.meyempire.com. Theme pack `observatory`
(shadow identity, dark canonical). Dev port is allocated by
`scripts/new-app.mjs` — see `package.json`.

## Seats

Axial nav rides the lightning row (the kit row that seats shadow),
eyes only — account and mode controls live in the footer/settings.

| Eye | Seat | Route |
|---|---|---|
| shadow | Board | `/` (public landing when signed out) |
| wheel | Programmes | `/programmes` (+ library / stages shelves) |
| lightning | Skills | `/skills` (+ progression / assessments shelves) |
| abyss | Practice | `/practice` (+ log / trends shelves) |
| tree | Scenarios | `/scenarios` |
| sky | Assistant | `/assistant` (rule-based derived summaries over your rows) |
| cross | Import | `/import` |

## Backend

Shared Supabase project, `meymatrix_` prefix (verified free before
the build; kit tables use other prefixes). Migrations:
`supabase/migrations/20261218090001_*` … `20261218090011_*` plus
`20261218090112_meymatrix_coach_read` —
FK-ordered, ≤8KB each: profiles → programmes/stages → catalogue →
imports/sessions → assessments/enrolments → RLS + `meymatrix-imports`
bucket → catalogue seeds → demo people/sessions → coach-read policy.

RLS is owner-scoped (a coach also reads their trainees' sessions).
Mutations go through `/api` routes only. Manual session logs queue
in IndexedDB offline and sync idempotently on `client_session_id`.

## Demo seats

Trainee Ada Voss and Coach Merritt (one-tap on the login page,
shared demo password). Seed auth users:

```sh
node scripts/seed-auth.mjs   # needs SUPABASE_SERVICE_ROLE_KEY in .env.local
```

Seed UUIDs are this app's allocated pair on the shared project
(`decade01-…` / `decade02-…`); run `node scripts/check-seed-uuids.mjs`
before changing them.

## Import formats

CSV or JSON exports (headset/simulator): scenario, score (0–100),
duration, heart rate, attempts, played-at, skill columns are
recognised under common spellings; everything else is reported as
ignored. The "demo export" button on the Import seat generates a
sample CSV in-browser and runs the same job.

## Develop

```sh
pnpm install
node scripts/dev.mjs start matrixweb   # from the citadel root, Node 24
pnpm --filter @meymatrixweb/app typecheck
```
