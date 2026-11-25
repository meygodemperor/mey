#!/usr/bin/env python3
"""Render the tray icons and the large eye from the vendored eye geometry.

Run from the tray/ directory:  python3 scripts/render_icons.py
Requires Inkscape (already used by the stage's workflow).
"""
import os
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "assets"))

SUN = ("M -2.573 -147.886 L -2.573 -147.886 C 0.954 -148.132 4.312 -146.347 6.079 -143.285 "
       "L 54.141 -60.039 L 118.217 50.944 C 121.776 57.108 117.328 64.812 110.21 64.812 "
       "L 14.087 64.812 L -114.066 64.812 C -121.184 64.812 -125.632 57.108 -122.074 50.944 "
       "L -74.012 -32.302 L -9.935 -143.285 C -8.398 -145.947 -5.639 -147.671 -2.573 -147.886 Z "
       "M -2.573 138.79 C -5.639 138.576 -8.398 136.851 -9.935 134.19 L -74.012 23.206 "
       "L -122.074 -60.039 C -125.632 -66.203 -121.184 -73.908 -114.066 -73.908 L 14.087 -73.908 "
       "L 110.21 -73.908 C 117.328 -73.908 121.776 -66.203 118.217 -60.039 L 54.141 50.944 "
       "L 6.079 134.19 C 4.312 137.251 0.954 139.037 -2.573 138.79 L -2.573 138.79 Z")

EYE = ("M -0.066 -58.766 C 13.122 -58.802 26.292 -58.363 30.082 -57.434 C 52.066 -52.046 "
       "73.311 -41.044 88.17 -27.349 C 98.908 -17.454 106.596 -10.176 107.801 -8.769 "
       "C 110.552 -5.555 111.692 -1.454 110.576 1.215 C 109.987 2.626 100.433 12.889 "
       "89.446 23.914 C 81.58 31.808 75.188 35.834 61.488 41.521 C 58.538 42.745 51.127 45.869 "
       "45.018 48.464 C 38.909 51.058 32.041 53.792 29.755 54.54 L 13.038 58.178 "
       "C 8.395 58.761 -2.889 58.963 -7.836 58.551 C -17.101 57.78 -28.898 55.328 -38.029 52.278 "
       "C -55.466 46.452 -70.666 38.605 -82.136 29.507 C -85.327 26.976 -98.546 14.731 "
       "-105.359 7.994 C -108.709 4.682 -110.624 1.345 -110.942 -1.737 C -111.221 -4.447 "
       "-110.621 -5.448 -106.419 -9.281 C -104.493 -11.039 -100.723 -15.15 -98.043 -18.417 "
       "C -89.881 -28.364 -87.019 -30.66 -72.945 -38.547 C -50.798 -50.959 -44.514 -53.718 "
       "-30.327 -57.257 C -26.462 -58.221 -13.254 -58.73 -0.066 -58.766 L -0.066 -58.766 Z")

# Square canvas around the tight 254.262 x 298.185 emblem.
VIEW = "-151.021 -153.641 298.185 298.185"


def svg(color: str, badge: bool, size: int) -> str:
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="{VIEW}">',
        f'<path d="{SUN}" fill="{color}"/>',
        f'<path d="{EYE}" fill="#ffffff"/>',
        '<circle cx="0" cy="0" r="49.352" fill="#030d07"/>',
    ]
    if badge:
        parts += [
            '<circle cx="96" cy="108" r="38" fill="#160d0c" stroke="#f2b705" stroke-width="6"/>',
            '<rect x="91" y="86" width="10" height="28" rx="5" fill="#ffffff"/>',
            '<circle cx="96" cy="124" r="5.5" fill="#ffffff"/>',
        ]
    parts.append("</svg>")
    return "\n".join(parts)


def icon_svg(color: str, badge: bool, size: int = 64) -> str:
    """The tray icon is a plain state-colour disc, not the eye mark."""
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 64 64">',
        f'<circle cx="32" cy="32" r="25" fill="{color}" stroke="#160d0c" stroke-width="2"/>',
    ]
    if badge:
        parts += [
            '<rect x="29.5" y="15" width="5" height="20" rx="2.5" fill="#160d0c"/>',
            '<circle cx="32" cy="43" r="3" fill="#160d0c"/>',
        ]
    parts.append("</svg>")
    return "\n".join(parts)


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    icons = {
        "meycrucifix-disc-offline": ("#ff0606", False),
        "meycrucifix-disc-connecting": ("#f2b705", False),
        "meycrucifix-disc-live": ("#ff6a00", False),
        "meycrucifix-disc-failing": ("#f2b705", True),
    }
    for name, (color, badge) in icons.items():
        path = os.path.join(OUT, name + ".svg")
        with open(path, "w") as handle:
            handle.write(icon_svg(color, badge, 64))
        subprocess.run(
            ["inkscape", "--export-type=png", "--export-filename=" + os.path.join(OUT, name + ".png"),
             "-w", "64", "-h", "64", path],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
    # The big mark in the settings window.
    path = os.path.join(OUT, "eye-large.svg")
    with open(path, "w") as handle:
        handle.write(svg("#ff6a00", False, 256))
    subprocess.run(
        ["inkscape", "--export-type=png", "--export-filename=" + os.path.join(OUT, "eye-large.png"),
         "-w", "256", "-h", "256", path],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    print("rendered", sorted(os.listdir(OUT)))


if __name__ == "__main__":
    main()
