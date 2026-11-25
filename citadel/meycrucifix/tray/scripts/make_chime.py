#!/usr/bin/env python3
"""Generate the built-in chat chimes (mono 44.1 kHz WAV).

Run from the tray directory:  python3 scripts/make_chime.py
The tray's chat setting picks one of these by id, or a custom audio file.
"""
import math
import os
import struct
import wave

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets")

# notes: (frequency Hz, start s, amplitude); partials: relative harmonics.
CHIMES = {
    "soft": {
        "dur": 0.72,
        "decay": 0.20,
        "notes": [(1046.50, 0.00, 0.22), (1567.98, 0.12, 0.18)],
        "partials": [1.0, 0.22, 0.06],
    },
    "bell": {
        "dur": 1.05,
        "decay": 0.45,
        "notes": [(880.00, 0.00, 0.24)],
        "partials": [1.0, 0.35, 0.12, 0.05],
    },
    "marimba": {
        "dur": 0.55,
        "decay": 0.11,
        "notes": [(523.25, 0.00, 0.26), (783.99, 0.08, 0.20)],
        "partials": [1.0, 0.42, 0.16],
    },
    "blip": {
        "dur": 0.30,
        "decay": 0.09,
        "notes": [(1318.51, 0.00, 0.20), (1975.53, 0.06, 0.16)],
        "partials": [1.0, 0.12],
    },
}


def render(name: str, spec: dict) -> None:
    samples = []
    for i in range(int(SR * spec["dur"])):
        t = i / SR
        value = 0.0
        for freq, start, amp in spec["notes"]:
            if t < start:
                continue
            tt = t - start
            attack = min(1.0, tt / 0.006)
            env = math.exp(-tt / spec["decay"]) * attack
            value += amp * env * sum(
                weight * math.sin(2 * math.pi * freq * (index + 1) * tt)
                for index, weight in enumerate(spec["partials"])
            )
        if t > spec["dur"] - 0.06:
            value *= max(0.0, (spec["dur"] - t) / 0.06)
        samples.append(value)

    peak = max(abs(v) for v in samples) or 1.0
    scale = 0.78 / peak
    path = os.path.join(OUT, "chat-chime-%s.wav" % name)
    with wave.open(path, "wb") as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(SR)
        handle.writeframes(
            b"".join(struct.pack("<h", int(max(-1, min(1, v * scale)) * 32767)) for v in samples)
        )
    print("wrote", path, "%.2fs" % spec["dur"])


if __name__ == "__main__":
    for name, spec in CHIMES.items():
        render(name, spec)
