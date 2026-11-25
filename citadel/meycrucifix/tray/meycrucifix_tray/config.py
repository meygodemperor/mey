"""Persistent settings for the MeyCrucifix tray.

Two files, both 0600:
  ~/.config/meycrucifix/tray.json        non-secret settings + the Pi token
  ~/.config/meycrucifix/tray-oauth.json  Twitch access/refresh tokens

The OAuth file is separate so a settings reset never throws away the login,
and so the refresh-token rotation can be written atomically on its own.
"""
from __future__ import annotations

import copy
import json
import os
import tempfile
from typing import Any

CONFIG_DIR = os.path.expanduser("~/.config/meycrucifix")

# The stage chat pin. `$meygateway$` is rendered as the styled MeyGateway
# lockup; any other text is shown literally.
PIN_DEFAULT = "Hey Hero, come and chat with me as we’re building $meygateway$"
CONFIG_FILE = os.path.join(CONFIG_DIR, "tray.json")
OAUTH_FILE = os.path.join(CONFIG_DIR, "tray-oauth.json")
STATE_DIR = os.path.expanduser("~/.local/state/meycrucifix")

DEFAULTS: dict[str, Any] = {
    "pi": {
        "host": "192.168.2.114",
        "port": 8900,
        "token": "",
        "rtsp_port": 8556,
        "hls_port": 8890,
    },
    "twitch": {
        "client_id": "",
        "client_secret": "",
    },
    "camera": {
        "device": "/dev/video0",
        "threshold": 22.0,
        # A probe opens the sensor while the shutter is closed. If the LED is
        # visible on this laptop, raise this to 5 or 10 seconds.
        "probe_interval": 2.0,
        "sample_interval": 1.5,
    },
    "feeds": {
        "screen_service": "meycrucifix-screen.service",
        "webcam_service": "meycrucifix-webcam.service",
    },
    "chat": {
        "sound": True,
        "volume": 0.55,
        "chime": "soft",
        "custom_sound": "",
    },
    "pin_text": PIN_DEFAULT,
    "games": {
        "enabled": True,
        "lutris_db": "",
        "poll_seconds": 5,
        "poe_boost": {
            "enabled": True,
            "notify": True,
            "kill": [
                "firefox",
                "chrome",
                "chromium",
                "brave",
                "discord",
                "vesktop",
                "slack",
                "telegram",
                "spotify",
                "thunderbird",
                "code",
            ],
            "keep": [],
        },
    },
    "wallpaper": {
        "enabled": False,
        "auto_pause": True,
        "url": "https://meyavatar.meyempire.com/transcend?wallpaper=1",
        "grace_seconds": 11,
    },
    "game_restore": {},
    "game_active": {},
    "lease": True,
    "intent_live": False,
    "intent_source": "none",
    "window": {"width": 860, "height": 600},
}


def _merge(base: dict, extra: dict) -> dict:
    out = copy.deepcopy(base)
    for key, value in extra.items():
        if isinstance(value, dict) and isinstance(out.get(key), dict):
            out[key] = _merge(out[key], value)
        else:
            out[key] = value
    return out


def _read_json(path: str) -> dict:
    try:
        with open(path, encoding="utf-8") as handle:
            value = json.load(handle)
        return value if isinstance(value, dict) else {}
    except (OSError, ValueError):
        return {}


def _write_json(path: str, payload: dict) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path), prefix=".tmp-")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            json.dump(payload, handle, indent=2, sort_keys=True)
            handle.write("\n")
        os.chmod(tmp, 0o600)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)


def load() -> dict:
    return _merge(DEFAULTS, _read_json(CONFIG_FILE))


def save(config: dict) -> None:
    _write_json(CONFIG_FILE, config)


def load_oauth() -> dict:
    return _read_json(OAUTH_FILE)


def save_oauth(tokens: dict) -> None:
    _write_json(OAUTH_FILE, tokens)


def clear_oauth() -> None:
    try:
        os.unlink(OAUTH_FILE)
    except FileNotFoundError:
        pass
