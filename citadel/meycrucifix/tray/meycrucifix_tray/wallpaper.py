"""Transcend desktop wallpaper: our own DESKTOP-layer WebKit player.

Hidamari was the first backend, but its sandboxed WebKit keeps cookies in
memory: every player restart logged out, and its `webpage()` D-Bus argument
never reaches the player (it reads its URL from a config file on spawn).
This backend instead owns a tiny player process
(`meywallpaper_player.py`) directly:

* DESKTOP type hint, fullscreen on the primary monitor: the taskbar, top
  bar and icons render above it, and pointer events reach the page.
* Persistent WebsiteDataManager under ~/.config/meywallpaper: cookies live
  on disk, so killing the player never logs out. Log in once; game pauses,
  restarts and reboots keep working until the cookie itself expires.
* The player identifies itself with the `MeyWallpaper` UA token, so every
  page reserves the taskbar strip on its own — seat detours included.

The tray starts the player when the wallpaper is wanted and kills it
otherwise — fully gone when off, zero GPU while gaming. The site is the
same plain site everywhere: taps navigate, holds toggle.
"""
from __future__ import annotations

import os
import subprocess
import sys
import threading

WALLPAPER_URL = "https://meyavatar.meyempire.com/transcend"

HERE = os.path.dirname(os.path.abspath(__file__))
PLAYER_SCRIPT = os.path.join(HERE, "meywallpaper_player.py")
DATA_DIR = os.path.expanduser("~/.config/meywallpaper")
# Matches the player's own command line, but not a pkill carrying it.
SWEEP_PATTERN = "[m]eywallpaper_player.py"

# Desktop-icon providers, highest-traffic first. Their fullscreen window
# sits above a DESKTOP wallpaper and eats every click, so the tray parks
# whichever of these are enabled while the wallpaper is up.
ICON_EXTENSION_UUIDS = (
    "gtk4-ding@smedius.gitlab.com",
    "ding@rastersoft.com",
    "desktopicons-neo@darkdemon",
    "zorin-desktop-icons@zorinos.com",
)


class WallpaperController:
    """Owns the wallpaper player process. No display needed for tests."""

    def __init__(
        self,
        url: str = WALLPAPER_URL,
        run=None,
        popen=None,
        script_path: str = "",
        data_dir: str = "",
    ) -> None:
        self.url = url or WALLPAPER_URL
        self.script_path = script_path or PLAYER_SCRIPT
        self.data_dir = data_dir or DATA_DIR
        self._run = run or subprocess.run
        self._popen = popen or subprocess.Popen
        self._proc = None
        self._lock = threading.RLock()
        self._icons_hidden: list[str] = []

    # ---- lifecycle ----------------------------------------------------
    def is_running(self) -> bool:
        with self._lock:
            return self._proc is not None and self._proc.poll() is None

    def start(self, url: str = "") -> tuple[bool, str]:
        """Show the page, launching the player first if needed."""
        target = (url or self.url).strip() or WALLPAPER_URL
        with self._lock:
            if self._proc is not None and self._proc.poll() is None:
                if target != self.url:
                    self._reload_locked(target)
                return True, "already running"
            self._sweep_locked()
            try:
                os.makedirs(self.data_dir, exist_ok=True)
            except OSError as exc:
                return False, "cannot create wallpaper data dir: %s" % exc
            try:
                self._proc = self._popen(
                    [sys.executable, self.script_path, target, self.data_dir],
                    start_new_session=True,
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    stdin=subprocess.DEVNULL,
                )
            except OSError as exc:
                self._proc = None
                return False, str(exc)
            self.url = target
            self.hide_desktop_icons()
            return True, "wallpaper started"

    def stop(self) -> None:
        with self._lock:
            self._kill_locked()
            self.restore_desktop_icons()

    def pause(self) -> tuple[bool, str]:
        """Game pause: kill the player but keep the icons parked.

        Cookies persist on disk, so the next start resumes logged in.
        """
        with self._lock:
            self._kill_locked()
        return True, "wallpaper paused"

    def restart(self) -> tuple[bool, str]:
        """Relaunch the player on the same URL (fresh page, session kept).

        `start()` is idempotent and returns early when already running, so
        the tray's Restart button needs this force path to pick up a new
        site bundle.
        """
        with self._lock:
            url = self.url
            self._kill_locked()
            self.restore_desktop_icons()
        return self.start(url)

    def _kill_locked(self) -> None:
        proc, self._proc = self._proc, None
        if proc is not None:
            try:
                if proc.poll() is None:
                    proc.terminate()
                    try:
                        proc.wait(timeout=6)
                    except Exception:  # noqa: BLE001 - timeout or interrupt
                        try:
                            proc.kill()
                        except OSError:
                            pass
            except OSError:
                pass
        self._sweep_locked()

    def _reload_locked(self, target: str) -> None:
        """Point a live player at a new URL (fresh process, session kept)."""
        self.stop()
        self.start(target)

    def _sweep_locked(self) -> None:
        try:
            self._run(
                ["pkill", "-f", SWEEP_PATTERN],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        except Exception:  # noqa: BLE001 - pkill missing or nothing to kill
            pass

    # ---- desktop icons ------------------------------------------------
    def _extensions_cmd(self, *args: str):
        return self._run(
            ["gnome-extensions", *args],
            capture_output=True,
            text=True,
            timeout=10,
        )

    def hide_desktop_icons(self) -> None:
        """Park icon extensions so pointer events reach the wallpaper."""
        try:
            result = self._extensions_cmd("list", "--enabled")
        except Exception:  # noqa: BLE001 - no gnome-extensions here
            return
        if result.returncode != 0:
            return
        enabled = set((result.stdout or "").split())
        for uuid in ICON_EXTENSION_UUIDS:
            if uuid in enabled and uuid not in self._icons_hidden:
                try:
                    self._extensions_cmd("disable", uuid)
                except Exception:  # noqa: BLE001
                    continue
                self._icons_hidden.append(uuid)

    def restore_desktop_icons(self) -> None:
        """Bring back exactly the icon extensions the tray parked."""
        pending, self._icons_hidden = self._icons_hidden, []
        for uuid in pending:
            try:
                self._extensions_cmd("enable", uuid)
            except Exception:  # noqa: BLE001
                continue
