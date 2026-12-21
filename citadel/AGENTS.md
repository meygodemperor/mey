# AGENTS.md — citadel

Open sessions in `/mey/citadel` (not `/mey`) so `.opencode/` config, the
`meymatrix` MCP server, and the citadel skills are discovered. The MCP
server is also registered in root `/mey/opencode.json` with absolute paths.

## Taxonomy (what lives here)

| Kind | Members | Notes |
|---|---|---|
| Workspace apps | `meyavatar` (1111), `meygateway` (3107), `meychess/app` (3111) | Next.js on `@meymatrix/*` |
| Kit packages | `meymatrix/{ui,supabase,auth,pwa,font,editor}` | Source-only, `workspace:*` |
| Showcase app | `meymatrix/dev` (3105) | App in kit namespace; nothing depends on it |
| Template | `templates/app` | Starter, deliberately NOT a workspace member |
| Appliances (excluded) | `meycrucifix/*`, `meychess/pi` | Python/Bash; stage builds `--ignore-workspace` |
| Game (excluded) | `meyagency` (Godot) | No JS |
| Tooling | `scripts/*` | deploy registry = `scripts/projects.tsv` |

## Agent tooling

- MCP: `meymatrix` (local stdio, `meymatrix/ui/scripts/mcp-server.mjs`) —
  `tools.meymatrix.*`: components/themes/tokens/usage/validate/draft +
  approval-gated generators. Config: `.opencode/opencode.json` (also
  mirrored in `/mey/opencode.json`).
- Skills (`.opencode/skills/`): `meymatrix-ui` (advertised),
  `mey-new-app`, `mey-new-component`, `mey-theme-design` (explicit-only).
- Commands: `/mey-component`, `/mey-theme`, `/mey-app`, `/mey-audit`,
  `/mey-usage`.
- Root law lives in `/mey/AGENTS.md` + `/mey/.opencode/skills/`.

## Dev servers

`node scripts/dev.mjs start <slug> [<slug>…]` tracks multiple
concurrent servers (refuses only a slug already listening; starts
require Node ≥24 — nvm 24.18.0). `status` lists every listening
app port; `stop <slug>` / `stop-all` kill only tool-tracked pids
(`.dev-servers/`). Servers started elsewhere are reported, never
killed by the tool. Root law: `/mey/AGENTS.md` § Dev servers.

## Dev fleet (`dev.` tier — the standard way dev services run)

Always-on dev servers live on the fleet, not this PC: `node scripts/fleet.mjs
status|start|stop|move|doctor|sync|bootstrap|render|dns`. Public names are
`dev.<app>.meyempire.com` (A → VPS nginx → per-(app,node) SSH tunnel slots →
node `next dev`; cert `meyempire-dev`). Code edited here mirrors to every node
via mutagen in ~10s (worst case) — nodes hot-reload from their local disk; never hand-copy
code to nodes. Cold apps wake on demand (fleet-wake on the vps, nginx
auth_request) behind a self-refreshing "waking up" placeholder, and overflow
in priority order naspi > chesspi > vps > citadel (this PC **last** — agent +
browser tabs live here). `scripts/fleet.tsv` is the registry; `fleet-dns.sh`,
`fleet-cert.sh`, and `fleet.mjs render` maintain DNS/cert/nginx from it.
Local `dev.mjs` stays for quick foreground work on this PC. Wake/placeholder +
fleet management are slated to fold into MeyParadise (correlation sent to the
"Build MeyParadise CitadelOS" session); until then this section + `fleet.mjs`
header are the contract.

## Prod deploys — allowlist only

Vercel production deploys are restricted to `scripts/prod-allowlist.txt`
(owner law 2026-12-19; currently `meyavatar` only — grows only on the
owner's express permission). `deploy.sh`/`deploy-all.mjs` refuse
non-allowlisted projects. Dev fleet hosting is unaffected.

## Verify

Scoped only: `pnpm --filter <pkg> typecheck`, `pnpm --filter @meymatrix/ui test`,
`node scripts/check-routes.mjs`, `pnpm --filter @meymatrix/ui gen:check`.
Never bare `pnpm -r`.
