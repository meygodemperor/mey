#!/usr/bin/env bash
# MeyCrucifix — audio watchdog.
#
# The capture can keep encoding video after its PulseAudio input wedges: the
# RTSP path still advertises an AAC track, but no audio frames reach it, so the
# stage/Twitch go silent while everything looks "live". That happened on
# 16 Nov 2026 after ~1h40m. This watchdog samples `streamout` and restarts the
# capture when the audio track has no packets, which is the only way to rebuild
# a wedged pulse input inside one ffmpeg process.
#
# It is deliberately conservative: two zero-audio samples, a readable RTSP path,
# and a rate limit so a genuinely dead microphone cannot restart-loop the Pi.
set -uo pipefail

CACHE="${XDG_CACHE_HOME:-$HOME/.cache}/meycrucifix"
PID_FILE="$CACHE/capture.pid"
OUT="${STREAM_URL:-rtsp://127.0.0.1:8556/streamout}"
INTERVAL="${AUDIO_WATCH_INTERVAL:-10}"
SAMPLE="${AUDIO_WATCH_SAMPLE:-3}"
STRIKES="${AUDIO_WATCH_STRIKES:-2}"
GRACE="${AUDIO_WATCH_GRACE:-18}"
WINDOW="${AUDIO_WATCH_WINDOW:-900}"
MAX_RESTARTS="${AUDIO_WATCH_MAX_RESTARTS:-3}"

log() { echo "$(date -Is) audio-watchdog: $*"; }

# Number of audio packets in a short live window. ffprobe exits non-zero when
# the path is missing; the caller treats that as "path not readable" instead
# of as a strike.
audio_packets() {
  timeout $((SAMPLE + 4)) ffprobe -v error -rtsp_transport tcp \
    -select_streams a:0 -show_entries packet=pts_time -of csv=p=0 \
    -read_intervals "%+${SAMPLE}" "$OUT" 2>/dev/null | wc -l | tr -d ' '
}

path_alive() {
  timeout 6 ffprobe -v error -rtsp_transport tcp \
    -show_entries stream=codec_type -of csv=p=0 "$OUT" >/dev/null 2>&1
}

capture_pid() {
  local pid
  pid="$(cat "$PID_FILE" 2>/dev/null || true)"
  if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null \
    && ps -o cmd= -p "$pid" 2>/dev/null | grep -q "capture[.]sh"; then
    printf '%s\n' "$pid"
    return 0
  fi
  # Capture started before the PID file existed (first rollout).
  pgrep -f "meycrucifix-stage/capture[.]sh" 2>/dev/null | head -1
}

log "watching ${OUT} (sample ${SAMPLE}s, ${STRIKES} strikes, restart limit ${MAX_RESTARTS}/${WINDOW}s)"
strikes=0
restart_count=0
first_restart=0

while true; do
  sleep "$INTERVAL"

  pid="$(capture_pid)"
  if [ -z "$pid" ]; then
    strikes=0
    continue
  fi

  if ! path_alive; then
    strikes=$((strikes + 1))
    log "streamout is not readable (strike ${strikes}/${STRIKES})"
    if [ "$strikes" -lt "$STRIKES" ]; then
      continue
    fi
  else
    packets="$(audio_packets)"
    if [ "${packets:-0}" -gt 0 ]; then
      if [ "$strikes" -gt 0 ]; then
        log "audio recovered (${packets} packets in ${SAMPLE}s)"
      fi
      strikes=0
      restart_count=0
      first_restart=0
      continue
    fi

    strikes=$((strikes + 1))
    log "no audio packets in ${SAMPLE}s (strike ${strikes}/${STRIKES})"
    if [ "$strikes" -lt "$STRIKES" ]; then
      continue
    fi
  fi

  now="$(date +%s)"
  if [ "$restart_count" -eq 0 ]; then
    first_restart="$now"
  elif [ $((now - first_restart)) -gt "$WINDOW" ]; then
    restart_count=0
    first_restart="$now"
  fi

  if [ "$restart_count" -ge "$MAX_RESTARTS" ]; then
    log "audio still dead after ${MAX_RESTARTS} restarts; cooling down ${WINDOW}s"
    sleep "$WINDOW"
    restart_count=0
    first_restart=0
    strikes=0
    continue
  fi

  log "restarting capture pid ${pid}"
  kill -TERM "$pid" 2>/dev/null || true
  restart_count=$((restart_count + 1))
  strikes=0
  # Let the supervisor start a new capture and give it time to publish audio.
  sleep "$GRACE"
done
