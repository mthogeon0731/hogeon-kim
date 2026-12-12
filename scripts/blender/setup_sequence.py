"""Run with Blender in background mode on the unmodified PODO source scene."""
import argparse
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

FRAME_COUNT = 90
ROT_START_DEG = -40
ROT_END_DEG = 40
RES = 1200
OUTPUT = Path(__file__).resolve().parents[2] / "public" / "sequences" / "podo"


def parse_args():
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", default="Phone", help="A member of the phone hierarchy")
    parser.add_argument("--fit", type=float, help="Frame height fraction for a new camera")
    parser.add_argument("--res", type=int, default=RES)
    parser.add_argument("--replace-copy", action="store_true")
    return parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])


def phone_geometry(scene, name):
    root = scene.objects[name]
    while root.parent:
        root = root.parent
    parts = [root, *root.children_recursive]
    if any(o.type not in {"MESH", "EMPTY"} for o in parts):
        raise ValueError("Expected a phone-only hierarchy")
    # This model was built lying flat, screen towards local +Z, top towards local +Y.
    world = root.matrix_world.copy()
    local = world.inverted()
    corners = [local @ o.matrix_world @ Vector(p) for o in parts if o.type == "MESH"
               for p in o.bound_box]
    low = Vector([min(values) for values in zip(*corners)])
    high = Vector([max(values) for values in zip(*corners)])
    axis = world.to_3x3() @ Vector((0, 1, 0))
    height = (high.y - low.y) * axis.length
    return root, world @ ((high + low) / 2), axis.normalized(), height


def animate(scene, root, center, axis):
    pivot = bpy.data.objects.new("SEQ_Pivot", None)
    scene.collection.objects.link(pivot)
    pivot.location = center
    pivot.empty_display_size = 0.02
    pivot.rotation_mode = "AXIS_ANGLE"
    bpy.context.view_layer.update()
    before = root.matrix_world.copy()
    root.parent = pivot
    root.matrix_parent_inverse = pivot.matrix_world.inverted()
    bpy.context.view_layer.update()
    if any(abs(a - b) > 1e-6 for ra, rb in zip(root.matrix_world, before) for a, b in zip(ra, rb)):
        raise RuntimeError("Parenting moved the handset")

    for frame, degrees in [(1, ROT_START_DEG), (FRAME_COUNT, ROT_END_DEG)]:
        pivot.rotation_axis_angle = (math.radians(degrees), *axis)
        pivot.keyframe_insert("rotation_axis_angle", index=0, frame=frame)
    action = pivot.animation_data.action
    for layer in action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for curve in bag.fcurves:
                    for key in curve.keyframe_points:
                        key.interpolation = "BEZIER"
                        key.handle_left_type = key.handle_right_type = "AUTO_CLAMPED"
                    curve.update()
    print("Pivot", tuple(center), "vertical axis", tuple(axis))


def fit_camera(scene, root, center, height, coverage, lens=88):
    if not 0 < coverage < 1:
        raise ValueError("--fit must be a fraction between 0 and 1")
    data = bpy.data.cameras.new("SEQ_Camera")
    camera = bpy.data.objects.new("SEQ_Camera", data)
    scene.collection.objects.link(camera)
    data.lens = lens
    data.clip_start = 0.01
    # Look down the screen normal, keeping the phone's long axis vertical.
    camera.rotation_euler = root.matrix_world.to_quaternion().to_euler()
    normal = root.matrix_world.to_quaternion() @ Vector((0, 0, 1))
    camera.location = center + normal * (height / coverage * data.lens / data.sensor_width)
    scene.camera = camera


def configure(scene, resolution, output=OUTPUT):
    scene.frame_start, scene.frame_end, scene.frame_step = 1, FRAME_COUNT, 1
    r = scene.render
    engines = r.bl_rna.properties["engine"].enum_items.keys()
    r.engine = next(key for key in engines if "EEVEE" in key)
    scene.eevee.taa_render_samples = 16
    r.resolution_x = r.resolution_y = resolution
    r.resolution_percentage = 100
    r.film_transparent = r.use_file_extension = True
    fmt = r.image_settings
    try:
        fmt.file_format = "WEBP"
        fmt.color_mode = "RGBA"
        fmt.quality = 80
    except (TypeError, ValueError):
        fmt.file_format = "PNG"
        fmt.color_mode = "RGBA"
    output.mkdir(parents=True, exist_ok=True)
    r.filepath = str(output / "####")
    scene.frame_set(1)
    print("Render", r.engine, fmt.file_format, fmt.color_mode, r.filepath)


def main():
    args = parse_args()
    scene = bpy.context.scene
    source = Path(bpy.data.filepath).resolve()
    if not bpy.data.is_saved or source.stem.endswith("_scrollseq") or "SEQ_Pivot" in scene.objects:
        raise ValueError("Open the original .blend, not an existing sequence")
    target = source.with_name(source.stem + "_scrollseq.blend")
    if target.exists() and (not args.replace_copy or target.samefile(source)):
        raise FileExistsError("Use --replace-copy only to regenerate the sequence copy")
    bpy.context.view_layer.update()
    root, center, axis, height = phone_geometry(scene, args.root)
    if args.fit is not None:
        fit_camera(scene, root, center, height, args.fit)
    animate(scene, root, center, axis)
    configure(scene, args.res)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(target), relative_remap=False)


if __name__ == "__main__":
    main()
