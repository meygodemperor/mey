#!/usr/bin/env bash
# MeyCrucifix host — install/refresh the always-on feed services.
#
# The screen and webcam publishers were previously run from `proto/`, which no
# longer exists on disk. The units are kept here, next to the scripts they run,
# and linked into the user manager. `Restart=always` means either feed heals
# itself; the tray only starts/stops the webcam around the shutter.
#
# Idempotent: re-running it does not bounce a live feed unless the unit link
# actually changed.
set -euo pipefail

HOST_DIR="$(cd "$(dirname "$0")" && pwd)"
UNITS=(meycrucifix-screen.service meycrucifix-webcam.service)
CHANGED=0

mkdir -p "$HOME/.config/systemd/user"
for u in "${UNITS[@]}"; do
  link="$HOME/.config/systemd/user/$u"
  if [ ! -L "$link" ] || [ "$(readlink -f "$link")" != "$HOST_DIR/$u" ]; then
    ln -sf "$HOST_DIR/$u" "$link"
    CHANGED=1
  fi
done

systemctl --user daemon-reload
systemctl --user enable "${UNITS[@]}" >/dev/null
if [ "$CHANGED" = "1" ]; then
  # The unit now points at a different script; bounce it once.
  systemctl --user restart "${UNITS[@]}"
else
  systemctl --user start "${UNITS[@]}"
fi
echo "host feeds:"
systemctl --user is-active "${UNITS[@]}" | paste -sd' ' -
