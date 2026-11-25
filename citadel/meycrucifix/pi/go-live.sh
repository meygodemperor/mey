#!/usr/bin/env bash
# MeyCrucifix stage — ask the local server to start the Twitch push.
#
# The tray normally does this over the LAN. This is the SSH/CLI equivalent and
# starts without the tray lease, so it keeps running even if no tray is open.
set -euo pipefail

TOKEN_FILE="${CONTROL_TOKEN_FILE:-$HOME/.config/meycrucifix/control.token}"
URL="${STAGE_URL:-http://127.0.0.1:8900}"

if [ ! -r "$TOKEN_FILE" ]; then
  echo "no control token at $TOKEN_FILE" >&2
  exit 1
fi

TOKEN="$(cat "$TOKEN_FILE")"
curl -fsS -X POST "$URL/control/push" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"on":true,"lease":false}'
echo
