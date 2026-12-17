# MeyCitadel — Superhero Sanctuaries

The air enterprise (Layer: Renewal; mission "Superhero Sanctuaries"; vision:
superhero retreats). The first sanctuary stands in Cape Town: no signal in
the rooms, superhero spiritual training as the daily work, and cannabis in
the house for adult guests. Live at meycitadel.meyempire.com, dev port 3147,
theme pack `cloister` (air identity: dark stone chapel / dawn stone, serif
display, brass hairlines, the air green rationed to lit doors).

## Seats

| Eye | Seat | What lives there |
|---|---|---|
| sun | `/today` | House board: arrivals, in-house, departures, rota, dispatch |
| fire | `/practice` | Programme tracks + per-guest daily practice progress |
| air | `/call` | House announcements (keeper posts) |
| water | `/journal` | Guest journal — offline-first, owner-only |
| earth | `/rooms` | Sanctuary rooms + room-night bookings |
| sky | `/membership` | Tier derived from stays + renewal; door to the house menu |
| abyss | `/ledger` | Append-only cost ledger (stays, programmes, donations, refunds) |

`/dashboard` is the mandala selector (MeyMandalaTabs ritual, air selected).
`/house-menu` is the members-area, age-gated (18+) information menu: plainly
states nothing is sold or supplied through MeyCitadel in v1 — no prices, no
quantities for sale.

## Data (shared Supabase project, `meycitadel_` prefix)

Migrations `20261217180001`–`…010` in `citadel/supabase/migrations/`, applied
verbatim, FK-ordered: core (profiles/sanctuary/rooms) → bookings (gist
exclusion: two bookings can never hold one room-night) + ledger +
`meycitadel_book_room` RPC → programmes/enrolments/completions → journal/
announcements → rota/housekeeping + `meycitadel_transition_booking` RPC →
memberships view (tiers from stays) → RLS everywhere (guest rows
owner-scoped) → Cape Town seeds. All mutations go through route handlers
(`/api/bookings`, `/transition`, `/enrolments`, `/practice`, `/journal`,
`/announcements`, `/tasks`); journal + practice check-ins are offline-first
through IndexedDB outbox stores (`src/lib/offline.ts`).

Demo seats (one-tap on `/login`): Nala the guest (`nala-g`), Siya the keeper
(`siya-k`) — seeded by `scripts/seed-auth.mjs` on the citadel UUID prefix.

## Verify

```sh
pnpm --filter @meycitadel/app typecheck
node scripts/check-routes.mjs
```

Env: app-local `.env.local` (gitignored) — the three `NEXT_PUBLIC_*` keys
plus server-only `SUPABASE_SERVICE_ROLE_KEY` (see `.env.example`).
