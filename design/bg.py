# 첫 화면 배경 — 형태 없이 색만으로 채운 그림 (Blender Cycles, 헤드리스)
# 실행: blender --background --python bg.py -- [해상도 %]
# 색마다 부드러운 빛 덩어리를 하나씩 두고, 좌표를 노이즈로 살짝 휘어 경계가 물처럼 섞이게 한다.
import sys
from pathlib import Path

import bpy

HERE = Path(__file__).parent
ARGV = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
SCALE = int(ARGV[0]) if ARGV else 100

BASE = "#070b1f"                       # 깊은 남색 — 바탕
BLOBS = [                              # (색, 중심 x, y, 반지름, 세기)
    ("#6a35e8", 0.55, 1.00, 1.30, 0.80),   # 포도 보라 — PODO, 상상
    ("#2450ff", -0.20, 0.25, 1.15, 0.82),  # 전기 파랑 — 기술
    ("#22d3b0", 1.45, -0.75, 1.40, 0.92),  # 민트 — SYNC
    ("#b3123a", -1.60, -0.30, 1.05, 0.88), # 크림슨 — 서강
    ("#ff9d4d", -1.00, -1.20, 0.95, 1.00), # 해 뜰 무렵의 주황 — 행복과 행운
]


def lin(hexcolor):
    def f(c):
        c /= 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    h = hexcolor.lstrip("#")
    return (*(f(int(h[i:i + 2], 16)) for i in (0, 2, 4)), 1.0)


bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
bpy.ops.mesh.primitive_plane_add(size=2)
plane = bpy.context.object
plane.scale = (1.6, 1.0, 1.0)
bpy.ops.object.transform_apply(scale=True)

m = bpy.data.materials.new("Colors")
try:
    m.use_nodes = True
except Exception:
    pass
nt = m.node_tree
nt.nodes.clear()
N = nt.nodes.new
out, emit, coord, noise, sub, scale, warp = (N(t) for t in (
    "ShaderNodeOutputMaterial", "ShaderNodeEmission", "ShaderNodeTexCoord", "ShaderNodeTexNoise",
    "ShaderNodeVectorMath", "ShaderNodeVectorMath", "ShaderNodeVectorMath"))
noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = 0.9, 0.0
sub.operation, scale.operation, warp.operation = "SUBTRACT", "SCALE", "ADD"
sub.inputs[1].default_value = (0.5, 0.5, 0.5)
scale.inputs["Scale"].default_value = 1.1
nt.links.new(coord.outputs["Object"], noise.inputs["Vector"])
nt.links.new(noise.outputs["Color"], sub.inputs[0])
nt.links.new(sub.outputs[0], scale.inputs[0])
nt.links.new(coord.outputs["Object"], warp.inputs[0])
nt.links.new(scale.outputs[0], warp.inputs[1])

color = None
for hexcolor, x, y, radius, power in BLOBS:
    dist, fall, mix = N("ShaderNodeVectorMath"), N("ShaderNodeMapRange"), N("ShaderNodeMix")
    dist.operation = "DISTANCE"
    dist.inputs[1].default_value = (x, y, 0.0)
    fall.interpolation_type = "SMOOTHERSTEP"
    fall.inputs["From Min"].default_value, fall.inputs["From Max"].default_value = 0.0, radius
    fall.inputs["To Min"].default_value, fall.inputs["To Max"].default_value = power, 0.0
    mix.data_type = "RGBA"
    nt.links.new(warp.outputs[0], dist.inputs[0])
    nt.links.new(dist.outputs["Value"], fall.inputs["Value"])
    nt.links.new(fall.outputs["Result"], mix.inputs[0])
    if color is None:
        mix.inputs[6].default_value = lin(BASE)
    else:
        nt.links.new(color, mix.inputs[6])
    mix.inputs[7].default_value = lin(hexcolor)
    color = mix.outputs[2]
nt.links.new(color, emit.inputs["Color"])
nt.links.new(emit.outputs[0], out.inputs["Surface"])
plane.data.materials.append(m)

cam = bpy.data.cameras.new("Cam")
cam.type, cam.ortho_scale = "ORTHO", 3.2
obj = bpy.data.objects.new("Cam", cam)
sc.collection.objects.link(obj)
obj.location = (0, 0, 5)
sc.camera = obj

sc.render.engine = "CYCLES"
sc.cycles.device, sc.cycles.samples, sc.cycles.use_denoising = "CPU", 16, False
sc.view_settings.view_transform = "Standard"
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1600, 1000, SCALE
sc.render.image_settings.file_format, sc.render.image_settings.color_depth = "PNG", "16"
sc.render.filepath = str(HERE / "renders" / ("bg.png" if SCALE == 100 else f"bg_{SCALE}.png"))
bpy.ops.render.render(write_still=True)
print("RENDERED", sc.render.filepath)
