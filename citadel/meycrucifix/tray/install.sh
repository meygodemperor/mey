#!/usr/bin/env bash
# MeyCrucifix tray — install on the laptop.
#
#  * imports the Pi's control token and Twitch app credentials (over SSH)
#  * links/refreshes the host feed services
#  * links/enables/starts the tray's own always-on service
#  * writes the login autostart entry (fallback; the service is the owner)
#
# The tray itself has no build step and no pip requirements: system Python +
# PyGObject/GTK3, with the Ayatana AppIndicator typelib vendored in
# `vendor/girepository-1.0` (the Zorin image ships the shared library but not
# its Python introspection package).
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
PI_SSH="${PI_SSH:-will@192.168.2.114}"
AUTOSTART="$HOME/.config/autostart/meycrucifix-tray.desktop"
SKIP_FEEDS=0
[ "${1:-}" = "--no-feeds" ] && SKIP_FEEDS=1

command -v python3 >/dev/null || { echo "python3 missing" >&2; exit 1; }
python3 - <<'PY' || { echo "PyGObject/GTK3 missing (install python3-gi gir1.2-gtk-3.0)" >&2; exit 1; }
import gi
gi.require_version("Gtk", "3.0")
from gi.repository import Gtk
PY
command -v ffmpeg >/dev/null || { echo "ffmpeg missing" >&2; exit 1; }
command -v notify-send >/dev/null || echo "warning: notify-send missing; notifications will be skipped"
[ -f "$DIR/vendor/girepository-1.0/AyatanaAppIndicator3-0.1.typelib" ] || {
  echo "missing vendored AppIndicator typelib" >&2; exit 1; }

chmod +x "$DIR/run.py" "$DIR"/../host/*.sh

# Pair with the Pi. Only fills blanks, so a hand-edited config is never
# overwritten; failures are warnings because the fields are editable in the UI.
python3 - "$DIR" "$PI_SSH" <<'PY'
import json
import os
import subprocess
import sys

sys.path.insert(0, sys.argv[1])
from meycrucifix_tray import config as cfg

ssh_host = sys.argv[2]
conf = cfg.load()

def ssh_cat(path):
    try:
        return subprocess.check_output(
            ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=5", ssh_host, "cat", path],
            text=True, stderr=subprocess.DEVNULL,
        )
    except Exception:
        return ""

if not conf["pi"].get("token"):
    token = ssh_cat(os.path.expanduser("~/.config/meycrucifix/control.token")).strip()
    if token:
        conf["pi"]["token"] = token
        print("paired: control token imported")
    else:
        print("warning: could not read the Pi control token; paste it under Connection")

if not conf["twitch"].get("client_id"):
    raw = ssh_cat(os.path.expanduser("~/.config/meycrucifix/twitch.json"))
    try:
        app = json.loads(raw) if raw else {}
    except ValueError:
        app = {}
    if app.get("client_id"):
        conf["twitch"]["client_id"] = str(app["client_id"])
        conf["twitch"]["client_secret"] = str(app.get("client_secret") or "")
        print("paired: Twitch app credentials imported")
    else:
        print("warning: could not read the Twitch app credentials; add them under Twitch")

cfg.save(conf)
PY

if [ "$SKIP_FEEDS" = "0" ]; then
  "$DIR/../host/install.sh"
fi

mkdir -p "$HOME/.config/autostart"
cat > "$AUTOSTART" <<EOF
[Desktop Entry]
Type=Application
Name=MeyCrucifix Tray
Comment=Stream control for the MeyCrucifix stage
Exec=python3 $DIR/run.py
X-GNOME-Autostart-enabled=true
Terminal=false
NoDisplay=true
EOF

# The tray owns the stream intent (resume, shutter, Lutris, spam deletion),
# so it runs as an always-on user service, not just a login entry. A second
# instance is harmless: Gtk single-instance activation makes it exit while
# the running one stays up.
mkdir -p "$HOME/.config/systemd/user"
UNIT_LINK="$HOME/.config/systemd/user/meycrucifix-tray.service"
if [ ! -L "$UNIT_LINK" ] || [ "$(readlink -f "$UNIT_LINK")" != "$DIR/meycrucifix-tray.service" ]; then
  ln -sf "$DIR/meycrucifix-tray.service" "$UNIT_LINK"
fi
systemctl --user daemon-reload
systemctl --user enable meycrucifix-tray.service >/dev/null
systemctl --user start meycrucifix-tray.service

echo "autostart written: $AUTOSTART"
echo "service: $(systemctl --user is-active meycrucifix-tray.service)"
echo
echo "Run it now:  python3 $DIR/run.py"
echo "It starts hidden at login and lives in the panel; open Settings from its menu."
