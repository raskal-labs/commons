import bpy
import math
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "Atrium-Threshold-Living-A.jpg"

bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, color, metallic=0.0, roughness=0.8, emission=None):
    material = bpy.data.materials.new(name)
    material.diffuse_color = (*color, 1.0)
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1.0)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    if emission:
        shader.inputs["Emission Color"].default_value = (*emission, 1.0)
        shader.inputs["Emission Strength"].default_value = 2.0
    return material

STONE = mat("clean pale stone", (0.43, 0.47, 0.48), 0.0, 0.72)
STONE_DARK = mat("dark stone", (0.20, 0.24, 0.25), 0.0, 0.86)
SILVER = mat("brushed silver", (0.58, 0.72, 0.75), 0.82, 0.22)
WATER = mat("rill water", (0.03, 0.35, 0.47), 0.15, 0.12, (0.02, 0.18, 0.22))
GREEN = mat("foliage", (0.08, 0.27, 0.15), 0.0, 0.9)
BLOOM = mat("twilight bloom", (0.56, 0.20, 0.38), 0.0, 0.72)
PAVER = mat("stone paver", (0.34, 0.36, 0.34), 0.0, 0.94)
GUIDE = mat("guidestone silver", (0.40, 0.58, 0.61), 0.68, 0.28, (0.03, 0.12, 0.14))
GROUND = mat("dark ground", (0.035, 0.075, 0.05), 0.0, 1.0)

def cube(name, at, size, material, rz=0.0, bevel=0.0):
    # Godot is Y-up; Blender is Z-up. Keep the concept coordinates identical.
    blender_at = (at[0], -at[2], at[1])
    bpy.ops.mesh.primitive_cube_add(location=blender_at, rotation=(0, -rz, 0))
    obj = bpy.context.object
    obj.name = name
    obj.scale = (size[0] / 2, size[2] / 2, size[1] / 2)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(material)
    if bevel:
        modifier = obj.modifiers.new("soft edges", "BEVEL")
        modifier.width = bevel
        modifier.segments = 3
    return obj

def cylinder(name, at, radius, depth, material, vertices=20):
    blender_at = (at[0], -at[2], at[1])
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=blender_at)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material)
    bevel = obj.modifiers.new("soft edges", "BEVEL")
    bevel.width = 0.025
    bevel.segments = 2
    return obj

clear_width = 5.4
clear_height = 4.65
overall_width = 12.0
depth = 2.4
pier_x = clear_width / 2 + 1.05

cube("ground", (0, -0.07, 0), (24, 0.12, 20), GROUND)
for side, prefix in [(-1, "west"), (1, "east")]:
    cube(prefix + " plinth", (side*pier_x, .18, 0), (2, .36, depth+1.3), STONE_DARK, bevel=.08)
    cube(prefix + " pier", (side*pier_x, 2.65, 0), (1.35, 4.9, 1.35), STONE, bevel=.12)
    cube(prefix + " silver inset", (side*pier_x, 2.65, .69), (.42, 3.8, .035), SILVER, bevel=.015)
    beam_x = side * (clear_width*.25 + .72)
    cube(prefix + " canopy rib", (beam_x, clear_height+.62, 0),
         (clear_width*.58, .28, .42), SILVER, side*.13, .05)
    cube(prefix + " water rill", (side*(clear_width*.5+.35), .055, 0),
         (.42, .06, depth+3.2), WATER, bevel=.03)
    for z in (-1.45, 1.45):
        cylinder(prefix + " planting pocket", (side*(overall_width*.5-.65), .24, z), .7, .48, STONE_DARK)
        for offset in (-.28, 0, .3):
            cylinder(prefix + " leaf", (side*(overall_width*.5-.65)+offset, .62, z+offset*side),
                     .16, .72+abs(offset), GREEN, 8)
        cylinder(prefix + " bloom", (side*(overall_width*.5-.55), .86, z-.1), .12, .18, BLOOM, 9)

for row in range(-3, 4):
    for column in range(-2, 3):
        cube(f"paver {row} {column}", (column*.94, .025, row*.88), (.84, .05, .76), PAVER, bevel=.035)

guide_x = clear_width*.5+1.95
cylinder("guide base", (guide_x, .18, -1.55), .72, .36, STONE_DARK)
cylinder("seventeen sided guidestone", (guide_x, 1.36, -1.55), .48, 1.18, GUIDE, 17)

world = bpy.data.worlds.new("Atrium twilight")
bpy.context.scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.008, 0.015, 0.05, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = .24

def area(name, at, color, energy, size):
    data = bpy.data.lights.new(name, "AREA")
    data.color = color
    data.energy = energy
    data.shape = "DISK"
    data.size = size
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = (at[0], -at[2], at[1])
    obj.rotation_euler = (0, 0, 0)

area("cool sky", (0, 8, 1), (0.52, 0.67, 1.0), 1150, 8)
area("warm approach", (0, 4.5, 7), (1.0, 0.48, 0.25), 900, 5)
area("water glow", (0, 1, -3), (0.15, 0.75, 1.0), 650, 3)

bpy.ops.object.camera_add(location=(10.8, -14.6, 6.8))
camera = bpy.context.object
camera.data.lens = 48
camera.data.sensor_width = 36
direction = Vector((0, 0, 2.1)) - camera.location
camera.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
bpy.context.scene.camera = camera

scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE_NEXT"
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 92
scene.render.filepath = str(OUTPUT)
scene.render.film_transparent = False
scene.render.image_settings.color_mode = "RGB"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.render.engine = "BLENDER_EEVEE_NEXT"
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "Atrium-Threshold-Living-A.blend"), compress=True)
bpy.ops.render.render(write_still=True)
print(f"RENDERED {OUTPUT}")
