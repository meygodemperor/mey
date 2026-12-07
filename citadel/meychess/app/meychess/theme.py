"""Single source of style: palette, fonts, sizes for the 480x320 panel.

Screens read this module; nothing hardcodes a hex color or a pixel size.
Touch floor: 68 px targets (1 cm on the 3.5" panel), 12-16 px gaps,
40 px edge dead-zone.
"""

from __future__ import annotations

from .state import COLORS

# Canvas
W, H = 480, 320
EDGE_PAD = 40          # dead-zone near bezel edges
GAP = 12               # between adjacent targets
HEADER_H = 48          # status bar height
CONFIRM_H = 64         # confirm bar height

# Touch targets
TILE = 96              # piece picker cell (4 cols x 96 = 384 + gaps fits 480-2*40)
TILE_GAP = 14
FILE_BTN_W = 60        # 8 files x 60 = 480 edge-to-edge; use 2 rows instead
DEST_BTN = 72          # destination buttons
HERO_PIECE = 128       # reply screen piece art
HERO_FONT = 64         # reply SAN size
BODY_FONT = 22         # labels
BIG_FONT = 30          # buttons
SMALL_FONT = 16        # history strip

# Type
FONT_CHROME = "DejaVuSans"   # UI text (system or bundled TTF)
FONT_GLYPH = "DejaVuSans"    # chess glyphs U+2654-265F ship in DejaVu

import os as _os

ROOT = _os.path.normpath(
    _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "..", "..")
)
ASSETS = _os.path.join(ROOT, "assets")
FONTS = _os.path.join(ROOT, "fonts")


ACCENT = COLORS["accent"]


def piece_png(white: bool, kind: str, size: int) -> str:
    """Path to a rendered piece PNG. kind in KQRBNP."""
    return _os.path.join(ASSETS, "pieces", f"{'w' if white else 'b'}{kind}-{size}.png")


def icon_png(name: str, size: int = 48) -> str:
    return _os.path.join(ASSETS, "icons", f"{name}-{size}.png")
