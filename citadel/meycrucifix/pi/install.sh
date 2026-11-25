#!/usr/bin/env bash
# MeyCrucifix stage — one-time Pi install (idempotent).
#
# Patches the openbox autostart so the stage launcher replaces the festival
# countdown kiosk. Re-running it also retires the old `STAGE_NO_PUSH` guard and
# makes sure the control token exists for the tray.
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
AUTOSTART="$HOME/.config/openbox/autostart"

if [ ! -f "$AUTOSTART" ]; then
  echo "no $AUTOSTART — is this the Pi kiosk user?" >&2
  exit 1
fi

cp "$AUTOSTART" "$AUTOSTART.bak.$(date +%Y%m%d-%H%M%S)"

# The pusher is owned by server.py now; the boot-time guard is gone.
sed -i -E 's|^STAGE_NO_PUSH=1 (.*run-stage\.sh.*)$|\1|' "$AUTOSTART"

if ! grep -q "meycrucifix-stage/run-stage.sh" "$AUTOSTART"; then
  # The countdown kiosk stays on disk, just out of the boot path.
  sed -i 's|^\(/home/will/meycrucifix-display/run-countdown.sh.*\)$|# \1|' "$AUTOSTART"
  {
    echo ""
    echo "# MeyCrucifix stage — the Pi screen is the Twitch program."
    echo "$DIR/run-stage.sh &"
  } >> "$AUTOSTART"
fi

# 32 random bytes, 0600. The tray reads this once over SSH and sends it as a
# bearer token on every control request.
TOKEN_FILE="$HOME/.config/meycrucifix/control.token"
mkdir -p "$(dirname "$TOKEN_FILE")"
if [ ! -s "$TOKEN_FILE" ]; then
  python3 -c 'import secrets; print(secrets.token_hex(32))' >"$TOKEN_FILE"
  chmod 600 "$TOKEN_FILE"
  echo "control token created: $TOKEN_FILE"
fi

chmod +x "$DIR"/*.sh
echo "patched $AUTOSTART:"
grep -nE "countdown|run-stage" "$AUTOSTART" || true
