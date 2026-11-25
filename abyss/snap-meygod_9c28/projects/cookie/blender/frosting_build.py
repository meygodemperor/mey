"""Blender half of frosting_plate.py — run headless with sidecar JSON argv.
Builds: cylinder D x H, boolean-cut shape parts + pupil, union bridge boxes.
Units: meters (scene default, like sigil_frosting_plate.blend).
"""
import json, math, sys

js = sys.argv[sys.argv.index("--") + 1]
d = json.load(open(js))
S = 0.001  # mm -> m
R, H = d["plate_r_mm"] * S, d["plate_h_mm"] * S

import bpy
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

def activate(ob):
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)

# base cylinder
bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=R, depth=H,
                                    location=(0, 0, H / 2))
base = bpy.context.active_object
base.name = "FrostingPlate"

def apply_bool(target, cutter, op):
    activate(target)
    m = target.modifiers.new("bool", "BOOLEAN")
    m.operation = op
    m.solver = "EXACT"
    m.object = cutter
    bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.data.objects.remove(cutter, do_unlink=True)

def curve_cutter(name, rings, z0=-0.002, z1=None):
    z1 = H + 0.002 if z1 is None else z1
    cu = bpy.data.curves.new(name, type="CURVE")
    cu.dimensions = "2D"
    for ring in rings:
        sp = cu.splines.new("POLY")
        xs = ring[:-1] if len(ring) > 1 and ring[0] == ring[-1] else ring
        sp.points.add(len(xs) - 1)
        for i, (x, y) in enumerate(xs):
            sp.points[i].co = (x * S, y * S, 0, 1)
        sp.use_cyclic_u = True
    ob = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(ob)
    ob.data.extrude = (z1 - z0)
    ob.location.z = z0
    activate(ob)
    bpy.ops.object.convert(target="MESH")
    return bpy.context.active_object

for i, ring in enumerate(d["parts"]):
    apply_bool(base, curve_cutter(f"shape_{i}", [ring]), "DIFFERENCE")

for b in d["bridges"]:
    w, h = (b["x1"] - b["x0"]) * S, (b["y1"] - b["y0"]) * S
    bpy.ops.mesh.primitive_cube_add(
        location=(((b["x0"] + b["x1"]) / 2 * S), ((b["y0"] + b["y1"]) / 2 * S), H / 2))
    box = bpy.context.active_object
    box.scale = (w / 2, h / 2, H / 2)
    bpy.ops.object.transform_apply(scale=True)
    apply_bool(base, box, "UNION")

pcx, pcy, pr = d["pupil_c"][0] * S, d["pupil_c"][1] * S, d["pupil_r"] * S
bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=pr, depth=H + 0.004,
                                    location=(pcx, pcy, H / 2))
apply_bool(base, bpy.context.active_object, "DIFFERENCE")

bpy.ops.wm.save_as_mainfile(filepath=d["blend"])
try:
    bpy.ops.export_mesh.stl(filepath=d["stl"], use_selection=False, global_scale=1000.0)
except Exception:
    import addon_utils
    addon_utils.enable("io_mesh_stl")
    bpy.ops.export_mesh.stl(filepath=d["stl"], use_selection=False, global_scale=1000.0)
print(f"STATS verts={len(base.data.vertices)} dims={[round(x*1000,1) for x in base.dimensions]}")
