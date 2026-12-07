"""Preloaded click/chime sounds. Silent no-op if audio is unavailable.

Loading happens in a daemon thread: SDL audio init can block for a
long time on a broken/busy ALSA device, and that must never hang
the UI thread (a window that never paints looks "transparent").
"""

from __future__ import annotations

import os
import threading

try:
    # Main thread only: resolves providers without touching any device.
    # Never do this import inside the loader thread (import lock vs the
    # UI thread deadlocks the app before first paint).
    from kivy.core.audio import SoundLoader as _SoundLoader
except Exception:
    _SoundLoader = None

BASE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "..", "sounds")


class Sounds:
    def __init__(self) -> None:
        self._bank: dict[str, object] = {}
        self._ready = threading.Event()
        if os.environ.get("MEYCHESS_NO_AUDIO") == "1":
            self._ready.set()
            return
        threading.Thread(target=self._load, daemon=True).start()

    def _load(self) -> None:
        try:
            if _SoundLoader is None:
                return
            for name in ("tap", "capture", "check", "gameover", "yourmove"):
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
            if (snd := self._bank.get(name)) is not None:
                snd.stop()
                snd.play()
        except Exception:
            pass

    def play(self, name: str) -> None:
        try:
            if (snd := self._bank.get(name)) is not None:
                snd.stop()
                snd.play()
        except Exception:
            pass
