"""Procedurally generate a realistic terracotta pot (D 14.0cm outer / 13.0cm opening, V 0.9L).

Run headless:
    blender --background --python generate_pot.py
Produces:
    /mey/abyss/pots/pot.blender
"""

import math
import os

import bmesh
import bpy

OUT_PATH = "/mey/abyss/pots/pot.blender"
STL_PATH = "/mey/abyss/pots/pot.stl"

# ---------------------------------------------------------------------------
# 1. Clean scene
# ---------------------------------------------------------------------------
bpy.ops.object.select_all(action='DESELECT')
for obj in list(bpy.data.objects):
    if obj.type == 'MESH':
        obj.select_set(True)
if bpy.context.selected_objects:
    bpy.ops.object.delete()

# ---------------------------------------------------------------------------
# 2. Dimensions (meters) -- measured on the physical pot
# ---------------------------------------------------------------------------
wall_thick = 0.005       # 5 mm wall thickness == lip ring width seen from above
r_body_top = 0.057       # outer body top
overhang = 0.006         # lip base sits 6 mm past the body
lip_shift = wall_thick   # whole lip shifted outwards by one ring width
r_rim_bottom = r_body_top + overhang + lip_shift   # 6.8 cm lip outer bottom
r_top_rim = 0.070        # 14.0 cm outer top-rim diameter
r_lip_inner_bottom = r_body_top - wall_thick + lip_shift   # 5.7 cm lip inner bottom
r_base = 0.0375          # 7.5 cm outer base diameter
hole_radius = 0.0075     # 1.5 cm drainage hole diameter
h_bottom_thick = 0.008   # floor thickness

# The 9 cm / 2.4 cm figures were taken ALONG THE SURFACE (square laid on the
# slope), so they are the hypotenuse of the inscribed triangle. Resolve the
# vertical leg (height) of each conical section from its slant length.
body_slant = 0.090       # rim base -> bottom, along the surface (9 cm)
rim_slant = 0.024        # rim band height, along the surface (2.4 cm)

body_run = r_body_top - r_base
h_rim_bottom = math.sqrt(max(body_slant ** 2 - body_run ** 2, 0.0))
rim_run = r_top_rim - r_rim_bottom
rim_height = math.sqrt(max(rim_slant ** 2 - rim_run ** 2, 0.0))
h_total = h_rim_bottom + rim_height

# ---------------------------------------------------------------------------
# 3. 2D profile (X = radius, Z = height) as a CLOSED loop
# ---------------------------------------------------------------------------
profile_verts = [
    # Outer wall (bottom -> top)
    (hole_radius, 0.0),                 # outer bottom edge of drain hole
    (r_base, 0.0),                      # outer base
    (r_body_top, h_rim_bottom),         # outer body top
    (r_rim_bottom, h_rim_bottom),       # overhang step outwards
    (r_top_rim, h_total),               # outer rim top

    # Inner wall (top -> bottom)
    (r_top_rim - wall_thick, h_total),          # inner rim top
    (r_lip_inner_bottom, h_rim_bottom),         # inner rim bottom (lip base)
    (r_body_top - wall_thick, h_rim_bottom),    # inner body top
    (r_base - wall_thick, h_bottom_thick),      # inner base edge
    (hole_radius, h_bottom_thick),              # inner edge of drain hole

    # Close the loop back to the start (floor -> outer bottom)
    (hole_radius, 0.0),
]

# ---------------------------------------------------------------------------
# 4. Build mesh and spin the profile 360 degrees
# ---------------------------------------------------------------------------
mesh = bpy.data.meshes.new("TerracottaPotMesh")
pot_obj = bpy.data.objects.new("TerracottaPot", mesh)
bpy.context.collection.objects.link(pot_obj)

bm = bmesh.new()

bm_verts = [bm.verts.new((v[0], 0.0, v[1])) for v in profile_verts]

# Close the profile loop so the spun result is a watertight solid.
for i in range(len(bm_verts)):
    a = bm_verts[i]
    b = bm_verts[(i + 1) % len(bm_verts)]
    if a is not b:
        try:
            bm.edges.new((a, b))
        except ValueError:
            pass  # duplicate edge (shared hole-radius vertex)

bmesh.ops.spin(
    bm,
    geom=bm.edges[:] + bm.verts[:],
    angle=math.radians(360),
    steps=64,
    axis=(0, 0, 1),
    cent=(0, 0, 0),
)

# Weld the seam created by the full revolution and fix winding.
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bmesh.ops.dissolve_degenerate(bm, dist=1e-6, edges=bm.edges)

bm.to_mesh(mesh)
bm.free()
mesh.update()

# ---------------------------------------------------------------------------
# 5. Shading + bevel for soft, clay-like edges
# ---------------------------------------------------------------------------
bpy.context.view_layer.objects.active = pot_obj
bpy.ops.object.select_all(action='DESELECT')
pot_obj.select_set(True)

bpy.ops.object.shade_smooth()

# Auto-smooth API changed across 4.x versions; support both.
if hasattr(mesh, "use_auto_smooth"):
    mesh.use_auto_smooth = True
    mesh.auto_smooth_angle = math.radians(40.0)
elif hasattr(bpy.ops.object, "shade_auto_smooth"):
    bpy.ops.object.shade_auto_smooth(angle=math.radians(40.0))

bevel_mod = pot_obj.modifiers.new(name="Bevel", type='BEVEL')
bevel_mod.width = 0.0015
bevel_mod.segments = 3
bevel_mod.limit_method = 'ANGLE'
bevel_mod.angle_limit = math.radians(40.0)
bpy.ops.object.modifier_apply(modifier=bevel_mod.name)

# ---------------------------------------------------------------------------
# 6. Procedural terracotta shader
# ---------------------------------------------------------------------------
mat = bpy.data.materials.new(name="Terracotta_Mat")
mat.use_nodes = True
nodes = mat.node_tree.nodes
links = mat.node_tree.links
nodes.clear()

output_node = nodes.new('ShaderNodeOutputMaterial')
output_node.location = (600, 0)
principled_node = nodes.new('ShaderNodeBsdfPrincipled')
principled_node.location = (300, 0)

# Warm terracotta base color + matte finish for fired, unglazed clay.
principled_node.inputs['Base Color'].default_value = (0.76, 0.38, 0.24, 1.0)
principled_node.inputs['Roughness'].default_value = 0.78

# Fine clay grain -> bump.
noise_node = nodes.new('ShaderNodeTexNoise')
noise_node.location = (-400, -200)
noise_node.inputs['Scale'].default_value = 120.0
noise_node.inputs['Detail'].default_value = 4.0
noise_node.inputs['Roughness'].default_value = 0.55

bump_node = nodes.new('ShaderNodeBump')
bump_node.location = (100, -200)
bump_node.inputs['Strength'].default_value = 0.03

noise_out = 'Factor' if 'Factor' in noise_node.outputs else 'Fac'
links.new(noise_node.outputs[noise_out], bump_node.inputs['Height'])
links.new(bump_node.outputs['Normal'], principled_node.inputs['Normal'])

# Broad tonal variation so the clay does not read as flat plastic.
tone_noise = nodes.new('ShaderNodeTexNoise')
tone_noise.location = (-400, 200)
tone_noise.inputs['Scale'].default_value = 6.0
tone_noise.inputs['Detail'].default_value = 2.0

ramp = nodes.new('ShaderNodeValToRGB')
ramp.location = (-150, 200)
ramp.color_ramp.elements[0].position = 0.35
ramp.color_ramp.elements[0].color = (0.62, 0.30, 0.19, 1.0)
ramp.color_ramp.elements[1].position = 0.70
ramp.color_ramp.elements[1].color = (0.82, 0.44, 0.28, 1.0)

tone_out = 'Factor' if 'Factor' in tone_noise.outputs else 'Fac'
links.new(tone_noise.outputs[tone_out], ramp.inputs['Fac'])
links.new(ramp.outputs['Color'], principled_node.inputs['Base Color'])
links.new(principled_node.outputs['BSDF'], output_node.inputs['Surface'])

pot_obj.data.materials.append(mat)

# ---------------------------------------------------------------------------
# 7. Save
# ---------------------------------------------------------------------------
os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUT_PATH)

# ---------------------------------------------------------------------------
# 8. Export STL (binary) for 3D printing / slicers
# ---------------------------------------------------------------------------
bpy.ops.object.select_all(action='DESELECT')
pot_obj.select_set(True)
bpy.context.view_layer.objects.active = pot_obj

try:
    bpy.ops.wm.stl_export(filepath=STL_PATH, export_selected_objects=True)
except AttributeError:
    bpy.ops.export_mesh.stl(filepath=STL_PATH, use_selection=True)

print("[pot] vertices: %d  faces: %d" % (len(mesh.vertices), len(mesh.polygons)))
print("[pot] saved -> %s" % OUT_PATH)
print("[pot] exported -> %s" % STL_PATH)
