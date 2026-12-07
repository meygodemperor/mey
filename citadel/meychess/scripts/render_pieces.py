#!/usr/bin/env python3
"""Render vendored SVGs to exact-size PNGs (committed, Pi never parses SVG).

Pieces (cburnett, 45x45 viewBox): 48 / 64 / 96 / 128 / 256 px + @2x.
Icons (lucide, 24x24 viewBox): 32 / 48 px, recolored to #f2e9dc.
Needs: inkscape on PATH.
"""

from __future__ import annotations

import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC_PIECES = os.path.join(ROOT, "assets_src", "pieces")
SRC_ICONS = os.path.join(ROOT, "assets_src", "icons")
DST_PIECES = os.path.join(ROOT, "assets", "pieces")
DST_ICONS = os.path.join(ROOT, "assets", "icons")

PIECE_SIZES = (48, 64, 96, 128, 256)
ICON_SIZES = (32, 48)
ICON_FILL = "#f2e9dc"

PIECES = ("wK", "wQ", "wR", "wB", "wN", "wP", "bK", "bQ", "bR", "bB", "bN", "bP")
ICONS = ("undo-2", "flag", "plus", "chevron-left", "settings", "trophy")


def render(svg: str, png: str, size: int) -> None:
    os.makedirs(os.path.dirname(png), exist_ok=True)
    subprocess.run(
        [
            "inkscape", svg,
            "--export-type=png", f"--export-filename={png}",
            f"--export-width={size}", f"--export-height={size}",
        ],
        check=True, capture_output=True,
    )


def recolor_icon(src: str) -> str:
    """Lucide SVGs use stroke=currentColor; bake our chrome color in."""
    with open(src) as f:
        text = f.read()
    return text.replace("currentColor", ICON_FILL)


def main() -> int:
    n = 0
    for name in PIECES:
        src = os.path.join(SRC_PIECES, f"{name}.svg")
        for size in PIECE_SIZES:
            dst = os.path.join(DST_PIECES, f"{name}-{size}.png")
            render(src, dst, size)
            n += 1
            if size in (96, 128):
                dst2 = os.path.join(DST_PIECES, f"{name}-{size}@2x.png")
                render(src, dst2, size * 2)
                n += 1
    import tempfile

    for name in ICONS:
        src = os.path.join(SRC_ICONS, f"{name}.svg")
        with tempfile.NamedTemporaryFile("w", suffix=".svg", delete=False) as f:
            f.write(recolor_icon(src))
            tmp = f.name
        try:
            for size in ICON_SIZES:
                render(tmp, os.path.join(DST_ICONS, f"{name}-{size}.png"), size)
                n += 1
        finally:
            os.unlink(tmp)
    print(f"rendered {n} PNGs")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
