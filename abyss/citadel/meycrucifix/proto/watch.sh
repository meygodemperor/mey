#!/usr/bin/env bash
# MeyCrucifix proto — watch a Pi relay path (default: screen).
# Usage: ./watch.sh [screen|cam]
set -euo pipefail

PI="${PI:-192.168.2.114}"
RTSP_PORT="${RTSP_PORT:-8556}"
PATH_NAME="${1:-screen}"

exec ffplay -rtsp_transport tcp "rtsp://${PI}:${RTSP_PORT}/${PATH_NAME}"
