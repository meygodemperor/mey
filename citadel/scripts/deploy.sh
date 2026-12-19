#!/usr/bin/env bash
# Deploy a single Mey project to Vercel — never the whole citadel.
#
#   scripts/deploy.sh <project-key>                       # e.g. meyvanguard
#   scripts/deploy.sh <app-rel-path> <project-id> [name]  # explicit
#
# It bundles ONLY the app plus the workspace packages it actually depends on
# (resolved from `workspace:*` in each package.json, transitively) into an
# ignored .deploy/ directory, then deploys that bundle.
# Project keys live in scripts/projects.tsv.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REGISTRY="$ROOT/scripts/projects.tsv"

if [[ $# -eq 1 ]]; then
  KEY="$1"
  ROW="$(grep -P "^${KEY}\t" "$REGISTRY" || true)"
  if [[ -z "$ROW" ]]; then
    echo "✖ unknown project '$KEY'. Known:" >&2
    grep -v '^#' "$REGISTRY" | cut -f1 | sed 's/^/  - /' >&2
    exit 1
  fi
  APP_REL="$(printf '%s' "$ROW" | cut -f2)"
  PROJECT_ID="$(printf '%s' "$ROW" | cut -f3)"
  if [[ "$PROJECT_ID" == TODO_* ]]; then
    echo "▸ project '$KEY' has no Vercel id yet — bootstrapping (round 12 lesson: was 3 hand-rolled python scripts)"
  fi
  PROJECT_NAME="$KEY"
  # Domain/DNS derive from the registry domain-sub column (4th col, default
  # = KEY: foundry → foundry.meyempire.com), never basename(APP_REL):
  # nested layouts (meyfoundry/web, meychess/app) would attach
  # web.meyempire.com / app.meyempire.com and collide.
  DOMAIN_SUB="$(printf '%s' "$ROW" | cut -f4)"
  [[ -n "$DOMAIN_SUB" ]] || DOMAIN_SUB="$KEY"
  IS_EXPLICIT=0
else
  APP_REL="${1:?usage: deploy.sh <project-key> | <app-rel> <project-id> [name]}"
  PROJECT_ID="${2:?missing vercel project id}"
  IS_EXPLICIT=1
  # Canonical short name for this exact app-rel path, from the registry
  # when a row exists (foundry for meyfoundry/web, meychess for meychess/app).
  REG_KEY="$(awk -F'\t' -v p="$APP_REL" '$2 == p { print $1; exit }' "$REGISTRY")"
  if [[ -n "${3:-}" ]]; then
    PROJECT_NAME="$3"
  elif [[ -n "$REG_KEY" ]]; then
    PROJECT_NAME="$REG_KEY"
  else
    # Unregistered nested layout: never name the project after the basename
    # ("web"/"app" collide across nested apps) — derive from the parent.
    _base="$(basename "$APP_REL")"
    if [[ "$_base" == "web" || "$_base" == "app" ]]; then
      PROJECT_NAME="$(basename "$(dirname "$APP_REL")")"
    else
      PROJECT_NAME="$_base"
    fi
  fi
  KEY="$PROJECT_NAME"
  # Domain-sub from the registry row for this app-rel path (4th col) when
  # one exists; otherwise the resolved project name (never basename).
  DOMAIN_SUB="$(awk -F'\t' -v p="$APP_REL" '$2 == p { print $4; exit }' "$REGISTRY")"
  [[ -n "$DOMAIN_SUB" ]] || DOMAIN_SUB="$PROJECT_NAME"
fi

# --- Prod allowlist gate (owner law 2026-12-19) ------------------------------
# Only allowlisted projects may deploy to production (Vercel). The list in
# scripts/prod-allowlist.txt grows ONLY on the owner's express permission.
# Dev fleet hosting is unaffected — this gate is prod/Vercel only.
ALLOWLIST_FILE="$ROOT/scripts/prod-allowlist.txt"
if [[ -f "$ALLOWLIST_FILE" ]] && ! grep -qx "$PROJECT_NAME" "$ALLOWLIST_FILE"; then
  echo "✖ prod deploy blocked: '$PROJECT_NAME' is not on scripts/prod-allowlist.txt (Vercel prod is allowlist-only)." >&2
  echo "  The list grows only on the owner's express permission. Dev fleet is unaffected." >&2
  exit 1
fi

# --- SW-bump preflight (report mode first) ----------------------------------
# Installed PWAs keep serving cached paint until public/sw.js VERSION bumps
# past the latest CSS/theme commit (scripts/check-sw-bump.mjs). The gate
# always runs when the app has a worker and warns loudly; it FAILS the
# deploy only under strict conditions: the app has a sw.js whose VERSION
# is older than its latest CSS/theme commit AND the app was already
# deployed once (a real Vercel project id — a TODO_* bootstrap/first
# deploy has no installed clients to strand). Strictness is opt-out via
# SW_BUMP_STRICT=0 (e.g. a docs-only CSS touch). Apps with no sw.js skip
# the gate entirely (check-sw-bump exits 2 on those by design).
if [[ -f "$ROOT/$APP_REL/public/sw.js" ]]; then
  SW_BUMP_ARGS=("$APP_REL")
  if [[ "$PROJECT_ID" != TODO_* && "${SW_BUMP_STRICT:-1}" != "0" ]]; then
    SW_BUMP_ARGS+=(--strict)
  fi
  if ! node "$ROOT/scripts/check-sw-bump.mjs" "${SW_BUMP_ARGS[@]}"; then
    echo "✖ sw-bump gate: $APP_REL/public/sw.js VERSION is older than its latest CSS/theme commit and the app is already deployed — installed PWAs would keep serving the cached paint. Bump VERSION in $APP_REL/public/sw.js (with the visual commit), or override with SW_BUMP_STRICT=0." >&2
    exit 1
  fi
fi

: "${VERCEL_TOKEN:?VERCEL_TOKEN must be set (see ~/.zshrc)}"
ORG_ID="${VERCEL_ORG_ID:-team_cKk50F9qmcZIoZfss8mI7dgB}"

# ensure_prod_env <project-id> <env-file> — push the app's .env.local keys
# to the project's PRODUCTION env, idempotently: keys already present for
# production are PATCHed, missing keys POSTed (small denylist — VERCEL_TOKEN
# / VERCEL_ORG_ID stay local). One shared definition for both the TODO
# bootstrap and explicit-form deploys; a failure aborts (non-zero) — a bare
# project without its env deploys broken, so never print-and-continue.
ensure_prod_env() {
  local pid="$1" env_file="$2"
  if [[ ! -f "$env_file" ]]; then
    echo "  ! no env file at $env_file — skipping prod env ensure (keeps the project's existing prod env)" >&2
    return 0
  fi
  python3 - "$pid" "$ORG_ID" "$env_file" <<'ENVPUSHEOF'
import json, os, pathlib, sys, urllib.error, urllib.request
pid, team, env_path = sys.argv[1:4]
token = os.environ["VERCEL_TOKEN"]
def call(method, path, body=None):
    req = urllib.request.Request(f"https://api.vercel.com{path}", method=method,
        data=json.dumps(body).encode() if body else None,
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode() or "{}")
DENYLIST = {"VERCEL_TOKEN", "VERCEL_ORG_ID"}
existing = {}
try:
    listed = call("GET", f"/v9/projects/{pid}/env?teamId={team}&limit=100")
    for e in listed.get("envs", []):
        if "production" in (e.get("target") or []) and e.get("key") and e.get("id"):
            existing[e["key"]] = e["id"]
except Exception as ex:
    print(f"  ! could not list existing prod env ({ex}) — creating keys (an existing key may 409)", file=sys.stderr)
try:
    for line in pathlib.Path(env_path).read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k = k.strip().removeprefix("export ").strip()
        if not k or k in DENYLIST:
            continue
        body = {"key": k, "value": v.strip().strip('"'), "type": "encrypted", "target": ["production"]}
        if k in existing:
            call("PATCH", f"/v9/projects/{pid}/env/{existing[k]}?teamId={team}", body)
            print(f"  env updated: {k}")
        else:
            call("POST", f"/v9/projects/{pid}/env?teamId={team}", body)
            print(f"  env pushed: {k}")
except Exception as e:
    print(f"✖ env push failed — aborting deploy: {e}", file=sys.stderr)
    sys.exit(1)
ENVPUSHEOF
}

# Bootstrap a TODO_vercel_project_id registry row: create the project
# (framework + rootDirectory set at birth), push ALL env keys from the
# app's .env.local to production via the shared ensure_prod_env above,
# attach <DOMAIN_SUB>.meyempire.com (registry KEY — foundry →
# foundry.meyempire.com, never basename(APP_REL) = web/app for nested
# layouts), create the CNAME via scripts/dns.sh in the same run, and
# write the real id back into projects.tsv (only after the env push
# succeeded). A 409 on create (project already exists by name —
# half-finished earlier bootstrap) reuses that project: GET by name,
# verify rootDirectory/framework, PATCH if mismatched. Creation/reuse
# and the env push MUST succeed — an env-push failure aborts the deploy
# (non-zero exit), never print-and-continue onto a bare project. Real
# project ids are untouched by this block (TODO rows only); explicit-form
# deploys run the same ensure_prod_env in the elif below.
if [[ "$PROJECT_ID" == TODO_* ]]; then
  BOOT_OUT="$(python3 - "$PROJECT_NAME" "$ORG_ID" "$APP_REL" <<'BOOTPYEOF'
import json, os, sys, urllib.error, urllib.parse, urllib.request
name, team, root_dir = sys.argv[1:4]
token = os.environ["VERCEL_TOKEN"]
def call(method, path, body=None):
    req = urllib.request.Request(f"https://api.vercel.com{path}", method=method,
        data=json.dumps(body).encode() if body else None,
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode() or "{}")
def get_project_by_name():
    # GET /v9/projects/:nameOrId, falling back to a name search of the list.
    try:
        proj = call("GET", f"/v9/projects/{urllib.parse.quote(name)}?teamId={team}")
        return proj.get("project", proj) if isinstance(proj, dict) else proj
    except urllib.error.HTTPError as e:
        if e.code != 404:
            raise
    listed = call("GET", f"/v9/projects?teamId={team}&limit=100")
    for p in listed.get("projects", []):
        if p.get("name") == name:
            return p
    raise RuntimeError(f"Vercel project {name!r} not found by name after create 409")
try:
    proj = call("POST", f"/v9/projects?teamId={team}", {"name": name, "framework": "nextjs", "rootDirectory": root_dir})
    pid = proj["id"]
    print(f"  created Vercel project {name} ({pid})")
except urllib.error.HTTPError as e:
    if e.code != 409:
        raise
    # A project with this name already exists (half-finished bootstrap):
    # reuse it, verifying rootDirectory + framework, PATCH if mismatched.
    proj = get_project_by_name()
    pid = proj["id"]
    patch = {}
    if proj.get("rootDirectory") != root_dir:
        patch["rootDirectory"] = root_dir
    if proj.get("framework") != "nextjs":
        patch["framework"] = "nextjs"
    if patch:
        call("PATCH", f"/v9/projects/{pid}?teamId={team}", patch)
        print(f"  reused existing Vercel project {name} ({pid}); patched {', '.join(patch)}")
    else:
        print(f"  reused existing Vercel project {name} ({pid}); rootDirectory/framework already correct")
print(f"PROJECT_ID={pid}")
BOOTPYEOF
)"
  BOOT_ID="$(printf '%s\n' "$BOOT_OUT" | sed -n 's/^PROJECT_ID=//p' | tail -1)"
  printf '%s\n' "$BOOT_OUT" | grep -v '^PROJECT_ID=' || true
  [[ -n "$BOOT_ID" ]] || { echo "✖ bootstrap failed — see above" >&2; exit 1; }
  PROJECT_ID="$BOOT_ID"
  # Shared idempotent prod-env push (same function explicit deploys use).
  # MUST succeed before recording the id: a failed run leaves the TODO row
  # in place, so the next deploy re-enters bootstrap, hits the create 409,
  # and reuses + re-pushes instead of stranding a bare project behind a
  # real id.
  ensure_prod_env "$PROJECT_ID" "$ROOT/$APP_REL/.env.local"
  # Record the real id + attach <DOMAIN_SUB>.meyempire.com (registry
  # domain-sub column, default KEY — never basename(APP_REL)).
  python3 - "$PROJECT_ID" "$ORG_ID" "$ROOT" "$KEY" "$DOMAIN_SUB" <<'BOOTPYEOF2'
import json, os, pathlib, sys, urllib.request
pid, team, root, key, domain_sub = sys.argv[1:6]
token = os.environ["VERCEL_TOKEN"]
def call(method, path, body=None):
    req = urllib.request.Request(f"https://api.vercel.com{path}", method=method,
        data=json.dumps(body).encode() if body else None,
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode() or "{}")
reg = pathlib.Path(root) / "scripts/projects.tsv"
lines = reg.read_text().splitlines()
for i, line in enumerate(lines):
    f = line.split("\t")
    if len(f) >= 3 and f[0] == key and f[2].startswith("TODO_"):
        f[2] = pid; lines[i] = "\t".join(f)
reg.write_text("\n".join(lines) + "\n")
print("  projects.tsv updated")
try:
    domain = f"{domain_sub}.meyempire.com"
    call("POST", f"/v9/projects/{pid}/domains?teamId={team}", {"name": domain})
    print(f"  domain attached: {domain} (CNAME via scripts/dns.sh next)")
except Exception as e:
    print(f"  ! domain attach skipped ({e})", file=sys.stderr)
BOOTPYEOF2
  # Same-run CNAME for the just-attached domain (best-effort).
  DNS_SUB="$DOMAIN_SUB"
  "$ROOT/scripts/dns.sh" "$DNS_SUB" || echo "  ! dns.sh skipped/failed for $DNS_SUB — run scripts/dns.sh $DNS_SUB by hand" >&2
elif [[ "$IS_EXPLICIT" == "1" ]]; then
  # Explicit-form deploys ensure prod env too, via the same shared
  # idempotent push — previously only the TODO bootstrap pushed env, so
  # an explicit deploy of a bare project shipped without its variables.
  ensure_prod_env "$PROJECT_ID" "$ROOT/$APP_REL/.env.local"
fi

BUNDLE="$ROOT/.deploy/$PROJECT_NAME"
APP_ABS="$ROOT/$APP_REL"

echo "▸ $PROJECT_NAME  ←  $APP_REL"
rm -rf "$BUNDLE"
mkdir -p "$BUNDLE/.vercel"

# --- Resolve the workspace closure -----------------------------------------
# Walk `workspace:*` deps from the app package, transitively, and collect the
# package directories. Only the needed packages are bundled and globbed.
node "$ROOT/scripts/closure.mjs" "$APP_REL" > "$BUNDLE/.closure.txt"

GLOBS_FILE="$BUNDLE/.globs.txt"
: > "$GLOBS_FILE"

echo "packages:" > "$BUNDLE/pnpm-workspace.yaml"

while IFS= read -r pkgdir; do
  [[ -z "$pkgdir" ]] && continue
  # A workspace glob is "top-level dir + /*" for nested packages; a
  # top-level app (e.g. `klipperkiller`) is its own exact glob.
  if [[ "$pkgdir" == */* ]]; then
    key="${pkgdir%%/*}"
    glob="${key}/*"
  else
    key="$pkgdir"
    glob="$pkgdir"
  fi
  if ! grep -qx "$key" "$GLOBS_FILE"; then
    echo "$key" >> "$GLOBS_FILE"
    echo "  - \"$glob\"" >> "$BUNDLE/pnpm-workspace.yaml"
  fi
done < "$BUNDLE/.closure.txt"

echo "▸ bundling closure: $(sort -u "$GLOBS_FILE" | tr '\n' ' ')"

cat > "$BUNDLE/package.json" <<'JSON'
{
  "name": "mey-deploy",
  "version": "0.0.0",
  "private": true,
  "packageManager": "pnpm@8.15.9",
  "engines": { "node": ">=20" }
}
JSON

printf '{"projectId":"%s","orgId":"%s"}\n' "$PROJECT_ID" "$ORG_ID" > "$BUNDLE/.vercel/project.json"

cp "$ROOT/.npmrc" "$BUNDLE/.npmrc"
cp "$ROOT/tsconfig.base.json" "$BUNDLE/tsconfig.base.json"
cp "$ROOT/pnpm-lock.yaml" "$BUNDLE/pnpm-lock.yaml"

copy_pkg() { # <src> <dst>
  mkdir -p "$2"
  rsync -a --delete \
    --exclude node_modules --exclude .next --exclude .turbo --exclude .vercel \
    --exclude '*.tsbuildinfo' --exclude next-env.d.ts --exclude '.env.local' --exclude '.env*.local' \
    "$1/" "$2/"
}

# Copy every package in the closure (its real relative path is preserved).
while IFS= read -r pkgdir; do
  [[ -z "$pkgdir" ]] && continue
  copy_pkg "$ROOT/$pkgdir" "$BUNDLE/$pkgdir"
done < "$BUNDLE/.closure.txt"

# Self-bootstrap (rounds 9+11 lesson): a bare API-created project has
# framework/rootDirectory null and deploys an EMPTY static shell
# ("No Next.js version detected"). Ensure both before deploying.
python3 - "$PROJECT_ID" "$ORG_ID" "$APP_REL" <<'DEPLOYPYEOF'
import json, os, sys, urllib.request
pid, team, root_dir = sys.argv[1], sys.argv[2], sys.argv[3]
token = os.environ.get("VERCEL_TOKEN", "")
if not token:
    print("  ! VERCEL_TOKEN unset - cannot verify project settings"); sys.exit(0)
def call(method, path, body=None):
    req = urllib.request.Request(f"https://api.vercel.com{path}", method=method,
        data=json.dumps(body).encode() if body else None,
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode() or "{}")
try:
    proj = call("GET", f"/v9/projects/{pid}?teamId={team}")
    if proj.get("framework") != "nextjs" or proj.get("rootDirectory") != root_dir:
        call("PATCH", f"/v9/projects/{pid}?teamId={team}", {"framework": "nextjs", "rootDirectory": root_dir})
        print(f"  bootstrapped project settings: framework=nextjs rootDirectory={root_dir}")
    else:
        print(f"  project settings ok (nextjs, rootDirectory={root_dir})")
except Exception as e:
    print(f"  ! project-settings check failed ({e}) - continuing", file=sys.stderr)
DEPLOYPYEOF

echo "▸ deploying to Vercel (production)"
cd "$BUNDLE"
npx --yes vercel@latest deploy --prod --yes --token "$VERCEL_TOKEN"
