# MeyHeroix — the social network for heroes

An impact social network built on `@meymatrix/ui`: deep comic red grounds,
ink panels, gold bursts and halftone dots (theme pack **`pow`**, identity
element **`burst`** — the Mey eye inside a comic starburst). Dark mode is the
deck's red; light mode is warm cream paper with red ink and gold impact
moments.

## Product rules (enforced in code + schema)

- **No like button, no follower counts — anywhere.** The only applause is
  **Support** (+2 impact to the deed's hero) and **Inspired** (+1).
- **Impact Score is never typed in.** It is `SUM(points)` over the append-only
  `meyheroix_impact_ledger`, minted only by route handlers:
  `deed_verified` = deed points, `objective_completed` = objective points,
  `challenge_completed` = challenge bonus, `support_received` = 2,
  `inspired_received` = 1. Unique `(hero, kind, ref, actor)` guards make
  every mint idempotent under retries/offline flush.
- **Discovery** is the Netflix of inspiration (hero-journey + Rising Heroes
  rails). The **Heartbeat** feed streams deeds live over Realtime.
  **Challenges** move people from scrolling to doing; completing objectives
  mints impact. A hero's profile is the **Hero Card**: photo, name, big
  verified Impact Score, earned badges, deed timeline.

## Pages

`/` Discovery · `/feed` Heartbeat · `/deed/[id]` · `/heroes` directory ·
`/heroes/[slug]` Hero Card · `/challenges` · `/challenges/[slug]` ·
`/board` Impact Board · `/alerts` (seat) · `/settings` (seat) · `/login`

Nav is the kit's axial navbar with **all seven eyes** seated (Discovery,
Heartbeat, Challenges, Heroes, Board, Alerts, Settings) — top bar on
desktop, bottom dock on mobile, current page enthroned centre.

## Data

- Supabase project shared with the Mey ecosystem; tables prefixed
  `meyheroix_`, migrations in `citadel/supabase/migrations/`
  (`20261211120101` core → `…113` extra deeds, FK order). RLS everywhere;
  mutations only via route handlers (`/api/reactions`, `/api/objectives`,
  `/api/challenges/accept`, `/api/deeds`, `/api/profile`,
  `/api/notifications/read`) using the session to identify the hero and the
  kit service client to mint.
- **Deed photos are real**: served live from the Wikimedia Commons API by
  per-deed keyword (`src/lib/commons.ts`, verified shape, fail-soft per
  card to a halftone burst plate). Own photos upload to the public
  `meyheroix-deeds` storage bucket.
- **Offline-first**: Support/Inspired ticks, accepts and objective ticks
  write to IndexedDB outbox stores first (`src/lib/offline.ts`), flush via
  the PWA kit on reconnect; action state mirrors in IndexedDB.
- **Demo seats**: `mara@meyheroix.demo` / `priya@meyheroix.demo`, password
  `heroix-hero-66` (one-tap on the login page).

## Develop / deploy

Port 3123 (`pnpm dev:heroix` from citadel, one dev server at a time via
`scripts/dev.mjs`). Deploys as `heroix` in `scripts/projects.tsv` to
**meyheroix.meyempire.com** via `pnpm deploy:mey heroix`.
