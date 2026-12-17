# MeySaviour — superhero disaster aid

Cross-enterprise app (Resilience layer): incidents triaged in the open,
response teams deployed from a public board, and a public aid ledger that
traces every rand donation → deployment funding → field spend. Funds are
recorded by coordinators when they land at the depot; MeySaviour moves
no money in v1 — the ledger is the public record of what was received,
allocated and spent. Seeded demo rows and build-probe rows carry visible
`seeded`/`probe` labels so they never pass as live operations.
Published at meysaviour.meyempire.com. Theme pack: `depot` (identity
`cross`, dual-mode steel-slate depot / ledger paper).

## Surfaces

Public (no account):

- `/` — fund position, open incidents with coverage, live deployments,
  shelter snapshot.
- `/incidents` — the board across the lifecycle
  (reported → triaged → active → contained → closed), realtime refresh,
  per-incident Open-Meteo weather cards, after-action reviews.
- `/report` — public report form; offline reports queue in IndexedDB
  and sync on reconnect (idempotent on `client_report_id`).
- `/ledger` — donations under donor aliases (alias-shaped labels only:
  no full names, emails or phone numbers), per-deployment funding trace
  and spend entries. Append-only.
- `/shelters` — derived bed occupancy + depot stock levels.

Seats (login; demo seats on the login page):

- `/dashboard` (Ops; mandala seats Triage / GDACS feed / Reviews) —
  coordinator triage + lifecycle moves, responder team panel.
- `/dashboard/gdacs` — GDACS CAP candidates (CC BY 4.0); a coordinator
  pull parses the feed, acceptance opens a triaged incident.
- `/dashboard/reviews` — after-action reviews per incident.
- `/deployments` (Teams) — teams/skills/availability, assignments,
  derived coverage, funded-vs-spent per deployment.

Nav: `AppSeatNav` (galaxy pattern) — lightning-origin row with the cross
eye enthroned centre; eyes only, sign-out and the mode switch live in
the footer account bar.

## Backend — shared Supabase, `meysaviour_*` prefix

Migrations `20261218010001…08` + honesty pass `20261218020001…03` in
`citadel/supabase/migrations/` (core → teams/deployments → ledger+guards →
shelters/stock/reviews → RLS/realtime → seeds → origin labels → actor
stamps → lifecycle history). RLS: public read on the boards and ledger;
writes only through `/api` routes with the caller's session;
append-only tables have no update/delete policies. DB triggers refuse
donation over-allocation and deployment over-spend, so the trace can
never silently break. Seat-created rows carry NOT NULL `recorded_by` FKs
to profiles; incident status moves go through the
`meysaviour_transition_incident` RPC (adjacency + close-requires-review
validated in SQL) with the actor-stamped `meysaviour_lifecycle_history`
trigger writing in the same transaction.

External feeds (both preflight-verified 2026-12-17, both fail soft):

- GDACS CAP `gdacs.org/xml/gdacs_cap.xml` — keyless RSS+CAP; parsed
  server-side (`src/lib/gdacs.ts`), candidates need coordinator
  acceptance before they are ours.
- Open-Meteo forecast — `current=temperature_2m,weather_code,wind_speed_10m`
  + daily extremes/precip, `timezone=auto` (`src/lib/weather.ts`).

Env: app-local `.env.local` (gitignored) — `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_MEY_PUSH_VAPID_PUBLIC`,
plus `SUPABASE_SERVICE_ROLE_KEY` for `scripts/seed-auth.mjs` only.

Demo seats: coordinator `coordinator@meysaviour.demo`, responder
`responder@meysaviour.demo`, shared password `saviour-hero-66`
(`src/lib/demo-seats.ts` ↔ `scripts/seed-auth.mjs`, UUIDs d15a…/d15b…).

## Verify

```sh
pnpm --filter @meysaviour/app typecheck
node scripts/check-routes.mjs
```

Screenshot every page desktop + 390px in both depot modes after visual
changes. Prod PWA check: exactly one service-worker registration.
