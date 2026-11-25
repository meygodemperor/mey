#!/usr/bin/env bash
# MeyCrucifix — keeps the newest screen frame on disk. When the screen feed
# is down this fails quietly and the previous file remains, giving the
# display supervisor its "last frame" to freeze on.
set -euo pipefail

SCREEN="${SCREEN_URL:-rtsp://127.0.0.1:8556/screen}"
FRAME="${FRAME_FILE:-$HOME/.cache/meycrucifix/last-frame.png}"
mkdir -p "$(dirname "$FRAME")"

TMP="${FRAME%.png}.tmp.png"
while true; do
  if ffmpeg -hide_banner -loglevel error -nostdin -rtsp_transport tcp \
      -i "$SCREEN" -frames:v 1 -update 1 -q:v 3 -vf "scale=1280:720" -y "$TMP" 2>/dev/null; then
    mv -f "$TMP" "$FRAME"
  fi
  sleep 15
done
