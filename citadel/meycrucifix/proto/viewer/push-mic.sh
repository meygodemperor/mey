#!/usr/bin/env bash
# MeyCrucifix — Pi side: push the USB mic to the VPS (AAC 64k mono — the only
# encode on the Pi, ~1% CPU; all video encoding lives elsewhere).
# Device: JMTek ME6S (ALSA card 3). Override via AUDIO_SOURCE if it moves.
#
# Env: VPS=172.105.87.93 RTSP_PORT=8554 RTSP_AUTH="picam:pass@"
# (from ~/.config/meycrucifix/publish.env, 0600).
set -euo pipefail

VPS="${VPS:-172.105.87.93}"
RTSP_PORT="${RTSP_PORT:-8554}"
RTSP_AUTH="${RTSP_AUTH:?missing RTSP_AUTH}"
AUDIO_SOURCE="${AUDIO_SOURCE:-alsa_input.usb-ME6S_c1_ME6S-00.mono-fallback}"

exec ffmpeg -hide_banner -loglevel warning \
  -f pulse -thread_queue_size 512 -i "$AUDIO_SOURCE" \
  -ac 1 -ar 48000 -c:a aac -b:a 64k \
  -f rtsp -rtsp_transport tcp "rtsp://${RTSP_AUTH}${VPS}:${RTSP_PORT}/mic"
