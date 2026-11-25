"""Brand manifest — canonical SVG masters live in brand repos.

tools-py reads these sources; assets/sigils/base/ holds fallback copies.
Never edit masters here; edit the brand source, re-run generate.
"""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

# manifest.py parents: [sigils, meyvoid_tools, src, tools-py, meyvoid(umbrella)]
ROOT = Path(__file__).resolve().parents[4]


@dataclass(frozen=True)
class BrandSpec:
    brand: str
    upstream: str  # brand-repo master (provenance, never edited)
    view_box: str
    bg: str  # page bg color; pupil fill for .bg variant
    accent: str  # surround fill
    pupil_nobg: str = "none"


BRANDS: dict[str, BrandSpec] = {
    "god": BrandSpec(
        brand="god",
        upstream="meygod/landing/logo.svg",
        view_box="0 0 200.56923 236.85495",
        bg="#0d0303",
        accent="#ff0606",
    ),
    "cult": BrandSpec(
        brand="cult",
        upstream="meycult/assets/inkscape/logo.svg",
        view_box="0 0 200.56923 175.72475",
        bg="#0B0A02",
        accent="#FFE600",
    ),
    "hero": BrandSpec(
        brand="hero",
        upstream="meyhero/assets/inkscape/logo.svg",
        view_box="0 0 1024 1024",
        bg="#040e22",
        accent="#0066ff",
    ),
    "buddy": BrandSpec(
        brand="buddy",
        upstream="meybuddy/assets/inkscape/logo.svg",
        view_box="0 0 1024 1024",
        bg="#04120a",
        accent="#22e06a",
    ),
}


def base_path(brand: str) -> Path:
    """Canonical cleaned base (tools-py owned, 3 named layers)."""
    return ROOT / "tools-py/assets/sigils/base" / f"{brand}.svg"


def upstream_path(brand: str) -> Path:
    return ROOT / BRANDS[brand].upstream


def source_path(brand: str) -> Path:
    """Generator input: canonical base when present, else upstream master."""
    p = base_path(brand)
    if p.exists():
        return p
    return upstream_path(brand)
