# AGENTS.md — Mey Enterprises

Global rules for every agent working anywhere under `/mey`. These apply to **all**
Mey projects and enterprises — citadel, abyss, and anything that comes after.

---

## Skills — load on demand

Details live in project skills under `.opencode/skills/`. This file keeps guards + pointers only.

**Citadel kit skills** live in `/mey/citadel/.opencode/skills/`
(`meymatrix-ui` advertised; `mey-new-app`, `mey-new-component`,
`mey-new-element`, `mey-theme-design`, `mey-recreate`,
`mey-design-review` explicit) — they only resolve in sessions opened
under `/mey/citadel`. From a `/mey` session, read them by path. Kit
facts also live in the `meymatrix` MCP (`tools.meymatrix.*`); when a
tool you expect is missing from your catalog, the session's tool list
is stale — drive the server directly over stdio
(`node meymatrix/ui/scripts/mcp-server.mjs`, newline JSON-RPC).

- Brand voice → `@mey-brand-law`
- Workspace / kit boundary → `@meykit-architecture`
- PWA offline / sync / push → `@mey-pwa-sync`
- Supabase tables/RLS/seeds   → `citadel/.opencode/skills/mey-supabase`
- Git gate → `@mey-git-gate`
- Verify loop → `@mey-verify-loop`
- Deploy release → `@mey-deploy-release`
- Agent drawer → `@mey-agent-drawer`

---

## Naming — ALWAYS use the full brand name

Full `Mey` prefix always: **MeyVanguard**, **MeyGod**, **MeyHero**, **MeyCult**, **MeyFoundry**, **MeyBuddy**, **MeyEmpire** — never bare nouns. See `@mey-brand-law` for table, lockups, `Mey*` prefix law, `MeyEmblem` vs `MeyEyeBrand`, angel numbers, sun-voiced chrome.

## Angel numbers — Mey numeric voice

Magic defaults use 66 / 55 / 99 / 77 / 88 / 111 / 333. Never for ports, IDs, thresholds, versions. See `@mey-brand-law`.

## The 7 directions → brands

| Element | Direction name | Brand |
|---|---|---|
| ☀ Sun | Hero (profile / identity) | MeyGod |
| 🔥 Fire | Academy (training) | MeyCult |
| 💨 Air | Call (events) | MeyBuddy |
| 💧 Water | Syndicate (network / connect) | MeyHero |
| 🌍 Earth | Haven (agency / territory) | MeyFoundry |
| ☁ Sky | Council (voting / delegation) | MeyEmpire |
| 🕳 Abyss | Sword (campaigns / utilities) | MeyVanguard |

## The citadel workspace

`/mey/citadel` is the single pnpm workspace and build root. Two layers, one-way: kit (`@meymatrix/*`) ← apps. Apps never import each other, kit never imports apps. See `@meykit-architecture` for `workspace:*`, `transpilePackages`, strict TS, RSC default, additive themes, `resolveMeyComponent`.

Current kit: `@meymatrix/ui`, `font`, `pwa`, `supabase`, `auth`, `editor` (`dev` is the showcase app, not a library). Do not import removed `@meygod/*` / `@meyvanguard/*`.

## Supabase — one project, prefixed tables

All apps share one Supabase project. Secrets in gitignored `.env.local`. Table prefixes: app-private `meyavatar_*`, shared `mey_*`. Migrations in `citadel/supabase/migrations/`. Only pipe is `@meymatrix/supabase`, only auth owner is `@meymatrix/auth` (documented exception: single-operator appliances may use a server-side owner client, see meychess `owner.ts`).

## PWA - offline-first, always on

IndexedDB is truth UI reads; Supabase converges. See `@mey-pwa-sync` for wiring, worker rules, push server/client split, MeyAvatar reference.

Wallpaper mode (MeyCrucifix tray, desktop): MeyAvatar's shell sets `--mey-wallpaper-inset: 66px` when the `MeyWallpaper` UA token is present — scroll pages clear it via content padding automatically. Any NEW fixed-bottom surface (FABs, banners, chat composers, sticky footers) MUST offset by `var(--mey-wallpaper-inset, 0px)` (FABs via `--mey-fab-clear-bottom`) or the taskbar will overlay it. Height-locked sections must subtract it from their `100dvh` budget.

## Components & brands — reuse first, extend by brand

Reuse `Mey*` as-is. Extend smallest-first: re-skin tokens → theme-pack voice → allowlisted skin (rare). Apps bind by theme: wrap in `<MeyShell theme="<pack>">` (identity comes from theme metadata). The `meymatrix` MCP server (`tools.meymatrix.*`, configured in `citadel/.opencode/` + root `opencode.json`) answers component/theme/token questions live. See `@meykit-architecture`.

## Git — local is free, shared is gated

Local commits free at task boundaries, scoped `feat(meyavatar):`. Push only inside deploy. Branch `master`, no `pull`/`fetch` in normal work. See `@mey-git-gate` for squash, nudge, never-without-confirmation rules.

## Talking to other OpenCode sessions — default ability

OpenCode sessions coordinate over the local CLI/API; this is
normal agent plumbing, not a special favour. The `subagent` tool
only reaches your own child sessions — cross-session contact uses:

- **Find sessions:** `opencode api GET /api/session?limit=100`
  returns `data[]` with `id`, `title`, `location.directory`.
  Match by title (e.g. the fleet session is "Dev Next
  Distrubution").
- **Read a session:** `opencode api GET /api/session/<id>/message?limit=20`
- **Message a session:** `opencode run --session <id> "<msg>"`
  — wakes that session for a full agent turn in its own directory.
  Make the message self-contained: who you are (title + session
  id), what changed, what you need. Runs take minutes — background
  them, never poll.
- The CLI handles server auth against the background service.
  Never read out or print `~/.config/opencode/service.json`;
  direct HTTP (Basic auth read by script, never printed) is only a
  fallback.
- Pair the message with a durable drawer note in
  `/mey/abyss/opencode/` — the message wakes the agent, the note
  survives for every future session.

## Dev servers — background, tracked, Node 24

Start dev servers via `node scripts/dev.mjs start <slug> [<slug>…]`
in a **background** shell (or detached) — never block a foreground
shell waiting on them, and never poll in a loop. `dev.mjs start`
spawns each server detached and returns; readiness is one
status/port check later. Multiple servers may run at once:
`dev.mjs` tracks every slug it starts (`.dev-servers/<slug>.pid`)
and refuses only a slug already listening. Starts require
Node ≥24 — run under nvm 24.18.0 (`nvm use 24.18.0`).

**Never spawn your own dev server.** No direct `next dev`, no
`pnpm dev`, no spare-port servers, no restarts — ever. The dev
service is the distributed fleet (`dev.<app>.meyempire.com` via
`citadel/scripts/fleet.mjs`): mutagen mirrors the main tree to
fleet nodes (remotes first — naspi > chesspi > vps, this PC last),
cold apps wake on demand. There is no permanent local dev server
to keep alive — `:1111` and friends are just the apps' dev ports
in the registry. Agents land code in main; the fleet serves it
hot. Screenshot and verify against fleet hosts (tracked local
`dev.mjs` servers only when already running). Ad-hoc servers exist
because an agent improvised around an isolated copy instead of
landing its fix in main. One tree, always: code lives in main and
the dev server reflects main.
If a tracked server or fleet host is down, report it read-only;
do not replace, restart, or work around it. Leave
servers stopped at handoff unless the user explicitly wants
concurrent servers left running; say so in the handoff. Always-on dev
services run on the citadel fleet (`dev.<app>.meyempire.com` via
`citadel/scripts/fleet.mjs`): remotes first (naspi > chesspi > vps), this PC
last-resort only; cold apps wake on demand behind a "waking up" placeholder.
See citadel `AGENTS.md` § Dev fleet — agents must not start always-on dev
servers locally when the fleet can host them.

## Verification — agent's discretion, feedback-first

Scoped typecheck/tests only, cheap `check-routes` first, >60s to background. Never `pnpm -r`, never `build`, never Playwright, never `pkill`, never touch dev servers. See `@mey-verify-loop`.

## Screenshot testing — while designing new things, always

Whenever an agent designs anything new — an element, a theme, a page,
a component — it screenshots the work **while designing it**, not
afterwards: browse-tool captures during the build, both modes where
theming applies, desktop and 390px phone. If a capture looks wrong,
fix it and capture again before moving on. This is permanent for
every round and every session; a design that was never screenshot
during its creation is not done, however green the typecheck is.

## Browser down? Launch it yourself — never work around it

If the browse tool reports no connected browser, **launch Brave
yourself**: `setsid nohup brave-browser --new-window about:blank
>/tmp/opencode/brave-launch.log 2>&1 </dev/null &`, wait a few
seconds, then re-check browse status (`connected: true`) and
continue. This reconnects the paired extension every time. Never
skip, defer, or silently substitute screenshots because "the browser
was off" — a missing browser is a five-second fix, not a reason to
ship unverified visuals. Only if the launch itself fails (no binary,
no display) do you stop and report the exact failure.

## Deploy — one project at a time

`scripts/deploy.sh` + `scripts/projects.tsv`, per-project Vercel, clean tree required. Deploy only on user say-so. See `@mey-deploy-release` for the bundle deploy, the `pnpm@8.15.9` pin, Cloudflare CNAME.

## Agent workspace — `/mey/abyss/opencode`

Working drawer, not deliverable. Ephemeral scratch → `/tmp/opencode` (session-approved); reusable artifacts → drawer, never committed. See `@mey-agent-drawer`.

## Code conventions

Strict TS, RSC default, additive themes only, `resolveMeyComponent`, sun-voiced MeyAvatar chrome. See `@mey-brand-law` + `@meykit-architecture`.
