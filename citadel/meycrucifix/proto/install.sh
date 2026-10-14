#!/usr/bin/env bash
# MeyCrucifix proto — install/enable the always-on screen-feed user service.
# (Webcam stays external: encoded on the Pi, never on this laptop.)
set -euo pipefail

PROTO_DIR="$(cd "$(dirname "$0")" && pwd)"
UNIT="meycrucifix-screen.service"

mkdir -p ~/.config/systemd/user
ln -sf "$PROTO_DIR/$UNIT" ~/.config/systemd/user/"$UNIT"
loginctl enable-linger "$USER" 2>/dev/null || true
systemctl --user daemon-reload
systemctl --user enable --now "$UNIT"
systemctl --user status "$UNIT" --no-pager | head -15
