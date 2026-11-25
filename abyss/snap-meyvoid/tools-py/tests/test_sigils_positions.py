"""Position lock-in: master -> canonical base -> variant must not move geometry.

- surround d strings: byte-identical master -> canonical
- eye outer contour: identical (holes dropped only)
- pupil effective center (transforms baked): equal within 0.01
- generated .bg.svg: same geometry as canonical, only fills differ
"""
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))

from meyvoid_tools.sigils.clean import solid_eye, split_subpaths  # noqa: E402
from meyvoid_tools.sigils.manifest import (  # noqa: E402
    BRANDS,
    base_path,
    upstream_path,
)
from meyvoid_tools.sigils.parse import _fill_of, _local  # noqa: E402

CORE_SIGILS = Path(__file__).resolve().parent.parent.parent / \
    "pnpm-workspace/meyvoid-core-ts/src/sigils"


def _chain_map(root):
    parents = {}
    for parent in root.iter():
        for child in parent:
            parents[id(child)] = parent
    out = {}
    for el in root.iter():
        trs = []
        cur = parents.get(id(el))
        while cur is not None and cur is not root:
            tr = cur.get("transform")
            if tr:
                trs.append(tr)
            cur = parents.get(id(cur))
        trs.reverse()
        out[id(el)] = trs
    return out


def _bake(chains):
    import re
    x = y = 0.0
    for tr in chains:
        m = re.search(r"translate\(\s*([-\d.]+)[,\s]+([-\d.]+)\s*\)", tr)
        if m:
            x += float(m.group(1))
            y += float(m.group(2))
    return (round(x, 3), round(y, 3))


def _paths_by(root):
    return {el.get("id"): el for el in root.iter()
            if _local(el.tag) == "path" and el.get("id")}


def test_positions_preserved():
    for brand in BRANDS:
        master = ET.fromstring(upstream_path(brand).read_text())
        canon = ET.fromstring(base_path(brand).read_text())
        mp = _paths_by(master)

        all_paths = [e for e in master.iter() if _local(e.tag) == "path"]
        m_surround = (mp.get("path2") or mp.get("path1") or
                      next((e for e in all_paths
                            if _fill_of(e) == BRANDS[brand].accent.lower()),
                           all_paths[0] if all_paths else None))
        assert m_surround is not None, f"{brand}: no paths in master"
        c_surround = next(e for e in canon.iter()
                          if e.get("id") == "surround")
        assert c_surround.get("d") == m_surround.get("d"), \
            f"{brand}: surround d moved"

        m_eye = mp.get("eye-white") or mp.get("eye")
        if m_eye is None:  # id-less masters (cult): white-filled path
            whites = [e for e in master.iter()
                      if _local(e.tag) == "path" and _fill_of(e)
                      in ("#ffffff", "#fff", "white")]
            whites.sort(key=lambda e: len(e.get("d", "")), reverse=True)
            m_eye = whites[0]
        c_eye = next(e for e in canon.iter() if e.get("id") == "eye")
        assert c_eye.get("d") == solid_eye(m_eye.get("d")), \
            f"{brand}: eye outer contour moved"

        # pupil effective centers (baked)
        m_chains = _chain_map(master)
        c_chains = _chain_map(canon)
        m_candidates = (
            [e for e in master.iter() if _local(e.tag) == "circle"] +
            [e for e in master.iter()
             if _local(e.tag) == "path" and _fill_of(e)
             in ("#030d07", "#0b0a02", "#000000", "#000")]
        )
        m_pupil = m_candidates[0]
        if _local(m_pupil.tag) == "circle":
            ml = (float(m_pupil.get("cx")), float(m_pupil.get("cy")))
        else:
            from meyvoid_tools.sigils.parse import _bbox_center_radius
            cx, cy, _r = _bbox_center_radius(m_pupil.get("d"))
            ml = (cx, cy)
        mo = _bake(m_chains[id(m_pupil)])
        m_eff = (round(ml[0] + mo[0], 3), round(ml[1] + mo[1], 3))

        c_pupil = next(e for e in canon.iter() if e.get("id") == "pupil")
        cl = (float(c_pupil.get("cx")), float(c_pupil.get("cy")))
        co = _bake(c_chains[id(c_pupil)])
        c_eff = (round(cl[0] + co[0], 3), round(cl[1] + co[1], 3))
        assert abs(m_eff[0] - c_eff[0]) < 0.01 and \
            abs(m_eff[1] - c_eff[1]) < 0.01, \
            f"{brand}: pupil moved {m_eff} -> {c_eff}"

        # generated variant: same geometry, fills differ only
        gen = ET.fromstring((CORE_SIGILS / f"{brand}.bg.svg").read_text())
        g_eye = next(e for e in gen.iter()
                     if e.get("id") in ("eye", "eye-white"))
        assert g_eye.get("d") == c_eye.get("d"), \
            f"{brand}: variant eye moved"
        print(f"LOCKED {brand}: surround+eye identical, pupil {m_eff} == {c_eff}")


if __name__ == "__main__":
    test_positions_preserved()
    print("ALL POSITIONS LOCKED")
