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

# Pinned meyavatar (largest app, permanently on vps) outgrows the template
# MemoryHigh=700M in normal serving — 2026-12-21: MemoryPeak 701MiB since
# the 11:40 start alone, ~375MiB resident swap at snapshot. Throttling at
# the high watermark contributes to multi-minute unresponsiveness during
# compile melt (the 07:26/11:40 wake-poll misses). Per-instance ceiling
# only: High 1100M / Max 1400M — above observed footprint incl. swap spill
# (~972MiB) plus compile-surge headroom; JS heap stays capped at 768M by
# NODE_OPTIONS and these are ceilings, not reservations, so no other app
# loses headroom unless meyavatar actually grows into it.
mkdir -p "$USER_DIR/meydev@meyavatar.service.d"
printf '[Service]\nMemoryHigh=1100M\nMemoryMax=1400M\n' > "$USER_DIR/meydev@meyavatar.service.d/override.conf"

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
