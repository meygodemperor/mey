#!/usr/bin/env bash
# MeyCrucifix proto — install/enable the always-on feed user services:
# the screen feed and the laptop webcam feed (both PC -> Pi).
set -euo pipefail

PROTO_DIR="$(cd "$(dirname "$0")" && pwd)"
UNITS=(meycrucifix-screen.service meycrucifix-webcam.service)

mkdir -p ~/.config/systemd/user
for u in "${UNITS[@]}"; do
  ln -sf "$PROTO_DIR/$u" ~/.config/systemd/user/"$u"
done
loginctl enable-linger "$USER" 2>/dev/null || true
systemctl --user daemon-reload
systemctl --user enable --now "${UNITS[@]}"
systemctl --user status "${UNITS[@]}" --no-pager | head -30
