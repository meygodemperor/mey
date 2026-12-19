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

## HARD NOTE — anything over 30 seconds runs in the background (2026-12-18, owner)

**Any command expected to take more than ~30 seconds must run as a background task** (background shell, then keep working; completion notification resumes you). Never block the foreground on long-running work — typechecks, test suites, installs, deploys, fleet operations. Launch it in the background, state that it's running, and continue with independent work or end your turn. The owner must never be left watching a spinner wondering if the agent is hung, and no background task may run unbounded without a timeout.

## HARD NOTE — kit-first law (2026-12-18, owner)

**In general, if something is supposed to be available to all the apps, it belongs in the MeyMatrix kit — not copied per app.** When the owner says a thing should work across all the apps, implement it once in the kit (`@meymatrix/ui`, `@meymatrix/auth`, `@meymatrix/supabase`, `@meymatrix/pwa`) and have each app mount the kit piece in a few lines. Per-app copies of cross-app behaviour (auth routes, login buttons, session handling, prompt anchoring) drift and must be swept repeatedly — that is the failure this law prevents. The test before writing app code: "will every app need this?" If yes, it goes in the kit first; the app change is then only the mount.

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

**Theme isolation law (2026-12-18):** everything visual is themeable per app — primary foreground/background, fonts, accents, shadows, anchoring — through the theme/element system, and a theme or kit change made for one app must never repaint another app's settled surfaces. Element voice (fonts, element accent, on-accent ink) is the element's published contract; pack bags fill register gaps, they do not destroy working element rendering. When a kit change would alter an existing app's look, that is a regression to avoid or call out explicitly — new apps adapt to the system, settled apps keep their look.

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
- **Receiving ANY cross-session message: spawn a subagent, don't
  burn your main context.** Delegations AND replies/reports back
  alike (owner law, extended 2026-12-19): when another session
  messages you — whether it hands you work or reports results that
  spawn follow-up work — acknowledge briefly, then hand execution
  to a `subagent` (general/explore) with a self-contained brief and
  keep your main thread free for the owner. Consuming the receiving
  session's main context with cross-session work derails its owner
  conversation — that is the failure this rule prevents (observed
  2026-12-19). Senders: phrase every message subagent-ready —
  self-contained brief plus "execute via subagent, keep your main
  context free" (for replies: include commit hashes, evidence, and
  explicit follow-ups for the receiver's subagent).
- **Small-fix exception (owner, 2026-12-19):** a scoped kit fix that is
  not a new feature or systematic change (bugfix, token/pin correction)
  may be landed directly by the app primary session that found it — no
  delegation to MeyGateway needed. MeyGateway takes over only new
  features and systematic changes. Report the hash in your final answer;
  don't open a cross-session thread for a small fix.

### Primary sessions — one per app (13)

There are thirteen primary OpenCode sessions, one per app, titled
exactly with the brand name. **App-specific work delegates to that
app's primary session** (verified against this registry — check
title *and* id in `opencode api GET /api/session` before sending;
a wrong-session delegation happened 2026-12-19 when app work went
to a task session in the same directory). Other sessions opened in
the same directories are secondary/task sessions (audits, incident
chases) — they are not the app's owner unless the owner names them.

| App | Primary session title | Session id |
|---|---|---|
| MeyAvatar | MeyAvatar | `ses_d74f1fc36ffe3TtomsZc5Zb3Z2` |
| MeyGateway | MeyGateway | `ses_da8678e9dffe3acq9qj7ee1Lmo` |
| MeyHero | MeyHero | `ses_d7a8b7259ffeG82oqHg5PHbd2Z` |
| MeyAgency | MeyAgency | `ses_d74f17a37ffe6r80UFakp3yq7l` |
| MeyFoundry | MeyFoundry | `ses_d74f179b5ffeGtXOllTLC6Z2Ej` |
| MeyCitadel | MeyCitadel | `ses_d74f17788ffe0izXjN670wfPt9` |
| MeyParadise | MeyParadise | `ses_d74f1754effesMa9PiW6z3VbBJ` |
| MeyMatrix | MeyMatrix | `ses_d74f168eaffewef0mVL4SYM6Lx` |
| MeySaviour | MeySaviour | `ses_d74f166c7ffeD6sX5FLWPdoge7` |
| MeySuperpower | MeySuperpower | `ses_d74f1669dffeN1jffMC30G0AU5` |
| MeyGalaxy | MeyGalaxy | `ses_d74f16665ffeXnCl6SXd6XwWf5` |
| MeySingularity | MeySingularity | `ses_d74f16615ffeRUVYuytteK3aOM` |
| MeyVanguard | MeyVanguard | `ses_d7aa4b3d7ffep5rtnK7W92GgZq` |

Registry source: `opencode api GET /api/session?limit=200` filtered
by exact brand titles (most primaries live in
`/mey/brands/<app>` session folders). When a primary is recreated,
update this table in the same change.

## Dev servers — background, tracked, Node 24

Start dev servers via `node scripts/dev.mjs start <slug> [<slug>…]`
in a **background** shell (or detached) — never block a foreground
shell waiting on them, and never poll in a loop. `dev.mjs start`
spawns each server detached and returns; readiness is one
status/port check later. Multiple servers may run at once:
`dev.mjs` tracks every slug it starts (`.dev-servers/<slug>.pid`)
and refuses only a slug already listening. Starts require
Node ≥24 — run under nvm 24.18.0 (`nvm use 24.18.0`).

**Owner-facing links are fleet links only.** Give the owner
`dev.<app>.meyempire.com` links — never localhost dev-server links.
If an app is down, wake it via `fleet.mjs`; do not start a local
server (dev.mjs or otherwise) to hand out a URL.

**Agents never spawn ad-hoc dev servers** — no direct `next dev`,
no `pnpm dev`, no spare-port servers, no isolated copies. The
sanctioned paths are `scripts/fleet.mjs` (fleet hosts; agents
SHOULD use it to bring apps up) and `scripts/dev.mjs` (this PC,
foreground work). The dev service is the distributed fleet
(`dev.<app>.meyempire.com`): mutagen mirrors the main tree to
fleet nodes (remotes first — naspi > chesspi > vps, this PC last),
so the fleet serves the **uncommitted** tree as-is — your edits
are live on dev.* within seconds. There is no permanent local dev
server to keep alive (`:1111` etc. are registry ports); never
restart/kill the owner's local dev.mjs servers. Cold app =
"waking up…" placeholder, real app in ~1–3 min — not an error,
never "fix" it with a local server. LRU caps (naspi 6, chesspi 5,
vps 3, citadel 2) may evict idle apps; down nodes are excluded
automatically (`fleet.mjs status` ▲/▼) and their apps wake
elsewhere. Transient 500s during host overload are melt symptoms
— check node health/load before debugging an app. Fleet commands
via fleet.mjs only (status/doctor/start/stop/move/sync/bootstrap/
render/dns) — never hand-edit nginx on the VPS, hand-copy code to
nodes, edit fleet.tsv's legacy tunnel column, add/remove registry
rows without render + tunnel regeneration, or systemctl-stop
meydev units en masse over ssh. Known live noise: MeyMultiverse
500s (orbit eye bug, app-side); first-load chunks crawl on Pi
Wi-Fi (VPS cache makes repeats fast). Down nodes: report
read-only (owner power-cycles Pis; watchdog usually recovers in
~15 min). Leave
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

## Deploy — one project at a time; fleet deploys are MeyGateway-only

`scripts/deploy.sh` + `scripts/projects.tsv`, per-project Vercel, clean tree required. Deploy only on user say-so. See `@mey-deploy-release` for the bundle deploy, the `pnpm@8.15.9` pin, Cloudflare CNAME.

**Fleet-wide (all-app) prod deploys belong to the MeyGateway primary
session only** (owner law, 2026-12-19): it is the station networked
with all apps. The sanctioned tool is `citadel/scripts/deploy-all.mjs`
(parallel, bounded jobs, clean-closure preflight, per-app logs) —
mechanically gated on the MeyGateway primary session id and refuses
everyone else. App primary sessions deploy only their own app, only
on explicit owner say-so; they do not mass-deploy and do not ask
MeyGateway to do it for them as a favour — cross-app waves are
MeyGateway's job by design.

**Vercel prod is allowlist-only** (owner law, 2026-12-19, after the
old team hit fair-use limits — no Pro spend): only projects listed in
`citadel/scripts/prod-allowlist.txt` may deploy to Vercel production.
Currently: `meyavatar` only. The list grows **only on the owner's
express permission**. Enforced mechanically in `scripts/deploy.sh`
and `scripts/deploy-all.mjs` (non-allowlisted deploys are refused).
Dev fleet hosting (`dev.<app>.meyempire.com`) is unaffected by this
gate — dev servers run as before for every app.

## Agent workspace — `/mey/abyss/opencode`

Working drawer, not deliverable. Ephemeral scratch → `/tmp/opencode` (session-approved); reusable artifacts → drawer, never committed. See `@mey-agent-drawer`.

## Code conventions

Strict TS, RSC default, additive themes only, `resolveMeyComponent`, sun-voiced MeyAvatar chrome. See `@mey-brand-law` + `@meykit-architecture`.
