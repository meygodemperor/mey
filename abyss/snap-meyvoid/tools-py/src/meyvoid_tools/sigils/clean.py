"""Build canonical base SVGs: 3 named layers, solid eye, pupil on top.

Reads brand masters, writes tools-py/assets/sigils/base/<brand>.svg:

  <g id="layer-surround" inkscape:label="Sigil">  surround path(s)
  <g id="layer-eye" inkscape:label="Eye">        solid eye (holes dropped)
  <g id="layer-pupil" inkscape:label="Pupil">    pupil circle on top

Eye is SOLID (outer subpath only) so MeyEye renders with no hole when the
pupil roams; pupil sits above in document order. Ancestor transforms are
preserved as nested <g> wrappers. Never touches brand masters.
"""
from __future__ import annotations

import re
import xml.etree.ElementTree as ET

from .parse import (
    DARK_FILLS,
    SigilData,
    _bbox_center_radius,
    _fill_of,
    _local,
    _path_points,
    parse_master,
)

INKSCAPE_NS = "http://www.inkscape.org/namespaces/inkscape"

for _prefix, _uri in (("inkscape", INKSCAPE_NS),
                      ("", "http://www.w3.org/2000/svg")):
    try:
        ET.register_namespace(_prefix, _uri)
    except Exception:
        pass


def split_subpaths(d: str) -> list[str]:
    return [p for p in re.split(r"(?=[Mm])", d) if p.strip()]


def _shoelace(pts: list[tuple[float, float]]) -> float:
    a = 0.0
    n = len(pts)
    for i in range(n):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        a += x1 * y2 - x2 * y1
    return abs(a) / 2


def solid_eye(d: str) -> str:
    """Outer subpath only — drops evenodd holes so the eye is solid."""
    subs = split_subpaths(d)
    if len(subs) <= 1:
        return d
    scored = [(_shoelace(_path_points(s)), s) for s in subs]
    scored.sort(key=lambda t: t[0], reverse=True)
    return scored[0][1]


def _parent_map(root: ET.Element) -> dict[int, ET.Element]:
    parents: dict[int, ET.Element] = {}
    for parent in root.iter():
        for child in parent:
            parents[id(child)] = parent
    return parents


def _chain(el: ET.Element, parents: dict[int, ET.Element],
           root: ET.Element) -> list[str]:
    """Ancestor transform wrappers, outermost first (excludes el itself)."""
    out: list[str] = []
    cur = parents.get(id(el))
    while cur is not None and cur is not root:
        tr = cur.get("transform")
        if tr:
            out.append(tr)
        cur = parents.get(id(cur))
    out.reverse()
    return out


def _wrap(chain: list[str], inner: str) -> str:
    for tr in reversed(chain):
        inner = f'<g transform="{tr}">{inner}</g>'
    return inner


def clean_base(master_text: str, data: SigilData, brand: str,
               view_box: str, accent: str) -> str:
    root = ET.fromstring(master_text)
    parents = _parent_map(root)
    path_els = [el for el in root.iter() if _local(el.tag) == "path"]

    def by_id(pid: str) -> ET.Element | None:
        return next((el for el in path_els if el.get("id") == pid), None)

    # --- surround element(s) ---
    if brand == "god":
        surround_els = [e for e in (by_id("path2"), by_id("path3")) if e is not None]
    elif brand in ("hero", "buddy"):
        # NOTE: never `by_id(a) or by_id(b)` — childless ET Elements are falsy.
        el = by_id("path2")
        if el is None:
            el = by_id("path1")
        surround_els = [el] if el is not None else []
    else:  # cult: accent-filled path
        surround_els = [el for el in path_els
                        if _fill_of(el) == accent.lower()][:1]
    if not surround_els:
        raise ValueError(f"{brand}: surround not found")

    # --- eye element ---
    eye_el = by_id("eye-white")
    if eye_el is None:
        eye_el = by_id("eye")
    if eye_el is None:
        whites = [el for el in path_els
                  if _fill_of(el) in ("#ffffff", "#fff", "white")]
        whites.sort(key=lambda el: len(el.get("d", "")), reverse=True)
        eye_el = whites[0] if whites else None
    if eye_el is None:
        raise ValueError(f"{brand}: eye not found")

    # --- pupil element (circle or dark path) ---
    pupil_circle = next(
        (el for el in root.iter() if _local(el.tag) == "circle"), None)
    pupil_path = None
    if pupil_circle is None:
        dark = [el for el in path_els if _fill_of(el) in DARK_FILLS]
        if not dark:
            raise ValueError(f"{brand}: pupil not found")
        pupil_path = dark[0]

    surround_svg = "".join(
        _wrap(_chain(el, parents, root),
              f'<path id="surround{"-bottom" if i else ""}" '
              f'd="{el.get("d", "")}" fill="{accent}"/>')
        for i, el in enumerate(surround_els)
    )
    eye_svg = _wrap(
        _chain(eye_el, parents, root),
        f'<path id="eye" d="{solid_eye(eye_el.get("d", ""))}" fill="#ffffff"/>',
    )
    if pupil_circle is not None:
        pel = pupil_circle
        pupil_inner = (
            f'<circle id="pupil" cx="{pel.get("cx")}" cy="{pel.get("cy")}" '
            f'r="{pel.get("r")}" fill="{pel.get("fill") or "#030d07"}"/>'
        )
        pupil_svg = _wrap(_chain(pel, parents, root), pupil_inner)
    else:
        assert pupil_path is not None
        d = pupil_path.get("d", "")
        cx, cy, r = _bbox_center_radius(d)
        pupil_svg = _wrap(
            _chain(pupil_path, parents, root),
            f'<circle id="pupil" cx="{cx}" cy="{cy}" r="{r}" '
            f'fill="{_fill_of(pupil_path)}"/>',
        )

    return (
        f'<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<!-- MeyVoid canonical {brand} base — 3 named layers, solid eye, '
        f'pupil on top. Regenerate: meyvoid-tools sigils clean all write -->\n'
        f'<svg xmlns="http://www.w3.org/2000/svg" '
        f'xmlns:inkscape="{INKSCAPE_NS}" viewBox="{view_box}">\n'
        f'  <g id="layer-surround" inkscape:label="Sigil" '
        f'inkscape:groupmode="layer">{surround_svg}</g>\n'
        f'  <g id="layer-eye" inkscape:label="Eye" '
        f'inkscape:groupmode="layer">{eye_svg}</g>\n'
        f'  <g id="layer-pupil" inkscape:label="Pupil" '
        f'inkscape:groupmode="layer">{pupil_svg}</g>\n'
        f'</svg>\n'
    )


def clean_all(write: bool = False, brands: list[str] | None = None) -> dict[str, str]:
    """Returns {brand: svg}. Writes into assets/sigils/base/ if write."""
    from pathlib import Path

    from .manifest import BRANDS, upstream_path

    out: dict[str, str] = {}
    for brand, spec in BRANDS.items():
        if brands is not None and brand not in brands:
            continue
        master = upstream_path(brand).read_text()
        data = parse_master(master, brand, spec.view_box, spec.accent)
        svg = clean_base(master, data, brand, spec.view_box, spec.accent)
        out[brand] = svg
        if write:
            base_dir = Path(__file__).resolve().parent.parent.parent.parent
            dest = base_dir / "assets/sigils/base" / f"{brand}.svg"
            dest.write_text(svg)
            print(f"wrote {dest}")
    return out
