#!/usr/bin/env bash
# MeyCrucifix host — PC screen sender. Always-on loop that pushes the
# desktop (video + desktop audio) to the Pi's camrelay (path `screen`) at
# 960x540@15. The Pi mixes this desktop audio with the USB mic for the stream.
#
# Privacy pause: while VLC is open the feed is dropped entirely (video AND
# audio), so on-demand/copyright content is never captured. VLC ships as a
# Flatpak here, so its processes are `/app/bin/vlc[.bin]` under bwrap — the
# matcher covers the native binary AND the Flatpak identities. Patterns are
# anchored to argv shapes so our own diagnostics can never false-trigger it.
# The Pi holds its last frame, then webcam-fullscreen after 2 min.
#
# Env overrides:
#   PI=tvpi.local  RTSP_PORT=8556  PATH_NAME=screen  DISPLAY=:1
#   OUT_W=854 OUT_H=480 FRAMERATE=15
#   AUDIO_SOURCE=<pulse monitor> | AUDIO_SOURCE=none for video-only
#
# Self-test: ./screen.sh --check   (prints state, exit 0=streaming 1=paused)
set -euo pipefail

PI="${PI:-tvpi.local}"
RTSP_PORT="${RTSP_PORT:-8556}"
PATH_NAME="${PATH_NAME:-screen}"
DISPLAY_NAME="${DISPLAY:-:1}"
OUT_W="${OUT_W:-854}"
OUT_H="${OUT_H:-480}"
FRAMERATE="${FRAMERATE:-15}"
AUDIO_SOURCE="${AUDIO_SOURCE:-alsa_output.pci-0000_05_00.6.analog-stereo.monitor}"
# Laptop privacy: never capture a real microphone here. Only a Pulse monitor
# (desktop audio) or video-only is allowed. Anything else would light the
# mic indicator, so refuse it and fall back to none.
if [ "$AUDIO_SOURCE" != "none" ]; then
  case "$AUDIO_SOURCE" in
    *.monitor) ;;
    *)
      echo "meycrucifix-screen: refusing non-monitor AUDIO_SOURCE='$AUDIO_SOURCE' — using none (video-only)" >&2
      AUDIO_SOURCE="none"
      ;;
  esac
fi
VIDEO_CODEC="${VIDEO_CODEC:-auto}"
if [ "$VIDEO_CODEC" = "auto" ]; then
  if ffmpeg -hide_banner -loglevel error -f lavfi -i "nullsrc=s=128x128:r=15:d=1" -c:v h264_nvenc -f null - 2>/dev/null; then
    VIDEO_CODEC="h264_nvenc"
  else
    echo "meycrucifix-screen: h264_nvenc unavailable — falling back to libx264" >&2
    VIDEO_CODEC="libx264"
  fi
fi
if [ "$VIDEO_CODEC" = "libx264" ]; then
  VCODEC_ARGS=(-c:v libx264 -preset veryfast -tune zerolatency -pix_fmt yuv420p -b:v 2500k -maxrate 3M -bufsize 5M -g 30)
else
  VCODEC_ARGS=(-c:v h264_nvenc -preset p4 -tune ll -pix_fmt yuv420p -b:v 2500k -maxrate 3M -bufsize 5M -g 10)
fi
FAILS=0
STATE_DIR="${STATE_DIR:-$HOME/.cache/meycrucifix}"
STATE_FILE="$STATE_DIR/screen-state"
mkdir -p "$STATE_DIR" 2>/dev/null || true

# Prints the matched identity, or nothing.
pause_reason() {
  if pgrep -x vlc >/dev/null 2>&1; then echo "vlc"; return 0; fi
  if pgrep -x vlc.bin >/dev/null 2>&1; then echo "vlc.bin"; return 0; fi
  if pgrep -f "/app/bin/vlc(\.bin)?( |$)" >/dev/null 2>&1; then echo "flatpak-vlc"; return 0; fi
  if pgrep -f "org\.videolan\.VLC( |$)" >/dev/null 2>&1; then echo "org.videolan.VLC"; return 0; fi
  return 1
}

paused() { pause_reason >/dev/null 2>&1; }

set_state() { # $1 = streaming|paused  $2 = reason
  printf 'state=%s reason=%s ts=%s pid=%s\n' "$1" "$2" "$(date +%s)" "$$" \
    >"$STATE_FILE.tmp" 2>/dev/null && mv -f "$STATE_FILE.tmp" "$STATE_FILE" 2>/dev/null || true
}

if [ "${1:-}" = "--check" ]; then
  if r=$(pause_reason); then
    echo "paused: $r"
    exit 1
  else
    echo "streaming (no VLC detected)"
    exit 0
  fi
fi

while true; do
  if r=$(pause_reason); then
    echo "meycrucifix-screen: paused — '$r' running"
    set_state paused "$r"
    sleep 5
    continue
  fi

  AUDIO_ARGS=(-an)
  MAPS=(-map 0:v)
  INPUTS=(-f x11grab -framerate "$FRAMERATE" -video_size 1920x1080
          -thread_queue_size 1024 -i "$DISPLAY_NAME")
  if [ "$AUDIO_SOURCE" != "none" ]; then
    INPUTS+=(-f pulse -thread_queue_size 1024 -i "$AUDIO_SOURCE")
    MAPS+=(-map 1:a)
    AUDIO_ARGS=(-c:a aac -b:a 128k -ac 2 -ar 48000)
  fi

  LOOP_START=$(date +%s)
  ffmpeg -hide_banner -loglevel warning -nostdin \
    "${INPUTS[@]}" \
    "${MAPS[@]}" \
    -vf "scale=${OUT_W}:${OUT_H},fps=${FRAMERATE}" \
    "${VCODEC_ARGS[@]}" \
    "${AUDIO_ARGS[@]}" \
    -f rtsp -rtsp_transport tcp "rtsp://${PI}:${RTSP_PORT}/${PATH_NAME}" &
  FF=$!
  set_state streaming "-"

  while kill -0 "$FF" 2>/dev/null; do
    if r=$(pause_reason); then
      echo "meycrucifix-screen: '$r' appeared — dropping feed"
      set_state paused "$r"
      kill "$FF" 2>/dev/null || true
      break
    fi
    set_state streaming "-"
    sleep 2
  done
  wait "$FF" 2>/dev/null || true
  LOOP_END=$(date +%s)
  if [ $((LOOP_END - LOOP_START)) -lt 10 ]; then
    FAILS=$((FAILS + 1))
    BACKOFF=$((FAILS * 5))
    [ "$BACKOFF" -gt 30 ] && BACKOFF=30
    [ "$BACKOFF" -lt 5 ] && BACKOFF=5
    echo "meycrucifix-screen: ffmpeg exited after $((LOOP_END - LOOP_START))s — backing off ${BACKOFF}s (fail #$FAILS, codec=$VIDEO_CODEC)" >&2
    if [ "$VIDEO_CODEC" = "h264_nvenc" ] && [ "$FAILS" -ge 2 ]; then
      echo "meycrucifix-screen: h264_nvenc failing — switching to libx264" >&2
      VIDEO_CODEC="libx264"
      VCODEC_ARGS=(-c:v libx264 -preset veryfast -tune zerolatency -pix_fmt yuv420p -b:v 2500k -maxrate 3M -bufsize 5M -g 30)
    fi
    sleep "$BACKOFF"
  else
    FAILS=0
    sleep 2
  fi
done
