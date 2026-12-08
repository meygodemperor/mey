#!/usr/bin/env python3
"""Generate the MeyChess PWA icons with Pillow: the sun disc + the knight,
in the appliance palette (ink base, accent-orange sun, white glyph).

Run with the appliance venv (it has Pillow):
    citadel/meychess/pi/.venv/bin/python citadel/meychess/app/scripts/gen_icons.py
"""

from __future__ import annotations

import os

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "public", "icons")
FONT = os.path.join(HERE, "..", "..", "pi", "fonts", "DejaVuSans.ttf")

BASE = "#12100f"
ACCENT = "#ff4400"
INK = "#1a0b0b"


def draw_icon(size: int, safe_zone: float = 1.0) -> Image.Image:
    img = Image.new("RGB", (size, size), BASE)
    d = ImageDraw.Draw(img)
    # The sun disc — appliance accent, centered in the safe zone.
    r = size * 0.31 * safe_zone
    cx = cy = size / 2
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=ACCENT)
    # The knight glyph, white on the sun.
    font = ImageFont.truetype(FONT, int(size * 0.42 * safe_zone))
    glyph = "\u265e"  # black knight ♞ — white ink on the orange disc
    bbox = d.textbbox((0, 0), glyph, font=font)
    w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
    d.text((cx - w / 2 - bbox[0], cy - h / 2 - bbox[1]), glyph, font=font, fill="#ffffff")
    return img


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    draw_icon(192).save(os.path.join(OUT, "icon-192.png"))
    draw_icon(512).save(os.path.join(OUT, "icon-512.png"))
    # Maskable: content inside the 80% safe zone, base fills the mask.
    draw_icon(512, safe_zone=0.8).save(os.path.join(OUT, "icon-maskable-512.png"))
    draw_icon(180).save(os.path.join(OUT, "apple-touch-icon.png"))
    # Favicon: ink ground, orange disc, ink glyph.
    fav = Image.new("RGB", (64, 64), ACCENT)
    d = ImageDraw.Draw(fav)
    font = ImageFont.truetype(FONT, 40)
    glyph = "\u265e"
    bbox = d.textbbox((0, 0), glyph, font=font)
    d.text((32 - (bbox[2] - bbox[0]) / 2 - bbox[0], 32 - (bbox[3] - bbox[1]) / 2 - bbox[1]),
           glyph, font=font, fill=INK)
    fav.save(os.path.join(OUT, "..", "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)])
    print("icons:", os.listdir(OUT))


if __name__ == "__main__":
    main()
