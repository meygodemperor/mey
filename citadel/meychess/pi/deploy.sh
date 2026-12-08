#!/bin/bash
# One-command MeyChess deploy: sync code to chesspi, run Pi-side setup,
# reboot into the kiosk. Usage: ./pi/deploy.sh  (MEYCHESS_HOST overrideable)
set -euo pipefail

HERE="$(dirname "$(readlink -f "$0")")"
ROOT="$(dirname "$HERE")"
HOST="${MEYCHESS_HOST:-pi@chesspi.local}"
APP_DIR=/home/pi/meychess

ssh -o ConnectTimeout=10 "$HOST" true  # fail fast if the Pi is unreachable
ssh "$HOST" "mkdir -p $APP_DIR/app $APP_DIR/assets $APP_DIR/fonts $APP_DIR/pi"

rsync -az --delete \
  --exclude "__pycache__" --exclude ".venv" \
  "$ROOT/app/" "$HOST:$APP_DIR/app/"
rsync -az "$ROOT/assets/" "$HOST:$APP_DIR/assets/"
rsync -az "$ROOT/fonts/" "$HOST:$APP_DIR/fonts/"
rsync -az "$ROOT/pi/" "$HOST:$APP_DIR/pi/"

# Sync secrets: pi/sync.env (see sync.env.example) -> ~/.config/meychess/
if [ -f "$ROOT/pi/sync.env" ]; then
  ssh "$HOST" "mkdir -p ~/.config/meychess"
  scp -q "$ROOT/pi/sync.env" "$HOST:.config/meychess/sync.env"
  ssh "$HOST" "chmod 600 ~/.config/meychess/sync.env"
else
  echo "note: pi/sync.env missing — games stay local-only (sync dot hidden)"
  echo "      copy sync.env.example to pi/sync.env and fill it in"
fi

ssh -t "$HOST" "sudo bash $APP_DIR/pi/install.sh"

echo "rebooting chesspi into the kiosk..."
ssh "$HOST" "sudo reboot" || true
echo "done — MeyChess is on the TFT in ~60s"
