# AGENTS.md — MeyChess

Two layers under one brand, one-way like every Mey enterprise:

| Layer | What it is |
|---|---|
| `pi/` | the appliance — python-chess + Kivy kiosk on chesspi. Tap-driven game flow, offline-first SQLite archive, Stockfish replies on the physical board. |
| `app/` | the phone companion PWA — Next.js on the MeyMatrix kit (`@meymatrix/*`), sun-voiced chrome, offline-first mirrors of the same archive. |

Both layers share the MeyGateway Supabase monolith tables
`meychess_games` / `meychess_moves` (see `../supabase/migrations/`). The
Pi writes with the service role from `pi/sync.env`; the phone writes through the app's server routes, which stamp the owner UID under RLS (the browser never logs in). **Apps never import each other**; the
phone app imports only the kit.

- Appliance rules, stack, Pi facts: `pi/AGENTS.md`
- Global law (brand, kit boundary, git, verify, deploy): `/mey/AGENTS.md`
  and its skills.
