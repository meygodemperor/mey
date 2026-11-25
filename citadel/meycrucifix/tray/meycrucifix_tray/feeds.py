"""Control of the two host feed services.

The publishers are systemd user units (`host/install.sh` links them), so the
tray is a controller, not a parent. That means the screen feed survives a tray
restart and either feed heals itself; the tray only starts/stops the webcam
around the shutter. Keeping the publishers out of the tray also means quitting
the tray cannot leave an orphaned ffmpeg holding the camera.
"""
from __future__ import annotations

import os
import subprocess

SCREEN_STATE = os.path.expanduser("~/.cache/meycrucifix/screen-state")


class FeedController:
    def __init__(self, screen_service: str, webcam_service: str) -> None:
        self.screen_service = screen_service
        self.webcam_service = webcam_service

    def _systemctl(self, *args: str, timeout: float = 8.0) -> subprocess.CompletedProcess:
        try:
            return subprocess.run(
                ["systemctl", "--user", *args],
                capture_output=True,
                text=True,
                timeout=timeout,
                check=False,
            )
        except (subprocess.TimeoutExpired, OSError) as exc:
            return subprocess.CompletedProcess(args, 1, "", str(exc))

    def is_active(self, service: str) -> bool:
        result = self._systemctl("is-active", service, timeout=4.0)
        return result.stdout.strip() == "active"

    def start(self, service: str) -> tuple[bool, str]:
        result = self._systemctl("start", service)
        return result.returncode == 0, (result.stderr or result.stdout).strip()

    def stop(self, service: str) -> tuple[bool, str]:
        result = self._systemctl("stop", service)
        return result.returncode == 0, (result.stderr or result.stdout).strip()

    def restart(self, service: str) -> tuple[bool, str]:
        result = self._systemctl("restart", service)
        return result.returncode == 0, (result.stderr or result.stdout).strip()

    def set_camera(self, on: bool) -> tuple[bool, str]:
        return self.start(self.webcam_service) if on else self.stop(self.webcam_service)

    def status(self) -> dict:
        screen = self.is_active(self.screen_service)
        webcam = self.is_active(self.webcam_service)
        pause = ""
        try:
            with open(SCREEN_STATE, encoding="utf-8") as handle:
                line = handle.read().strip()
            parts = dict(item.split("=", 1) for item in line.split() if "=" in item)
            if parts.get("state") == "paused":
                pause = parts.get("reason", "paused")
        except OSError:
            pass
        return {"screen": screen, "webcam": webcam, "screen_pause": pause}
