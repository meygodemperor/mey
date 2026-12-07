"""Sim harness + kiosk entry: `meychess [--simulate | --exact]`.

--simulate  scale the 480x320 UI so it is physically 89x59 mm on THIS
            display (reads this monitor's PPI via xrandr)
--exact     raw 480x320 window (pixel-crispness checks)
(no flag)   480x320 window (kiosk default)
"""

from __future__ import annotations

import os
import re
import subprocess
import sys

PI_W, PI_H = 480, 320
PI_DIAG_IN = 3.5
PI_PPI = (PI_W**2 + PI_H**2) ** 0.5 / PI_DIAG_IN  # ~= 165


def laptop_ppi() -> float | None:
    try:
        out = subprocess.run(
            ["xrandr"], capture_output=True, text=True, timeout=5
        ).stdout
    except Exception:
        return None
    # eDP connected primary 1920x1080+0+0 (...) 344mm x 193mm
    m = re.search(r"(\d+)x(\d+).*?(\d+)mm x (\d+)mm", out)
    if not m:
        return None
    px, _, wmm, _ = (float(v) for v in m.groups())
    if wmm <= 0:
        return None
    return px / (wmm / 25.4)


def main() -> None:
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    if mode == "--exact" or mode == "":
        w, h, density = PI_W, PI_H, 1.0
    else:  # --simulate
        ppi = laptop_ppi() or 141.0
        density = ppi / PI_PPI
        w, h = round(PI_W * density), round(PI_H * density)
        print(f"laptop PPI ~{ppi:.0f} -> window {w}x{h} (x{density:.2f})")

    os.environ["KIVY_WINDOW"] = "sdl2"
    os.environ["KIVY_METRICS_DENSITY"] = f"{density:.3f}"
    # Keep Kivy from eating our flags.
    os.environ["KIVY_NO_ARGS"] = "1"
    sys.argv = [sys.argv[0]]
    from kivy.core.window import Window

    Window.size = (w, h)

    from .app import main as run

    run()
