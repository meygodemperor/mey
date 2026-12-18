#!/usr/bin/env bash
# fleet-node-units — run ON a fleet node AFTER the first mutagen sync lands
# (needs scripts/fleet-node.mjs + templates in the synced tree):
#   bash ~/mey/citadel/scripts/fleet-node-units.sh
#
# Installs the systemd-user units, regenerates this node's tunnel unit from
# the synced registry, and starts the lockfile watcher (which performs the
# node's initial pnpm install in the background).
set -euo pipefail

CITDEL="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
USER_DIR="$HOME/.config/systemd/user"
mkdir -p "$USER_DIR"
for u in "meydev@" meyfleet-lockfile meyfleet-wake meyfleet-tunnel meyfleet-activity; do
  src="$CITDEL/scripts/fleet/$u.service"
  [ -f "$src" ] && sed "s|@CITDEL@|$CITDEL|g" "$src" > "$USER_DIR/$u.service"
done

set -a; . "$HOME/.config/meyfleet/node.env"; set +a
export FLEET_NODE="${FLEET_NODE:?node.env missing FLEET_NODE}"
node "$CITDEL/scripts/fleet-node.mjs" write-tunnel
systemctl --user daemon-reload
if [ "$FLEET_NODE" != "citadel" ]; then
  systemctl --user enable --now meyfleet-lockfile.service
else
  systemctl --user enable --now meyfleet-activity.service
fi
if [ "$FLEET_NODE" != "vps" ]; then
  systemctl --user enable --now meyfleet-tunnel.service
else
  systemctl --user enable --now meyfleet-wake.service
fi
echo "[fleet-units] units installed for $FLEET_NODE (lockfile watcher starting; initial pnpm install runs in background)"
