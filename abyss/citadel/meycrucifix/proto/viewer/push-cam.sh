#!/usr/bin/env bash
# MeyCrucifix — Pi side: transcode action-cam MJPEG into H264 for the VPS.
# MJPEG must never cross the internet (its RTP framing does not survive the
# Pi→VPS hop intact); instead the Pi transcodes to clean H264 (v4l2m2m HW
# encode, timestamp cropped) and pushes `cam264`. Pulls the smoothed local
# `cam` relay — never the camera WiFi directly (too lossy for ffmpeg).
# The webcam stays external: encoded here on the Pi, never on the laptop.
set -euo pipefail

VPS="${VPS:-172.105.87.93}"
RTSP_PORT="${RTSP_PORT:-8554}"
RTSP_AUTH="${RTSP_AUTH:?missing RTSP_AUTH}"

exec ffmpeg -hide_banner -loglevel warning \
  -rtsp_transport tcp -i rtsp://127.0.0.1:8556/cam \
  -an -vf format=yuv420p,crop=640:448:0:0 -r 12 \
  -c:v h264_v4l2m2m -b:v 800k -maxrate 1200k -bufsize 2M -g 24 \
  -f rtsp -rtsp_transport tcp "rtsp://${RTSP_AUTH}${VPS}:${RTSP_PORT}/cam264"
