"""Preloaded click/chime sounds. Silent no-op if audio is unavailable."""

from __future__ import annotations

import os

BASE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "..", "sounds")


class Sounds:
    def __init__(self) -> None:
        self._bank: dict[str, object] = {}
        try:
            from kivy.core.audio import SoundLoader

            for name in ("tap", "capture", "check", "gameover", "yourmove"):
                path = os.path.join(BASE, f"{name}.wav")
                if os.path.exists(path):
                    snd = SoundLoader.load(path)
                    if snd is not None:
                        self._bank[name] = snd
        except Exception:
            self._bank = {}

    def play(self, name: str) -> None:
        try:
            if (snd := self._bank.get(name)) is not None:
                snd.stop()
                snd.play()
        except Exception:
            pass
