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
    echo "✖ project '$KEY' has no Vercel project id yet (registry says $PROJECT_ID). Create the Vercel project, then put its id in scripts/projects.tsv." >&2
    exit 1
  fi
  PROJECT_NAME="$KEY"
else
  APP_REL="${1:?usage: deploy.sh <project-key> | <app-rel> <project-id> [name]}"
  PROJECT_ID="${2:?missing vercel project id}"
  PROJECT_NAME="${3:-$(basename "$APP_REL")}"
fi

: "${VERCEL_TOKEN:?VERCEL_TOKEN must be set (see ~/.zshrc)}"
ORG_ID="${VERCEL_ORG_ID:-team_Clvo6a3wRORIuas3doFpfvTy}"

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
