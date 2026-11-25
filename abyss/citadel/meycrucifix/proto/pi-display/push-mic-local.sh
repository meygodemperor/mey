#!/usr/bin/env bash
# MeyCrucifix — Pi local mic capture, published to the camrelay `mic` path.
# This is setup only: the TV plays no audio. The feed is here so the mic is
# ready when we start streaming. Device: JMTek ME6S (ALSA card 3).
set -uo pipefail   # no -e: a failed ffmpeg must not kill the loop

AUDIO_SOURCE="${AUDIO_SOURCE:-alsa_input.usb-ME6S_c1_ME6S-00.mono-fallback}"
RTSP_URL="${RTSP_URL:-rtsp://127.0.0.1:8556/mic}"

while true; do
  ffmpeg -hide_banner -loglevel warning -nostdin \
    -f pulse -thread_queue_size 512 -i "$AUDIO_SOURCE" \
    -ac 1 -ar 48000 -c:a aac -b:a 64k \
    -f rtsp -rtsp_transport tcp "$RTSP_URL" || true
  sleep 3
done
