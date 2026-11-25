#!/usr/bin/env bash
# MeyCrucifix — restart ONLY display.py on the Pi with the deployed code.
# Leaves frame-grabber, twitch_chat, tv_border and stream_pusher running, so
# the TV and the Twitch push are interrupted for a couple of seconds at most.
# Run on the Pi after a `publish.sh` (which does not restart the supervisor).
set -u
export DISPLAY="${DISPLAY:-:0}"
export XAUTHORITY="${XAUTHORITY:-$HOME/.Xauthority}"
DIR="$HOME/meycrucifix-display"
LOG="$HOME/.cache/meycrucifix/display.log"

DPID=$(pgrep -f "python3 $DIR/display.py" | head -1)
if [ -n "$DPID" ]; then
  for c in $(pgrep -P "$DPID"); do kill "$c" 2>/dev/null; done
  kill "$DPID" 2>/dev/null
fi
# stray fullscreen player from the old supervisor
for p in $(pgrep -f "window_title MeyCrucifix"); do kill "$p" 2>/dev/null; done
sleep 3
for p in $(pgrep -f "window_title MeyCrucifix"); do kill -9 "$p" 2>/dev/null; done
[ -n "$DPID" ] && kill -9 "$DPID" 2>/dev/null
# the compositor ffmpeg (writes streamout) that outlived the old supervisor:
# leave the Twitch pusher's own ffmpeg alone (its supervisor restarts it).
for c in $(pgrep -f "rtsp://127.0.0.1:8556/streamout"); do
  case "$(tr '\0' ' ' < /proc/$c/cmdline 2>/dev/null)" in
    *live.twitch.tv*) : ;;
    *) kill -9 "$c" 2>/dev/null ;;
  esac
done

cd "$DIR" || exit 1
setsid nohup python3 "$DIR/display.py" >> "$LOG" 2>&1 < /dev/null &
sleep 1
echo "restarted display.py: pid $!"
