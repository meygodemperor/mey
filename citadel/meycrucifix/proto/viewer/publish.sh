#!/usr/bin/env bash
# MeyCrucifix Pi deploy — the Pi does cam transcode + mic only (no page).
# Deploys push-cam + push-mic; retires the MJPEG remux (its RTP framing did
# not survive the Pi→VPS hop — transcode to H264 first instead).
# Usage: ./publish.sh
set -euo pipefail

PROTO_DIR="$(cd "$(dirname "$0")" && pwd)"
PI="${PI:-will@192.168.2.114}"
DEST="${DEST:-meycrucifix-viewer}"

scp "$PROTO_DIR/push-cam.sh" "$PROTO_DIR/push-mic.sh" "$PI:$DEST/"
ssh "$PI" "mkdir -p ~/$DEST ~/.config/systemd/user ~/.config/meycrucifix \
  && chmod +x ~/$DEST/push-cam.sh ~/$DEST/push-mic.sh \
  && rm -f ~/$DEST/remux-cam.sh \
  && systemctl --user disable --now meycrucifix-remux-cam.service 2>/dev/null || true \
  && rm -f ~/.config/systemd/user/meycrucifix-remux-cam.service"
scp "$PROTO_DIR/systemd/meycrucifix-push-cam.service" "$PROTO_DIR/systemd/meycrucifix-push-mic.service" "$PI:.config/systemd/user/"
ssh "$PI" "sudo loginctl enable-linger will 2>/dev/null || true; \
  systemctl --user daemon-reload; \
  systemctl --user enable --now meycrucifix-push-cam.service meycrucifix-push-mic.service; \
  systemctl --user status meycrucifix-push-cam.service meycrucifix-push-mic.service --no-pager | head -22"
