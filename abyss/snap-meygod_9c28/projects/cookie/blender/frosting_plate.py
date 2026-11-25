#!/usr/bin/env python3
"""Circular cookie-frosting stencil builder (reusable).

Replicates meygod's sigil_frosting_plate as a circle: cylinder D=166mm x 1.6mm
(4 layers @0.4), shape + pupil cut out, eye left solid (bridged if island).

Eye-matched scale: whole logo uniformly scaled so eye/pupil == meygod baseline
(pupil d=40.65mm, eye w=91.44mm); surrounding shape keeps relative size.

Usage:
  python3 frosting_plate.py --logo-svg <logo_components.svg> --shape-id leaves \\
      --eye-id eye --name meybuddy --out-repo ~/workspace/meybuddy
  python3 frosting_plate.py --logo-svg <logo.svg> --shape-index 0 --eye-index 1 \\
      --cult-offset --name meycult --out-repo ~/workspace/meycult

Outputs (in out-repo):
  assets/inkscape/<name>_frosting_plate.svg   cut reference (black=plate, red=cut)
  assets/blender/<name>_frosting_plate.blend  printable model source
  assets/blender/stl/<name>_frosting_plate.stl
"""
import argparse, json, math, os, subprocess, sys

PX_PER_MM = 3.7795277
PLATE_R, PLATE_H = 83.0, 1.6
S_PLATE = 100.0 / 200.56923
MEY_EYE_W, MEY_PUPIL_D = 693.129, 308.169  # px, inkscape --query-all
PUPIL_R = MEY_PUPIL_D / PX_PER_MM * S_PLATE / 2
EYE_W_MM = MEY_EYE_W / PX_PER_MM * S_PLATE
BAND_H, RIM = 12.9, 1.0

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--logo-svg", required=True)
    ap.add_argument("--shape-id", default=None)
    ap.add_argument("--eye-id", default=None)
    ap.add_argument("--shape-index", type=int, default=None)
    ap.add_argument("--eye-index", type=int, default=None)
    ap.add_argument("--cult-offset", action="store_true",
                    help="apply meygod-style nested translates (cult logo.svg)")
    ap.add_argument("--fit-scale", type=float, default=None,
                    help="flat shrink factor instead of auto-fit (e.g. 0.96)")
    ap.add_argument("--name", required=True)
    ap.add_argument("--out-repo", required=True)
    a = ap.parse_args()

    from svgpathtools import svg2paths, Line
    from shapely.geometry import Polygon
    from shapely.ops import unary_union
    import svgwrite
    import re
    import xml.etree.ElementTree as ET

    paths, attrs = svg2paths(a.logo_svg)
    # accumulate translate() stacks per path element (svgpathtools drops transforms)
    NS = "{http://www.w3.org/2000/svg}"
    offsets = []
    def walk(el, tx, ty):
        t = el.get("transform", "")
        for m in re.finditer(r"translate\(\s*([-\d.]+)(?:[,\s]+([-\d.]+))?\s*\)", t):
            tx += float(m.group(1))
            ty += float(m.group(2) or 0.0)
        if el.tag in (NS + "path", NS + "circle", "path", "circle"):
            offsets.append((tx, ty))
        for ch in el:
            walk(ch, tx, ty)
    try:
        walk(ET.parse(a.logo_svg).getroot(), 0.0, 0.0)
        if len(offsets) != len(paths):
            offsets = [(0.0, 0.0)] * len(paths)
    except Exception as e:
        print(f"transform parse failed ({e}), assuming none")
        offsets = [(0.0, 0.0)] * len(paths)

    def pick(i, ident):
        if ident is not None:
            for idx, at in enumerate(attrs):
                if at.get("id") == ident:
                    return paths[idx], offsets[idx]
            sys.exit(f"id {ident} not found")
        return paths[i], offsets[i]

    def pts_of(path, dx=0.0, dy=0.0, n=10):
        # list of continuous subpath runs (split only on pen lifts)
        runs, cur, prev_end = [], [], None
        for seg in path:
            s = (seg.start.real + dx, seg.start.imag + dy)
            e = (seg.end.real + dx, seg.end.imag + dy)
            if prev_end is not None and math.hypot(s[0] - prev_end[0], s[1] - prev_end[1]) > 1e-6:
                if len(cur) > 2:
                    runs.append(cur)
                cur = []
            if not cur:
                cur.append(s)
            if isinstance(seg, Line):
                cur.append(e)
            else:
                for i in range(1, n + 1):
                    p = seg.point(i / n)
                    cur.append((p.real + dx, p.imag + dy))
            prev_end = e
        if len(cur) > 2:
            runs.append(cur)
        return runs

    shape_path, (sdx, sdy) = pick(a.shape_index, a.shape_id)
    eye_path, (edx, edy) = pick(a.eye_index, a.eye_id)
    shape_raw = pts_of(shape_path, sdx, sdy)
    eye_raw = pts_of(eye_path, edx, edy)
    # mm-based art (meygod/cult, incl. legacy --cult-offset) vs unitless (buddy/hero)
    ex_all = [p[0] for run in eye_raw for p in run]
    ew = max(ex_all) - min(ex_all)
    if a.cult_offset or ew > 600:  # same mm-based units as meygod eye (693px wide)
        k = S_PLATE
        print(f"[{a.name}] mm-based art, k={k:.6f}")
    else:
        r = MEY_EYE_W / ew
        k = r * S_PLATE / PX_PER_MM
        print(f"[{a.name}] eye-match ratio {r:.5f}, k={k:.6f} mm/unit")

    shape_mm = [[(x * k, -y * k) for x, y in run] for run in shape_raw]
    eye_run = max(eye_raw, key=len)
    eye_mm = [(x * k, -y * k) for x, y in eye_run]
    polys = []
    for part in shape_mm:
        p = Polygon(part)
        if not p.is_valid:
            p = p.buffer(0)
        if p.geom_type == "Polygon" and p.area > 0.5:
            polys.append(p)
        elif p.geom_type == "MultiPolygon":
            polys += [g for g in p.geoms if g.area > 0.5]
    print(f"[{a.name}] shape parts: {len(polys)}")

    union = unary_union(polys)
    # center on minimum bounding circle (minimal shrink to fit plate)
    from shapely import minimum_bounding_circle
    mbc = minimum_bounding_circle(union)
    r_enc = math.sqrt(mbc.area / math.pi)
    cc = mbc.centroid
    cx, cy = cc.x, cc.y
    polys = [Polygon([(x - cx, y - cy) for x, y in p.exterior.coords]) for p in polys]
    union = unary_union(polys)
    eye = [(x - cx, y - cy) for x, y in eye_mm]
    eb = (min(x for x, y in eye), min(y for x, y in eye),
          max(x for x, y in eye), max(y for x, y in eye))
    pcx, pcy = (eb[0] + eb[2]) / 2, (eb[1] + eb[3]) / 2
    pr = PUPIL_R
    sw, sh = union.bounds[2] - union.bounds[0], union.bounds[3] - union.bounds[1]
    print(f"[{a.name}] shape {sw:.1f}x{sh:.1f}mm, eye w={eb[2]-eb[0]:.2f} (target {EYE_W_MM:.2f}), "
          f"pupil c=({pcx:.1f},{pcy:.1f}) r={pr:.2f}, enc r={r_enc:.1f}")

    fit = a.fit_scale if a.fit_scale is not None else (
        (PLATE_R - RIM) / r_enc if r_enc > PLATE_R - RIM else 1.0)
    if fit != 1.0:
        polys = [Polygon([(x * fit, y * fit) for x, y in p.exterior.coords]) for p in polys]
        union = unary_union(polys)
        eye = [(x * fit, y * fit) for x, y in eye]
        pcx *= fit; pcy *= fit; pr *= fit
        print(f"[{a.name}] shrink fit={fit:.4f} (eye w now {(eb[2]-eb[0])*fit:.2f}, pupil d now {2*pr:.2f}mm)")
    else:
        print(f"[{a.name}] fits, clearance {PLATE_R-r_enc:.1f}mm")

    # cutter = shape, but eye flesh + side bridges stay standing (like original):
    # if pupil center lies inside the shape, the eye is enclosed -> keep eye+band
    from shapely.geometry import Point, box
    pupil = Polygon([(pcx + pr * math.cos(t), pcy + pr * math.sin(t))
                     for t in (i * 2 * math.pi / 96 for i in range(96))])
    eye_poly = Polygon(eye)
    if not eye_poly.is_valid:
        eye_poly = eye_poly.buffer(0)
    island = union.contains(Point(pcx, pcy))
    if island:
        xmin, ymin, xmax, ymax = union.bounds
        keep = eye_poly.union(box(xmin, pcy - BAND_H / 2, xmax, pcy + BAND_H / 2))
        cutters = union.difference(keep)
        print(f"[{a.name}] eye enclosed -> keeping eye + bridge band y {pcy-BAND_H/2:.1f}..{pcy+BAND_H/2:.1f}")
    else:
        cutters = union
        print(f"[{a.name}] eye outside shape, cutting full shape")
    if cutters.geom_type == "Polygon":
        cutters = [cutters]
    else:
        cutters = [g for g in cutters.geoms if g.area > 0.5]
    print(f"[{a.name}] cutter parts: {len(cutters)}")

    repo = os.path.expanduser(a.out_repo)
    ink = os.path.join(repo, "assets/inkscape")
    bld = os.path.join(repo, "assets/blender")
    stl = os.path.join(bld, "stl")
    os.makedirs(ink, exist_ok=True)
    os.makedirs(stl, exist_ok=True)

    svg_path = os.path.join(ink, f"{a.name}_frosting_plate.svg")
    dwg = svgwrite.Drawing(svg_path, size=(f"{2*PLATE_R}mm", f"{2*PLATE_R}mm"),
                           viewBox=f"{-PLATE_R} {-PLATE_R} {2*PLATE_R} {2*PLATE_R}")
    dwg.add(dwg.rect(insert=(-PLATE_R, -PLATE_R), size=(2 * PLATE_R, 2 * PLATE_R), fill="white"))
    dwg.add(dwg.circle(center=(0, 0), r=PLATE_R, fill="#000000"))
    for p in cutters:
        dwg.add(dwg.polygon([(x, -y) for x, y in p.exterior.coords], fill="#ff0606"))
    dwg.add(dwg.circle(center=(pcx, -pcy), r=pr, fill="#ff0606"))
    dwg.save()
    print(f"[{a.name}] svg -> {svg_path}")

    sidecar = {"plate_r_mm": PLATE_R, "plate_h_mm": PLATE_H,
               "parts": [[[x, y] for x, y in p.exterior.coords] for p in cutters],
               "pupil_c": [pcx, pcy], "pupil_r": pr, "bridges": [],
               "blend": os.path.join(bld, f"{a.name}_frosting_plate.blend"),
               "stl": os.path.join(stl, f"{a.name}_frosting_plate.stl")}
    js = "/tmp/frosting_sidecar.json"
    json.dump(sidecar, open(js, "w"))
    here = os.path.dirname(os.path.abspath(__file__))
    r = subprocess.run(["blender", "--background", "--python",
                        os.path.join(here, "frosting_build.py"), "--", js],
                       capture_output=True, text=True)
    print(r.stdout[-1500:])
    print(r.stderr[-500:], file=sys.stderr)
    if r.returncode != 0:
        sys.exit(f"blender failed ({r.returncode})")
    print(f"[{a.name}] blend -> {sidecar['blend']}\n[{a.name}] stl -> {sidecar['stl']}")

main()
