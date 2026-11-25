#!/usr/bin/env bash
# MeyCrucifix stage — the boot launcher.
#
# Order matters: pin the screen mode, start the stage server, wait for health,
# then the kiosk (which becomes the program), then the capture that records
# it, then the Twitch pusher. Everything is supervised in-process; the old
# countdown kiosk is replaced, not deleted (see install.sh / autostart).
set -uo pipefail

export DISPLAY="${DISPLAY:-:0}"
DIR="$(cd "$(dirname "$0")" && pwd)"
CACHE="$HOME/.cache/meycrucifix"
LOG="$CACHE/stage.log"
mkdir -p "$CACHE"
exec >>"$LOG" 2>&1

echo "--- $(date -Is) stage starting"

# The countdown kiosk, if it is still the thing on screen, must let go first.
# Killing Chromium alone is not enough — `run-countdown.sh` is a while-loop
# supervisor and relaunches it — so stop the loop, then the kiosk it owns.
for pid in $(pgrep -f "meycrucifix-display/run-countdown.sh" 2>/dev/null || true); do
  kill "$pid" 2>/dev/null || true
done
for pid in $(pgrep -f "meyavatar-kiosk" 2>/dev/null || true); do
  kill "$pid" 2>/dev/null || true
done
for pid in $(pgrep -x chromium 2>/dev/null || true); do
  kill "$pid" 2>/dev/null || true
done
sleep 1

# 1280x720: measured on this Pi 4, x11grab + h264_v4l2m2m reaches ~21 fps at
# 1080p and a clean 30 fps at 720p. The mode is forced in config.txt
# (`hdmi_group=1`, `hdmi_mode=4`); this is a best-effort nudge for a live
# display that booted at something else.
if ! xrandr --current 2>/dev/null | grep -q "current 1280 x 720"; then
  for out in HDMI-1 HDMI-2; do
    if xrandr --output "$out" --mode 1280x720 2>/dev/null; then
      echo "mode: 1280x720 on $out"
      break
    fi
  done
fi

# With no display attached (TV off) KMS falls back to 320x200, which cannot be
# captured at stage size. Give X a real framebuffer in that case; when a TV is
# connected the mode above wins and this is skipped.
if ! xrandr --current 2>/dev/null | grep -q " connected"; then
  xrandr --fb 1280x720 2>/dev/null || true
  echo "no display attached: framebuffer forced to 1280x720"
fi

SCREEN="$(xrandr --current 2>/dev/null | grep -oE '[0-9]+x[0-9]+' | head -1)"
SCREEN="${SCREEN:-1280x720}"
echo "screen: $SCREEN"

# Twitch key / channel (existing config from the old pipeline).
ENVF="$HOME/.config/meycrucifix/twitch.env"
if [ -f "$ENVF" ]; then
  set -a
  # shellcheck disable=SC1090
  . "$ENVF"
  set +a
fi

# LAN-reachable so the stage can be previewed from a laptop; the Pi itself
# uses 127.0.0.1. Set STAGE_HOST=127.0.0.1 to lock it down.
export STAGE_HOST="${STAGE_HOST:-0.0.0.0}"

python3 "$DIR/server.py" &
SERVER=$!

for _ in $(seq 1 60); do
  if curl -sf -o /dev/null --max-time 2 "http://127.0.0.1:8900/health"; then
    break
  fi
  sleep 1
done

PROFILE="$HOME/.cache/meycrucifix/stage-kiosk"
mkdir -p "$PROFILE"

# This Chromium's ANGLE/EGL stack crash-loops on the Pi's vc4 driver ("OpenGL
# ES 2.0 is not supportable"), taking the GPU process down every few seconds.
# Software compositing is stable, and the measured cost at 720p (two HLS
# videos + the slate) is inside the Pi 4's budget.
KIOSK_FLAGS=(
  --disable-gpu
  --disable-gpu-rasterization
  --disable-accelerated-video-decode
  --disable-background-networking
  --disable-component-update
  --disable-sync
  --disable-extensions
  --disable-domain-reliability
  --disable-client-side-phishing-detection
  --disable-breakpad
  --disable-crash-reporter
  --metrics-recording-only
  --no-default-browser-check
  --disable-dev-shm-usage
)

(
  while true; do
    chromium \
      --kiosk "http://127.0.0.1:8900/?stage=1" \
      --user-data-dir="$PROFILE" \
      --no-first-run \
      --noerrdialogs \
      --disable-infobars \
      --disable-session-crashed-bubble \
      --disable-features=Translate,TranslateUI,BackForwardCache,CalculateNativeWinOcclusion,MediaRouter,OptimizationHints \
      --autoplay-policy=no-user-gesture-required \
      --hide-scrollbars \
      --force-device-scale-factor=1 \
      --check-for-update-interval=31536000 \
      --password-store=basic \
      "${KIOSK_FLAGS[@]}"
    echo "$(date -Is) kiosk exited ($?), restarting"
    sleep 3
  done
) &
KIOSK=$!

(
  while true; do
    "$DIR/capture.sh"
    echo "$(date -Is) capture exited ($?), restarting"
    sleep 3
  done
) &
CAP=$!

# Audio is the part of the capture that can die without the process dying.
# The watchdog restarts the capture when `streamout` stops carrying packets.
"$DIR/audio-watchdog.sh" &
WATCH=$!

(
  while true; do
    sleep 20
    if xrandr --current 2>/dev/null | grep -q " connected" \
      && ! xrandr --current 2>/dev/null | grep -q "current 1280 x 720"; then
      for out in HDMI-1 HDMI-2; do
        if xrandr --output "$out" --mode 1280x720 2>/dev/null; then
          echo "$(date -Is) mode pinned back to 1280x720 on $out"
          break
        fi
      done
    fi
  done
) &
MODE=$!

# The Twitch pusher is owned by server.py: the tray starts/stops it over the
# control API, so it is not launched here and is not gated by STAGE_NO_PUSH.
# The server tears the pusher down on SIGTERM before this cleanup runs.

cleanup() {
  kill "$SERVER" "$KIOSK" "$CAP" "$WATCH" "$MODE" 2>/dev/null || true
  # Subshells don't own the grandchildren; clear the browser and encoder too.
  for pid in $(pgrep -x chromium 2>/dev/null || true); do kill "$pid" 2>/dev/null || true; done
  for pid in $(pgrep -x ffmpeg 2>/dev/null || true); do kill "$pid" 2>/dev/null || true; done
}
trap cleanup EXIT INT TERM

wait
