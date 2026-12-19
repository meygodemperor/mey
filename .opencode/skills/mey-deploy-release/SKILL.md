---
name: mey-deploy-release
description: Use when deploying any Mey project to Vercel or changing deploy config, domains, or projects registry. Encodes one-project-at-a-time Mey deploys.
---

# Mey Deploy Release

Each Mey project deploys individually, never whole citadel.

- Script: `citadel/scripts/deploy.sh` — bundles only app + kit into `.deploy/<name>/`
- Registry: `citadel/scripts/projects.tsv` — key, app-path, vercel-project-id
- Run via pnpm from `citadel/`: `pnpm deploy:mey <key>` (keys are whatever `projects.tsv` lists; a `TODO_vercel_project_id` row bootstraps same-run — create/env/domain/DNS — see First-deploy bootstrap)

## Rules

- Tree must be clean before deploy: commit scoped work, push via sanctioned flow, then deploy. Deploy means finished and leaving machine.
- The deploy bundle is the Vercel root: deploy.sh copies the app + its `workspace:*` closure into `.deploy/<key>/` with a synthetic `pnpm-workspace.yaml`/`package.json`, then runs Vercel from the bundle. There is no Root Directory setting — the bundle IS the project root
- Install pins `pnpm@8.15.9` (root `packageManager` + bundle pin) matching the v6 lockfile. Do not bump one without the other — and a lockfile migration is its own reviewed change
- Custom domains on Cloudflare under `meyempire.com` as `CNAME <sub>` to `575df72efc9acc.vercel-dns-017.com`, `proxied: false` (verified live: `meyavatar.meyempire.com`, `meychess.meyempire.com`; `meygod.com` is stale lore). `cname.vercel-dns.com` is legacy fallback.
- DNS adds/changes go ONLY through `citadel/scripts/dns.sh <subdomain>` — the mechanical Mey gate: a subdomain not starting with `mey` is refused before the API is touched, with the corrected name suggested (verified: `mychase` → refused). Idempotent, repairs wrong targets, dig-verifies.
- `CLOUDFLARE_API_TOKEN` is an account-scoped `cfat_` token, saved in TWO homes: exported in `~/.zshrc` (every shell/session) and in `citadel/.env.local` with `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_ZONE_MEYEMPIRE` (the `meyempire.com` zone id). **Read env first — NEVER ask the user for it; they must never have to paste it again.** Verify: `GET /client/v4/accounts/<account_id>/tokens/verify`. DNS add: `POST /client/v4/zones/<zone_id>/dns_records` with `{"type":"CNAME","name":"<sub>","content":"575df72efc9acc.vercel-dns-017.com","proxied":false}`. If the token ever fails, tell the user it needs rotating — do not request a new one in chat by default.
- The closure bundling is generic (`citadel/scripts/closure.mjs` follows `workspace:*` deps): any workspace app deploys the same way. A new app needs only its projects.tsv row (the id may be the `TODO_vercel_project_id` placeholder — deploy bootstraps it same-run, see below).
- Deploy only when user says so, never on agent decision. After deploy, report build clean as receipt.
- **Fleet-wide prod deploys are MeyGateway-primary only** (owner law 2026-12-19). Sanctioned tool: `citadel/scripts/deploy-all.mjs` — parallel bounded jobs, clean-closure preflight, per-app logs at `/tmp/opencode/deploy-all/<key>.log`; mechanically refuses any session that is not the MeyGateway primary. App sessions deploy only their own app on explicit owner say-so and never mass-deploy.
- **Vercel prod is allowlist-only** (owner law 2026-12-19): only projects in `citadel/scripts/prod-allowlist.txt` may deploy to production (currently `meyavatar` only — old team exhausted fair-use; no Pro spend). The list grows only on the owner's express permission. Enforced in `deploy.sh` + `deploy-all.mjs`. Dev fleet unaffected.

## First-deploy bootstrap (Round 9 lesson)

A Vercel project created bare via API/CLI deploys an EMPTY static shell:
framework and rootDirectory default to null. Before first deploy:

1. Add the `projects.tsv` row — the id may be the
   `TODO_vercel_project_id` placeholder (new-app scaffolds it that way).
2. Deploy via `scripts/deploy.sh <key>`: for TODO rows ONLY, the same
   run bootstraps everything — creates the Vercel project
   (framework = nextjs, rootDirectory = <app dir>) at birth, pushes
   the app's `.env.local` keys to production (small denylist keeps
   VERCEL_TOKEN/Vercel org local), attaches `<name>.meyempire.com`,
   runs `scripts/dns.sh` for the CNAME in the same run, and writes
   the real id back into projects.tsv. Best-effort per step except
   project creation. Existing projects (real id in the row) skip the
   bootstrap block entirely — untouched.
3. Domains are handled by that bootstrap (`scripts/dns.sh
   <subdomain>` creates/repairs the Cloudflare CNAME to Vercel, zone
   meyempire.com; subdomain must start with "mey" — the gate enforces
   the spelling). Wait for HTTPS provisioning before declaring done.

Teardown of a loop app: delete tables (mey-supabase skill), remove
the DNS record (Cloudflare API DELETE on the zone record — dns.sh is
create/repair only), then `vercel project remove <name>` (pipe a
single `printf 'y\n'` — a `yes` loop spins the prompt renderer).

## Verify after deploy (round 11)

- Judge a fresh deploy only after clearing the service worker
  (unregister + caches.delete, then reload) — a stale SW can serve
  the previous bundle and frame the "new" deploy as broken.
- Screenshot the production URL (browse tool) desktop + 390px
  before declaring done; note the deployment URL from deploy.sh.

## Credential provisioning for agent-server apps (round 11)

Apps that talk to a credentialed OpenCode server (e.g. MeyAI on the
VPS) hold credentials server-side only:

- Read the password by script, never by eye: pipe the server
  process env (or its service.json) through stdin into a small
  python script that writes `.env.local` (gitignored) and sets
  Vercel env via REST — values are never printed or pasted in chat.
- Env naming: `OPENCODE_PASSWORD`, `OPENCODE_USERNAME` (default
  `opencode`), `OPENCODE_UPSTREAM` (base URL).
- The app proxies via `/api/oc/[...path]` (see meyprompt) so the
  browser never sees the password; direct-endpoint override stays
  available in app settings for local/tunnel servers.
- Auth modes cheat sheet: same-origin cached Basic works only for
  same-origin fetches; cross-origin needs the Authorization header
  (preflight is fine, but `credentials:'include'` additionally
  requires Access-Control-Allow-Credentials, which OpenCode does
  not send — expect TypeError, not 401, when it is missing).
