# MeyAtlas — expedition planner

The Mey ecosystem's trip-planning app, bound to the `chart` theme pack
(brass on deep ink-teal; warm laid paper in light) and the temporary
`compass` element — a compass rose of four long cardinal points around
the shared Mey eye.

Live at https://meyatlas.meyempire.com · dev on port 3121
(`pnpm dev:atlas`, one dev server at a time via `scripts/dev.mjs`).

## Pages

- `/` — chart home: compass hero, live place search (Nominatim), trip charts.
- `/trips` — every expedition chart + rule a new one.
- `/trips/[id]` — a trip chart: cover photo (Supabase `meyatlas-covers`
  bucket), stops as a ruled timeline with live Open-Meteo weather and
  Wikimedia Commons photos per pin, purser's plate (budget, expenses,
  Frankfurter conversion at the ECB rate).
- `/explore` — 250 countries from the REST Countries dataset (capital,
  currencies, languages, flag, timezones, population) + Commons photos.
  Deep link: `?country=ZA`.
- `/settings` — chart light (dark/light), on-device sync state.

## Data

- Supabase (shared project, `meyatlas_` prefix):
  `meyatlas_trips`, `meyatlas_stops` (real lat/lng), `meyatlas_expenses`.
  Migration: `supabase/migrations/20261211000002_meyatlas_trips.sql`
  (RLS on everything, permissive anon policies — public planner,
  integrity via CHECK constraints; realtime publication on all three).
  Seed: Garden Route, Cape Town → Gqeberha.
- Offline-first: IndexedDB mirrors (`src/lib/atlas-db.ts`,
  `@meymatrix/pwa` synced stores) are the truth the UI reads; flush
  pushes/pulls through `@meymatrix/supabase`. Realtime changes pull
  into every open session.
- Live keyless APIs (`src/lib/places.ts`), each failing soft to its own
  unavailable plate: Nominatim search, Open-Meteo weather, Wikimedia
  Commons photos, Frankfurter v1 rates, and the REST Countries dataset
  via its jsDelivr mirror (v3.1 REST is deprecated, v5 needs a key).

## Laws honored

- Secrets only in `.env.local` (gitignored) and the Vercel project's env.
- Kit changes (compass element + chart pack) live in `@meymatrix/ui`;
  this app only binds `theme="chart"`.
- Deploy: `bash scripts/deploy.sh atlas` from citadel; DNS via
  `scripts/dns.sh meyatlas`.
