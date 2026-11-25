#!/usr/bin/env bash
# MeyCrucifix stage — build and ship to the Pi.
#
#   ./deploy.sh              build the stage, rsync dist + runtime, done
#   SKIP_BUILD=1 ./deploy.sh reuse the existing dist/
#
# The Pi keeps the runtime in ~/meycrucifix-stage (dist/, server.py, scripts).
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
STAGE="$HERE/../stage"
HOST="${PI_HOST:-will@192.168.2.114}"
DEST="${PI_DEST:-/home/will/meycrucifix-stage}"

if [ "${SKIP_BUILD:-0}" != "1" ]; then
  ( cd "$STAGE" && pnpm build )
fi

ssh "$HOST" "mkdir -p '$DEST/dist'"
rsync -az --delete "$STAGE/dist/" "$HOST:$DEST/dist/"
rsync -az --exclude 'dist' "$HERE/" "$HOST:$DEST/"
ssh "$HOST" "chmod +x '$DEST'/*.sh"

echo "deployed -> $HOST:$DEST"
