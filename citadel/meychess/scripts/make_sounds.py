#!/usr/bin/env python3
"""Generate the MeyChess WAV set with numpy. No downloads, no licenses.

tap.wav      12 ms soft click (press ack, every tap)
capture.wav  low thunk (a capture happened)
check.wav    bright alert (check given)
gameover.wav tiny major arpeggio (game over)
yourmove.wav soft blip (engine reply shown, human to move)
"""

from __future__ import annotations

import os

import numpy as np

RATE = 22050
DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "sounds")


def write(name: str, samples: np.ndarray) -> None:
    import wave

    os.makedirs(DST, exist_ok=True)
    pcm = (np.clip(samples, -1.0, 1.0) * 32767).astype(np.int16)
    with wave.open(os.path.join(DST, f"{name}.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(pcm.tobytes())
    print(f"{name}.wav {len(pcm) / RATE:.2f}s")


def tone(freq: float, dur: float, decay: float = 6.0, rate: int = RATE) -> np.ndarray:
    t = np.arange(int(dur * rate)) / rate
    return np.sin(2 * np.pi * freq * t) * np.exp(-decay * t)


def noise(dur: float, decay: float = 60.0, rate: int = RATE) -> np.ndarray:
    t = np.arange(int(dur * rate)) / rate
    rng = np.random.default_rng(7)
    return rng.standard_normal(len(t)) * np.exp(-decay * t) * 0.4


def main() -> None:
    write("tap", 0.5 * tone(2400, 0.03) + 0.5 * noise(0.03))
    write("capture", 0.7 * tone(180, 0.18, 9.0) + 0.3 * tone(90, 0.18, 9.0))
    write("check", 0.6 * tone(880, 0.25, 5.0) + 0.4 * tone(1320, 0.25, 5.0))
    seq = [523.25, 659.25, 783.99, 1046.5]
    arp = np.concatenate([tone(f, 0.16, 4.0) for f in seq])
    write("gameover", arp * 0.6)
    write("yourmove", 0.6 * tone(660, 0.12, 7.0))


if __name__ == "__main__":
    raise SystemExit(main() or 0)
