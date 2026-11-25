#!/usr/bin/env bash
# MeyCrucifix — restart the Pi stage supervisor cleanly, then verify.
#
# Usage: ./restart-stage.sh [--shot]
#
# Chatty and bounded: every wait polls with per-second output, nothing sleeps
# silently, and every ssh call has a timeout. Takes ~60 s; let it finish —
# cancelling mid-flight orphans capture.sh wrappers that then squat
# unsupervised (the stop phase below reaps those too).
#
# Stop and start live in separate ssh calls: the old supervisor's cleanup
# kills ffmpeg/chromium, so the start must not share that call. Never
# `pkill -f run-stage` — the pattern would match this script's own ssh
# command line (the bracket trick below avoids that).
#
# Env overrides: PI_HOST (default will@192.168.2.114).
set -euo pipefail

HOST="${PI_HOST:-will@192.168.2.114}"

ssh_run() { ssh -n -o BatchMode=yes -o ConnectTimeout=10 "$HOST" "$@"; }

echo "== 1/4 stopping supervisors (and any orphaned wrappers)"
ssh_run 'for pid in $(pgrep -f "^bash /home/will/meycrucifix-stage/run-stage[.]sh$" || true); do kill -TERM "$pid" 2>/dev/null && echo "TERM supervisor $pid"; done; sleep 8; for pid in $(pgrep -f "meycrucifix-stage/capture[.]sh$" || true) $(pgrep -f "meycrucifix-stage/server[.]py$" || true); do kill -TERM "$pid" 2>/dev/null && echo "TERM leftover $pid"; done; for pid in $(pgrep -f "chromiu[m].*kiosk" || true); do kill -TERM "$pid" 2>/dev/null && echo "TERM kiosk $pid"; done; sleep 5; leftovers=$(pgrep -af "meycrucifix-stage/(capture|run-stage|server)[.]sh$|meycrucifix-stage/server[.]py$|chromiu[m].*kiosk" || true); if [ -n "$leftovers" ]; then echo "$leftovers"; echo "STILL RUNNING — aborting"; exit 1; fi; echo "clean"'

echo "== 2/4 starting the new stage"
ssh_run 'cd /home/will && DISPLAY=:0 setsid nohup /home/will/meycrucifix-stage/run-stage.sh </dev/null >/dev/null 2>&1 & disown; for i in $(seq 1 30); do sleep 1; if curl -sf --max-time 2 http://127.0.0.1:8900/health >/dev/null 2>&1; then echo "healthy after ${i}s"; break; fi; if [ "$i" = 30 ]; then echo "UNHEALTHY — aborting"; exit 1; fi; done; curl -s --max-time 5 http://127.0.0.1:8900/health; echo; echo "-- exactly-one check (bracketed patterns never match this shell itself):"; echo "servers: $(pgrep -c -f "python3 /home/will/meycrucifix-stage/server[.]py$") capture-ffmpeg: $(pgrep -c -f "x11gra[b].*-f rtsp") pusher: $(pgrep -c -f "ffmpeg.*rtmp://liv[e]") kiosk: $(pgrep -c -f "chromiu[m].*kiosk")"; grep -h "realtime: joined" ~/.cache/meycrucifix/stage.log | tail -1'

if [ "${1:-}" = "--shot" ]; then
  echo "== 3/4 screenshot"
  ssh_run 'export DISPLAY=:0; ffmpeg -hide_banner -loglevel error -f x11grab -draw_mouse 0 -video_size 1280x720 -i :0.0 -frames:v 1 -y /tmp/stage-restart.png && echo shot-ok: /tmp/stage-restart.png'
fi

echo done
