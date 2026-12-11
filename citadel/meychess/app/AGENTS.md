# AGENTS.md — MeyChess phone app (appliance variant)

Phone companion PWA for the physical board: live mirror, archive, play,
stats. Dev port 3111. Binds `theme="porcelain"` via `ChessShell`; palette
is app-local `--color-ch-*` in `globals.css`.

Auth posture (intentional): **the browser never logs in.** Server routes
(`src/app/api/archive/*`) stamp the owner UID server-side via
`src/lib/owner.ts`; the site-wide fallback UID there must stay env-driven
in new code. Data: `meychess_games`/`meychess_moves` (see
`../../supabase/migrations/`), local truth in IndexedDB
(`src/lib/chess-db.ts` on `@meymatrix/pwa` sync).

Verify: `pnpm --filter @meychess/app typecheck`.

Known gaps: no `ui/theme` or porcelain pack import (works via shell
self-scoping); PWA mount/worker are app copies (kit `MeyPwaBanners` not yet
built). Parent rules: `../AGENTS.md`, appliance rules in `../pi/AGENTS.md`.
