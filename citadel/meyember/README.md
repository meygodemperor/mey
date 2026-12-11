# MeyEmber — community workshop & tool library

Full-stack Mey app on the axial nav, bound to the **furnace** theme
(cast-iron dark canonical, blueprint-paper light) and the **ember**
element (cast furnace-mouth eye). Built by a sub-agent from a plain
brief; screenshot-iterated in both modes, desktop and mobile.

## The seven directions

| Direction | Page | What writes |
|---|---|---|
| Sun | `/` Today | dashboard reads: bookings, tools out, announcements, fund |
| Fire | `/classes` | enrolments → `meyember_enrolments` |
| Air | `/book` | workbench bookings → `meyember_bookings` (overlap-checked) |
| Water | `/members` | searchable directory read |
| Earth | `/tools` | borrow/return → `meyember_tools` status flips for real |
| Sky | `/council` | votes → `meyember_votes` (one stance per voter, upsert) |
| Abyss | `/campaigns` | contributions → `meyember_contributions` + live ledger |

## Backend

One shared Supabase project, `meyember_`-prefixed tables
(migration: `supabase/migrations/20261211000001_meyember_workshop.sql`).
No login seat: this is a public community board, so RLS grants the
publishable key select/insert/update bounded by CHECK + UNIQUE
constraints (no delete). Members, bays and ledger rows are fictional
seed data with timestamps relative to `now()`.

Env (per app, from `citadel/.env.local`): `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Vercel project env carries the
same pair.

## Theme provenance

References screenshotted into `meymatrix/dev/public/inspire/furnace/`:
teenage.engineering (OP-1 product page), brutalistwebsites.com,
are.na. Evidence → tokens: warm paper + hairlines + square plates +
one restrained accent (TE), mono-everywhere ledger labels
(brutalist), black-ground enumerated restraint (Are.na) — fused into
cast-iron dark / blueprint light with hot-orange furnace accents.
`mey_pack_check furnace` is green (all 15 surfaces voiced).

## Run / verify

```sh
pnpm dev:ember                      # port 3117
pnpm --filter @meyember/app typecheck
```
