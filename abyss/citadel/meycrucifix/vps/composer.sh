#!/usr/bin/env bash
# MeyCrucifix composer — runs ON THE VPS. Publishes a single 1080p `program`
# feed (screen + mixed audio, webcam burned into the corner when available).
# The Pi only receives and displays.
#
# Cam-optional design: the show goes on with screen+mic when the action cam
# sleeps. The mode is probed at start and re-checked every 60s; a flip
# restarts ffmpeg into the right mode (systemd restarts this script on exit).
# Mid-stream cam loss is already absorbed by overlay eof_action=pass +
# amix dropout_transition=0.
#
# Env (from /etc/meycrucifix/env via the systemd unit):
#   MTX_COMPOSER_PASS   OUT_W=1920 OUT_H=1080 OUT_FPS=30
set -euo pipefail

PASS="${MTX_COMPOSER_PASS:?missing MTX_COMPOSER_PASS}"
OUT_W="${OUT_W:-1920}"
OUT_H="${OUT_H:-1080}"
OUT_FPS="${OUT_FPS:-30}"
AUTH="composer:${PASS}@127.0.0.1:8554"

VCODEC=(-c:v libx264 -preset veryfast -tune zerolatency -pix_fmt yuv420p
  -b:v 5M -maxrate 6M -bufsize 12M -g 60)
ACODEC=(-c:a aac -b:a 160k -ac 2 -ar 48000)

cam_present() {
  timeout 8 ffprobe -hide_banner -loglevel error -rtsp_transport tcp \
    -i "rtsp://${AUTH}/cam264" \
    -show_entries stream=codec_name -of csv=p=0 2>/dev/null | grep -q video
}

# NOTE: inputs keep their native RTCP timestamps (no wallclock override —
# that broke video rendering on the TV). The three sources' clocks are
# close enough in practice; overlay/amix follow the screen feed.
IN_FLAGS=(-rtsp_transport tcp)

run_full() {
  ffmpeg -hide_banner -loglevel warning \
    "${IN_FLAGS[@]}" -i "rtsp://${AUTH}/screen" \
    "${IN_FLAGS[@]}" -i "rtsp://${AUTH}/cam264" \
    "${IN_FLAGS[@]}" -i "rtsp://${AUTH}/mic" \
    -filter_complex "\
[0:v]scale=${OUT_W}:${OUT_H}:flags=bicubic,setsar=1,format=yuv420p,fps=${OUT_FPS}[bg];\
[1:v]scale=384:268:flags=bicubic,setsar=1,format=yuv420p,fps=${OUT_FPS}[cam];\
[bg][cam]overlay=W-w-24:H-h-24:format=yuv420:eof_action=pass[v];\
[0:a][2:a]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0[a]" \
    -map "[v]" -map "[a]" \
    "${VCODEC[@]}" "${ACODEC[@]}" \
    -f rtsp -rtsp_transport tcp "rtsp://${AUTH}/program" &
  echo $!
}

run_lite() {
  # No cam: screen + mixed audio. Screen is mandatory — if it is gone too,
  # ffmpeg exits and systemd retries (nothing sensible to broadcast).
  ffmpeg -hide_banner -loglevel warning \
    "${IN_FLAGS[@]}" -i "rtsp://${AUTH}/screen" \
    "${IN_FLAGS[@]}" -i "rtsp://${AUTH}/mic" \
    -filter_complex "\
[0:v]scale=${OUT_W}:${OUT_H}:flags=bicubic,setsar=1,format=yuv420p,fps=${OUT_FPS}[v];\
[0:a][1:a]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0[a]" \
    -map "[v]" -map "[a]" \
    "${VCODEC[@]}" "${ACODEC[@]}" \
    -f rtsp -rtsp_transport tcp "rtsp://${AUTH}/program" &
  echo $!
}

PIP=0
cam_present && PIP=1

if [ "$PIP" = 1 ]; then FF=$(run_full); else FF=$(run_lite); fi

while sleep 60; do
  NOW=0
  cam_present && NOW=1
  if [ "$NOW" != "$PIP" ]; then
    kill "$FF" 2>/dev/null || true   # flip mode → restart ffmpeg below
    wait "$FF" 2>/dev/null || true
    PIP="$NOW"
    if [ "$PIP" = 1 ]; then FF=$(run_full); else FF=$(run_lite); fi
  fi
  kill -0 "$FF" 2>/dev/null || exit 3  # ffmpeg died → systemd restarts us
done
