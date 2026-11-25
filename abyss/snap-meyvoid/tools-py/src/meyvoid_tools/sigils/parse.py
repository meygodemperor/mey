"""Parse brand SVG masters with stdlib only.

Extracts surround / eye / pupil geometry, baking eye-layer translates
into absolute coords (same convention as MeyBuddy EYE_DX/DY and
MeyGOD core/src/sigil/paths.ts transforms).
"""
from __future__ import annotations

import re
import xml.etree.ElementTree as ET
from dataclasses import dataclass


@dataclass
class Pupil:
    cx: float
    cy: float
    r: float


@dataclass
class SigilData:
    brand: str
    view_box: str
    surround_d: str
    surround_fill: str
    eye_d: str
    pupil: Pupil
    surround2_d: str = ""  # mirrored second triangle (god hexagram)


def _local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def _parse_translate(transform: str) -> tuple[float, float]:
    m = re.search(r"translate\(\s*([-\d.]+)[,\s]+([-\d.]+)\s*\)", transform or "")
    if not m:
        return (0.0, 0.0)
    return (float(m.group(1)), float(m.group(2)))


def _fill_of(el: ET.Element) -> str:
    style = el.get("style") or ""
    m = re.search(r"fill\s*:\s*([^;]+)", style)
    if m:
        return m.group(1).strip().lower()
    return (el.get("fill") or "").strip().lower()


def _path_points(d: str) -> list[tuple[float, float]]:
    """Geometric points of a path: endpoints + arc endpoints (absolute).

    Control points are ignored (bbox may undershoot beziers slightly —
    fine for pupil centers, which are near-circular).
    """
    tokens = re.findall(r"[MmLlHhVvCcSsQqTtAaZz]|-?\d+(?:\.\d+)?(?:e-?\d+)?", d)
    pts: list[tuple[float, float]] = []
    cx = cy = 0.0
    sx = sy = 0.0
    i = 0

    # implicit command repetition counts
    counts = {"M": 2, "L": 2, "H": 1, "V": 1, "C": 6, "S": 4,
              "Q": 4, "T": 2, "A": 7}
    def is_cmd(tok: str) -> bool:
        return len(tok) == 1 and (tok.upper() in counts or tok in "Zz")

    cmd: str | None = None
    while i < len(tokens):
        t = tokens[i]
        if is_cmd(t):
            i += 1
            if t in "Zz":
                cx, cy = sx, sy
                cmd = None
                continue
            cmd = t
        if cmd is None:
            i += 1
            continue
        up = cmd.upper()
        rel = cmd.islower()
        n = counts[up]
        # first moveto pair is absolute-ish; subsequent pairs are lineto
        first = True
        while i < len(tokens) and not is_cmd(tokens[i]):
            if i + n > len(tokens):
                break
            vals = [float(tokens[i + k]) for k in range(n)]
            i += n
            if up == "H":
                cx = vals[0] + (cx if rel else 0.0)
            elif up == "V":
                cy = vals[0] + (cy if rel else 0.0)
            else:
                x, y = vals[-2], vals[-1]
                if up == "A":
                    pass  # endpoint is last pair
                if rel:
                    x += cx
                    y += cy
                cx, cy = x, y
            pts.append((cx, cy))
            if (up == "M" and first) or up == "M":
                sx, sy = cx, cy
            first = False
            if up == "M":
                # implicit lineto after first moveto pair
                cmd = "l" if rel else "L"
                up = cmd.upper()
                n = counts[up]
    return pts


def _bbox_center_radius(d: str) -> tuple[float, float, float]:
    pts = _path_points(d)
    if not pts:
        raise ValueError("empty path")
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys)
    return (round((minx + maxx) / 2, 3), round((miny + maxy) / 2, 3),
            round(min(maxx - minx, maxy - miny) / 2, 3))


DARK_FILLS = {"#030d07", "#0b0a02", "#000000", "#000"}


def _parse_matrix(transform: str) -> tuple[float, float, float, float, float, float] | None:
    m = re.search(
        r"matrix\(\s*([-\d.e]+)[,\s]+([-\d.e]+)[,\s]+([-\d.e]+)"
        r"[,\s]+([-\d.e]+)[,\s]+([-\d.e]+)[,\s]+([-\d.e]+)\s*\)",
        transform or "")
    if not m:
        return None
    return tuple(float(m.group(k)) for k in range(1, 7))  # type: ignore[return-value]


def ancestor_chain(el: ET.Element, root: ET.Element) -> list[str]:
    """Ancestor transform wrappers, outermost first (excludes el itself)."""
    parents: dict[int, ET.Element] = {}
    for parent in root.iter():
        for child in parent:
            parents[id(child)] = parent
    out: list[str] = []
    cur = parents.get(id(el))
    while cur is not None and cur is not root:
        tr = cur.get("transform")
        if tr:
            out.append(tr)
        cur = parents.get(id(cur))
    out.reverse()
    return out


def bake_point(chain: list[str], x: float, y: float) -> tuple[float, float]:
    """Apply translate/matrix wrappers outermost-first. Positions are sacred."""
    for tr in chain:
        m = _parse_matrix(tr)
        if m is not None:
            a, b, c, d, e, f = m
            x, y = a * x + c * y + e, b * x + d * y + f
        else:
            dx, dy = _parse_translate(tr)
            x, y = x + dx, y + dy
    return (round(x, 3), round(y, 3))


def bake_radius(chain: list[str], r: float) -> float:
    scale = 1.0
    for tr in chain:
        m = _parse_matrix(tr)
        if m is not None:
            a, _b, c, _d, _e, _f = m
            scale *= (a * a + c * c) ** 0.5
    return round(r * scale, 3)


def parse_master(svg_text: str, brand: str, view_box: str,
                 surround_fill: str) -> SigilData:
    root = ET.fromstring(svg_text)
    path_els = [el for el in root.iter() if _local(el.tag) == "path"]
    paths_by_id: dict[str, str] = {}
    for el in path_els:
        pid = el.get("id")
        d = el.get("d")
        if pid and d:
            paths_by_id[pid] = d

    # eye-layer translate: sum transforms of ancestors containing the eye
    # (eye-white in masters, eye in cleaned canonical bases).
    eye_dx, eye_dy = 0.0, 0.0
    for parent in root.iter():
        tr = parent.get("transform")
        if not tr:
            continue
        # check if this subtree contains the eye
        found = any(
            _local(el.tag) == "path" and el.get("id") in ("eye-white", "eye")
            for el in parent.iter()
        )
        if found:
            dx, dy = _parse_translate(tr)
            eye_dx += dx
            eye_dy += dy

    # pupil: circle when present (hero/buddy), else dark-filled path
    # (god path1, cult 3rd path).
    pupil_el = next(
        (el for el in root.iter() if _local(el.tag) == "circle"), None
    )
    if pupil_el is not None:
        pcx = float(pupil_el.get("cx", "0")) + eye_dx
        pcy = float(pupil_el.get("cy", "0")) + eye_dy
        pr = float(pupil_el.get("r", "0"))
        pupil = Pupil(cx=round(pcx, 3), cy=round(pcy, 3), r=round(pr, 3))
    else:
        dark = [el for el in path_els if _fill_of(el) in DARK_FILLS]
        if not dark:
            raise ValueError(f"{brand}: pupil not found (no circle/dark path)")
        d = dark[0].get("d", "")
        cx, cy, r = _bbox_center_radius(d)
        pupil = Pupil(cx=cx, cy=cy, r=r)

    # eye: eye-white (masters) / eye (canonical) / white-filled path.
    eye_d = paths_by_id.get("eye-white", "") or paths_by_id.get("eye", "")
    if not eye_d:
        whites = [el for el in path_els if _fill_of(el) in ("#ffffff", "#fff", "white")]
        if whites:
            whites.sort(key=lambda el: len(el.get("d", "")), reverse=True)
            eye_d = whites[0].get("d", "")
    if not eye_d:
        cands = [(k, v) for k, v in paths_by_id.items()
                 if k not in ("path2", "path3")]
        cands.sort(key=lambda kv: len(kv[1]), reverse=True)
        eye_d = cands[0][1] if cands else ""
    if not eye_d:
        raise ValueError(f"{brand}: eye path not found")

    # surround: canonical id first, then brand-specific master ids.
    surround_d = paths_by_id.get("surround", "")
    if not surround_d:
        if brand in ("hero", "buddy"):
            surround_d = paths_by_id.get("path2") or paths_by_id.get("path1", "")
        else:
            surround_d = paths_by_id.get("path2", "")
            if not surround_d:
                accent = surround_fill.lower()
                acc = [el for el in path_els if _fill_of(el) == accent]
                surround_d = acc[0].get("d", "") if acc else ""
            if not surround_d:
                surround_d = next(iter(paths_by_id.values()), "")
            if not surround_d and path_els:
                surround_d = path_els[0].get("d", "")
    # second surround (god bottom triangle): canonical or master id.
    surround2_d = paths_by_id.get("surround-bottom", "")
    if not surround2_d and brand == "god":
        surround2_d = paths_by_id.get("path3", "")
    if not surround_d:
        raise ValueError(f"{brand}: surround path not found")

    return SigilData(
        brand=brand,
        view_box=view_box,
        surround_d=surround_d,
        surround_fill=surround_fill,
        eye_d=eye_d,
        pupil=pupil,
        surround2_d=surround2_d,
    )
