#!/usr/bin/env bash
# MeyCrucifix Pi display deploy — copies the display bundle to the Pi and
# refreshes the camrelay config (cam = camera pull, screen/mic = publishers).
# Ad-hoc: does not install or enable any service; launch with run-display.sh.
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
PI="${PI:-will@192.168.2.114}"
DEST="${DEST:-meycrucifix-display}"

ssh "$PI" "mkdir -p ~/$DEST ~/camrelay"
scp "$DIR/display.py" "$DIR/frame-grabber.sh" "$DIR/push-mic-local.sh" "$DIR/run-display.sh" "$PI:$DEST/"
ssh "$PI" "chmod +x ~/$DEST/*.sh"

ssh "$PI" 'cat > ~/camrelay/mediamtx.yml <<EOF
paths:
  cam:
    source: rtsp://192.168.59.1:7070/webcam
    sourceProtocol: udp
    sourceOnDemand: no
  screen:
    source: publisher
  mic:
    source: publisher
EOF
sudo docker restart camrelay >/dev/null && sleep 5 && sudo docker ps --format "{{.Names}} {{.Status}}" | grep camrelay'
