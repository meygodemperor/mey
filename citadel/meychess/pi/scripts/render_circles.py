#!/usr/bin/env python3
"""Render backend-independent smooth circle assets (supsersampled + LANCZOS).

GL multisampling is silently ignored on some stacks (llvmpipe/xvfb/fbdev),
so circles drawn as vector Lines keep jagged steps there. These PNGs are
drawn big in PIL and downscaled, which bakes real anti-aliasing into the
alpha channel: smooth on every backend, screenshots included.

Assets (committed, like the piece PNGs):
  assets/icons/disc-256.png        white disc + soft warm-grey drop shadow
  assets/icons/disc-ring-256.png   white disc + orange ring + soft shadow
  assets/icons/track-128.png       dark track ring for the countdown circle
"""

from __future__ import annotations

import os

from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ICONS = os.path.normpath(os.path.join(HERE, "..", "assets", "icons"))

SUPER = 4  # draw 4x, downscale for smooth edges


def disc(size: int, ring: str | None) -> Image.Image:
    big = size * SUPER
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    # Soft offset shadow, down-right like the tile cut-outs.
    sh = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(sh)
    off = int(3 * SUPER)
    d.ellipse([off, off, big - 1, big - 1 - off], fill=(129, 111, 101, 140))
    sh = sh.filter(ImageFilter.GaussianBlur(int(2 * SUPER)))
    img = Image.alpha_composite(img, sh)
    # White disc.
    d = ImageDraw.Draw(img)
    pad = int(4 * SUPER)
    d.ellipse([pad, pad, big - 1 - pad, big - 1 - pad], fill=(255, 255, 255, 255))
    if ring is not None:
        d.ellipse(
            [pad, pad, big - 1 - pad, big - 1 - pad],
            outline=ring + (255,),
            width=int(5 * SUPER),
        )
    return img.resize((size, size), Image.LANCZOS)


def track_ring(size: int) -> Image.Image:
    """Dark static ring for the countdown track. Panel-hi on transparent.

    Geometry matches CountdownRing exactly: the widget draws its arc at
    r = size/2 - 5 with width 5, so the track ring is centered there too.
    """
    big = size * SUPER
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = (size / 2 - 5) * SUPER       # ring center radius in supersampled px
    w = 5 * SUPER                     # same stroke width as the arc
    cx = cy = big / 2
    # panel_hi #221b16
    d.ellipse(
        [cx - r, cy - r, cx + r, cy + r],
        outline=(34, 27, 22, 255),
        width=int(w),
    )
    return img.resize((size, size), Image.LANCZOS)


def hexrgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)


def main() -> None:
    os.makedirs(ICONS, exist_ok=True)
    disc(256, None).save(os.path.join(ICONS, "disc-256.png"))
    disc(256, hexrgb("#ff7a1a")).save(os.path.join(ICONS, "disc-ring-256.png"))
    track_ring(128).save(os.path.join(ICONS, "track-128.png"))
    print("wrote disc-256.png, disc-ring-256.png, track-128.png")


if __name__ == "__main__":
    raise SystemExit(main())
