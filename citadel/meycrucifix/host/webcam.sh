#!/usr/bin/env bash
# MeyCrucifix host — laptop webcam sender. Always-on loop that pushes the
# laptop's integrated camera to the Pi's camrelay (path `cam`) as H.264, so
# the Pi composites it as the webcam PiP and into the Twitch stream. This
# replaces the retired external action cam: the Pi no longer pulls a camera
# off its own WiFi.
#
# All encoding happens here (NVENC, ~free on the RTX 2050); the Pi only
# receives, so a camera that moves to the laptop costs the Pi nothing.
#
# The webcam is deliberately always live when the service runs: it does NOT share the screen feed's
# VLC privacy pause. Stop the service to drop the feed (the Pi then simply
# composites without the PiP — a camera outage never takes the stream down).
#
# Env overrides:
#   PI=192.168.2.114  RTSP_PORT=8556  PATH_NAME=cam
#   CAM_DEV=/dev/video0  CAM_W=640 CAM_H=360  OUT_W=480 OUT_H=270  FRAMERATE=15
#
# Self-test: ./webcam.sh --check   (exit 0=camera present 1=unavailable)
set -euo pipefail

PI="${PI:-192.168.2.114}"
RTSP_PORT="${RTSP_PORT:-8556}"
PATH_NAME="${PATH_NAME:-cam}"
CAM_DEV="${CAM_DEV:-/dev/video0}"
CAM_W="${CAM_W:-640}"
CAM_H="${CAM_H:-360}"
OUT_W="${OUT_W:-480}"
OUT_H="${OUT_H:-270}"
FRAMERATE="${FRAMERATE:-15}"

camera_present() {
  [ -r "$CAM_DEV" ] || return 1
  command -v v4l2-ctl >/dev/null 2>&1 || return 0
  v4l2-ctl -d "$CAM_DEV" --list-formats >/dev/null 2>&1
}

if [ "${1:-}" = "--check" ]; then
  if camera_present; then
    echo "camera present: $CAM_DEV"
    exit 0
  fi
  echo "camera unavailable: $CAM_DEV"
  exit 1
fi

while true; do
  ffmpeg -hide_banner -loglevel warning -nostdin \
    -fflags +discardcorrupt -f v4l2 -input_format mjpeg \
    -video_size "${CAM_W}x${CAM_H}" -framerate "$FRAMERATE" \
    -thread_queue_size 1024 -i "$CAM_DEV" \
    -an -r "$FRAMERATE" \
    -vf "scale=${OUT_W}:${OUT_H}:flags=fast_bilinear" \
    -c:v h264_nvenc -preset p4 -tune ll -pix_fmt yuv420p \
    -b:v 1200k -maxrate 1500k -bufsize 3M -g $((FRAMERATE * 2)) \
    -f rtsp -rtsp_transport tcp "rtsp://${PI}:${RTSP_PORT}/${PATH_NAME}" &
  FF=$!
  while kill -0 "$FF" 2>/dev/null; do
    sleep 2
  done
  wait "$FF" 2>/dev/null || true
  sleep 3
done
