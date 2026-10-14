#!/usr/bin/env bash
# MeyCrucifix — ad-hoc Pi display + stream launcher. Starts the frame grabber,
# the mic capture and (if a Twitch key is present) the stream pusher, then runs
# the display supervisor in the foreground. No systemd, no boot changes.
#
# Run on the Pi (X session on :0):  ./run-display.sh
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
export DISPLAY="${DISPLAY:-:0}"
CACHE="$HOME/.cache/meycrucifix"
ENVF="$HOME/.config/meycrucifix/twitch.env"
mkdir -p "$CACHE"

# placeholders so drawtext has files to read before the readers catch up
printf 'twitch chat\n(quiet)' > "$CACHE/chat.txt"
printf '(offline)' > "$CACHE/stats.txt"

# close the leftover openbox kiosk so our renderer owns the screen
pkill -f "chromium" 2>/dev/null || true

# load the Twitch key (0600) if present
if [ -f "$ENVF" ]; then
  set -a
  # shellcheck disable=SC1090
  . "$ENVF"
  set +a
fi

"$DIR/frame-grabber.sh" &
GRAB=$!

# Twitch chat reader (anonymous IRC), supervised
( while true; do python3 "$DIR/twitch_chat.py"; sleep 5; done ) &
CHAT=$!

# TV-only offline border (decoupled from the encoder), supervised + logged
( while true; do python3 "$DIR/tv_border.py" >> "$CACHE/tv-border.log" 2>&1; sleep 5; done ) &
BORDER=$!

PUSH=""
if [ -n "${TWITCH_KEY:-}" ]; then
  # supervise: restart the pusher if it ever exits
  ( while true; do python3 "$DIR/stream_pusher.py"; sleep 5; done ) &
  PUSH=$!
fi

cleanup() {
  pkill -f "meycrucifix-display/frame-grabber.sh" 2>/dev/null || true
  pkill -f "meycrucifix-display/stream_pusher.py" 2>/dev/null || true
  pkill -f "meycrucifix-display/twitch_chat.py" 2>/dev/null || true
  pkill -f "meycrucifix-display/tv_border.py" 2>/dev/null || true
  pkill -f "border-red.png" 2>/dev/null || true
  kill "$GRAB" "$CHAT" "$BORDER" ${PUSH:+"$PUSH"} 2>/dev/null || true
}
trap cleanup EXIT INT TERM

exec python3 "$DIR/display.py" >> "$CACHE/display.log" 2>&1
