# MeyVanguard — the machine that gives power back

Public manifesto site and live boards for MeyVanguard: liquid
democracy, community-owned utilities, open budgets — ward by ward.
Recreated 1:1 from meyvanguard.meygod.com on the current kit: the
existing `abyss` element (kit eyes everywhere), the `struggle` theme
pack (abyss-voiced, dark-first, pack_check clean both modes), and the
MeyAvatar-style axial navbar (centre eye enthroned with its bottom
tag, seven eyes always present).

Pages: landing (hero, Vision + Mission, How it works 01–06, main
components, Agency/Council/Alliance/Call/Academy boards), the seven
direction seats (Hero, Academy, Call, Alliance, Agency, Council,
Sword — each expanding its landing board with the Constitution
doctrine behind it), plus `/constitution` (Preamble + Parts I–IX from
`src/lib/constitution-data.ts`) and `/roadmap`.

## Boards are real

Browsing is public; acting needs a seat. Every board reads Supabase
rows seeded by `supabase/migrations/20261211140000_meyvanguard_boards.sql`
(named heroes, wards, squads, modules mirroring the original's data):

- **Council** (`meyvanguard_issues`, `_votes`, `_delegations`) —
  persisted votes with derived tallies, per-topic delegations
  (self / follow a hero / AI proxy) with revoke history.
- **Call** (`meyvanguard_squads`, `_squad_signups`) — squad-up toggles
  persist; counts derive from rows.
- **Academy** (`meyvanguard_modules`, `_module_progress`) — Start /
  Complete write timestamps; modules unlock sequentially.
- **Agency** (`meyvanguard_services`, `_reports`, `_report_backs`) —
  fault reports move open → in progress → fixed on the service board;
  heroes back repairs (unique per hero+service).
- **Muster** (`meyvanguard_muster`, insert-only anon) — the join form
  and squad hand-raises on the seat tails.

Mutations go through route handlers (`/api/council`, `/api/squads`,
`/api/academy`, `/api/reports`) with the session identifying the
hero; RLS scopes every write to its owner profile.

## Demo seats

`nomsa@meyvanguard.demo` (S hero, Bellville — academy 01–02 done, 03
in progress) and `sipho@meyvanguard.demo` (C recruit, Observatory —
module 01 done, voice delegated to Nomsa), shared demo password
`vanguard-hero-66` (one-tap on `/login`). Seed/relink any time with
`node scripts/seed-auth.mjs` (needs `SUPABASE_SERVICE_ROLE_KEY` in
`meyvanguard/.env.local`).

## Develop / deploy

Port 3125 (`pnpm dev:vanguard` from citadel, one dev server at a time
via `scripts/dev.mjs`). Deploys as `vanguard` in
`scripts/projects.tsv` to **meyvanguard.meyempire.com** via
`pnpm deploy:mey vanguard` (TODO row bootstraps project + domain + DNS).
