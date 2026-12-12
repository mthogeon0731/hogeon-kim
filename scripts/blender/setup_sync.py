"""Create a packed pair from the portfolio phone template or animate SYNC.blend."""
import argparse
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from setup_sequence import RES, animate, configure, fit_camera, phone_geometry

OUTPUT = Path(__file__).resolve().parents[2] / "public" / "sequences" / "sync"
SPACING = 0.086
COVERAGE = 0.746


def screen(phone, image_path):
    display = next(obj for obj in phone.children if obj.active_material
                   and obj.active_material.name.startswith("Screen"))
    material = display.active_material.copy()
    material.name = "Screen " + phone.name
    display.active_material = material
    nodes = material.node_tree.nodes
    texture = next(node for node in nodes if node.type == "TEX_IMAGE")
    texture.image = bpy.data.images.load(str(image_path))
    texture.image.pack()
    # Avoid washing out the chart under the studio lights.
    glass = next(node for node in nodes if node.type == "BSDF_PRINCIPLED")
    glass.inputs["Specular IOR Level"].default_value = 0.075
    glass.inputs["Emission Strength"].default_value = 0.95


def create_pair(scene, textures, destination):
    # Work only on the in-memory copy. Save to a new filename with packed screens.
    left = scene.objects["Phone"]
    left.name = "SYNC_Day"
    right = left.copy()
    right.name = "SYNC_Week"
    scene.collection.objects.link(right)
    for part in left.children:
        other = part.copy()
        other.data = part.data.copy()
        scene.collection.objects.link(other)
        other.parent = right
    left.location.x -= SPACING / 2
    right.location.x += SPACING / 2
    screen(left, textures / "app-reflection.png")
    screen(right, textures / "app-happiness.png")
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(destination), relative_remap=False)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--textures", type=Path, help="Build SYNC.blend from a single phone")
    parser.add_argument("--replace-copy", action="store_true")
    parser.add_argument("--res", type=int, default=RES)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    scene = bpy.context.scene
    source = Path(bpy.data.filepath).resolve()
    base = source.with_name("SYNC.blend")
    target = source.with_name("SYNC_scrollseq.blend")
    if not bpy.data.is_saved or source == target or "SEQ_Pivot" in scene.objects:
        raise ValueError("Start with the unanimated base scene")
    if target.exists() and (not args.replace_copy or target.samefile(source)):
        raise FileExistsError(target)
    bpy.context.preferences.filepaths.save_version = 0
    if args.textures:
        if base.exists():
            raise FileExistsError(base)
        create_pair(scene, args.textures, base)
    bpy.context.view_layer.update()
    phones = [phone_geometry(scene, name) for name in ("SYNC_Day", "SYNC_Week")]
    center = (phones[0][1] + phones[1][1]) / 2
    fit_camera(scene, phones[0][0], center, phones[0][3], COVERAGE, lens=135)
    # Separate local pivots share the same angles and timing, keeping both screens clear.
    for root, origin, axis, _ in phones:
        animate(scene, root, origin, axis)
    configure(scene, args.res, OUTPUT)
    bpy.ops.wm.save_as_mainfile(filepath=str(target), relative_remap=False)


if __name__ == "__main__":
    main()
