"""Click/chime sounds that can never wedge the UI thread.

Primary backend: fire-and-forget `aplay` subprocess per sound. No audio
stack is ever initialized inside our process, so a broken or busy audio
device (or a hostile SDL/ALSA/Pulse interaction) can at worst cost us a
chime, never first paint: a window that never paints looks "transparent".

Fallback: threaded SDL loading (xvfb/CI boxes without aplay). The Kivy
audio import stays on the main thread; only blocking loads go elsewhere.
"""

from __future__ import annotations

import os
import shutil
import subprocess
import threading

try:
    # Main thread only: resolves providers without touching any device.
    # Never do this import inside the loader thread (import lock vs the
    # UI thread deadlocks the app before first paint).
    from kivy.core.audio import SoundLoader as _SoundLoader
except Exception:
    _SoundLoader = None

BASE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "..", "sounds")

NAMES = ("tap", "capture", "check", "gameover", "yourmove")


class Sounds:
    def __init__(self) -> None:
        self._aplay = shutil.which("aplay")
        self._bank: dict[str, object] = {}
        self._ready = threading.Event()
        if os.environ.get("MEYCHESS_NO_AUDIO") == "1":
            self._ready.set()
            return
        if self._aplay is None:
            threading.Thread(target=self._load, daemon=True).start()
        else:
            self._ready.set()

    def _load(self) -> None:
        try:
            if _SoundLoader is None:
                return
            for name in NAMES:
                path = os.path.join(BASE, f"{name}.wav")
                if os.path.exists(path):
                    snd = _SoundLoader.load(path)
                    if snd is not None:
                        self._bank[name] = snd
        except Exception:
            pass
        finally:
            self._ready.set()

    def play(self, name: str) -> None:
        try:
            if self._aplay is not None:
                subprocess.Popen(
                    [self._aplay, "-q", os.path.join(BASE, f"{name}.wav")],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                )
                return
            if (snd := self._bank.get(name)) is not None:
                snd.stop()
                snd.play()
        except Exception:
            pass
