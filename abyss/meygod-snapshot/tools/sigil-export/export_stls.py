"""Export the 4 MeyGOD sigil pieces from sigil.blend to STL files.

Reusable exporter: opens a .blend, bakes modifiers/transforms, optionally
flips a piece for consistent print orientation, scales to print size, and
writes each piece as a watertight STL.

Usage:
  blender --background <sigil.blend> --python scripts/sigil-export/export_stls.py \
      -- --out=assets/blender/stl --scale=2000 --flip=TopStar

Args (after `--`):
  --out=PATH     output directory (default: assets/blender/stl)
  --scale=N      uniform scale factor (meters -> print units). 2000 => 40mm part
  --pieces=A,B   comma-separated object names (default: TopStar,BottomStar,Eye,Pupil)
  --flip=A[,B]   object(s) to rotate 180deg about the Z axis before export
                 (in-plane flip: keeps the printed face up like the other
                 pieces, and makes the part auto-orient consistently in the
                 slicer)
"""
import sys
import os
import bmesh
import bpy

# ---- parse args after `--` ----
raw = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def flag(name, default):
    a = next((x for x in raw if x.startswith(f"--{name}=")), None)
    return a[len(name) + 3 :] if a else default


OUT = flag("out", "assets/blender/stl")
SCALE = float(flag("scale", "2000"))
PIECES = [p.strip() for p in flag("pieces", "TopStar,BottomStar,Eye,Pupil").split(",")]
FLIP = [p.strip() for p in flag("flip", "TopStar").split(",")]


def select_only(ob):
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob


def apply_all(ob):
    # drop boolean modifiers with no target (leftover cutters), then apply the rest
    for m in list(ob.modifiers):
        if m.type == "BOOLEAN" and m.object is None:
            ob.modifiers.remove(m)
    while ob.modifiers:
        select_only(ob)
        try:
            bpy.ops.object.modifier_apply(modifier=ob.modifiers[0].name)
        except Exception as e:  # noqa: BLE001
            print(f"  [warn] could not apply {ob.modifiers[0].name}: {e}")
            ob.modifiers.remove(ob.modifiers[0])


def flip_about_z(ob):
    """Rotate the mesh 180deg about the Z axis: (x,y,z) -> (-x, -y, z).

    An in-plane flip: the part keeps its top face up (same as the other
    pieces) but auto-orients consistently in the slicer.
    """
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    for v in bm.verts:
        v.co.x = -v.co.x
        v.co.y = -v.co.y
    bm.to_mesh(me)
    bm.free()


def export_piece(name):
    src = bpy.data.objects.get(name)
    if src is None or src.type != "MESH":
        print(f"  [skip] no mesh named {name}")
        return
    ob = src.copy()
    ob.data = src.data.copy()
    bpy.context.collection.objects.link(ob)
    select_only(ob)
    apply_all(ob)
    bpy.ops.object.transform_apply(scale=True)  # bake 0.1 scale -> world meters
    if name in FLIP:
        flip_about_z(ob)
        print(f"  flipped {name} about Z")
    me = ob.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.scale(bm, vec=(SCALE, SCALE, SCALE), verts=bm.verts)
    bm.to_mesh(me)
    bm.free()
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, f"meygod-{name.lower()}.stl")
    select_only(ob)
    bpy.ops.export_mesh.stl(
        filepath=path, use_selection=True, global_scale=1.0, use_scene_unit=False
    )
    print(f"  OK {path}")


def main():
    for name in PIECES:
        export_piece(name)
    print("done")


main()
