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
for u in "meydev@" notify-ntfy@ meyfleet-lockfile meyfleet-wake meyfleet-tunnel meyfleet-activity; do
  src="$CITDEL/scripts/fleet/$u.service"
  [ -f "$src" ] && sed "s|@CITDEL@|$CITDEL|g" "$src" > "$USER_DIR/$u.service"
  [ -f "$HOME/.config/meyfleet/ntfy-topic" ] && sed -i "s|@@FLEET_TOPIC@@|$(cat "$HOME/.config/meyfleet/ntfy-topic")|g" "$USER_DIR/$u.service" || true
done

# Pinned meyavatar (largest app, permanently on vps): NO memory ceilings
# (owner directive Dec 21: "give it as much memory as possible" — it must
# not crash). MemoryMax/MemoryHigh/MemorySwapMax = infinity; JS heap cap
# raised 768M -> 3072M. The node-level nets remain: earlyoom + zram swap
# absorb/protect the vps if the whole box truly exhausts, instead of a
# per-unit cap killing the pinned app mid-compile.
mkdir -p "$USER_DIR/meydev@meyavatar.service.d"
printf '[Service]\nMemoryHigh=infinity\nMemorySwapMax=infinity\nMemoryMax=infinity\nEnvironment=NODE_OPTIONS=--max-old-space-size=3072\n' > "$USER_DIR/meydev@meyavatar.service.d/override.conf"

set -a; . "$HOME/.config/meyfleet/node.env"; set +a
export FLEET_NODE="${FLEET_NODE:?node.env missing FLEET_NODE}"
node "$CITDEL/scripts/fleet-node.mjs" write-tunnel
systemctl --user daemon-reload
# Auto-restore residency after a node reboot: enable this node's home apps
# (pool walker still decides placement live; enabled units just come back).
if [ "$FLEET_NODE" != "citadel" ]; then
  awk -F'\t' -v n="$FLEET_NODE" '$3==n {print $1}' "$CITDEL/scripts/fleet.tsv" | while read -r slug; do
    [ -n "$slug" ] && systemctl --user enable "meydev@$slug.service" 2>/dev/null || true
  done
fi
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
