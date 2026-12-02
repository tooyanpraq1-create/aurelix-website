"""
AURELIX demo imagery — procedural CGI renders (Blender 5.x / Cycles, CPU).

All imagery for the fictional AURELIX website is generated here from code: no stock photography,
no third-party assets. Run:

    /opt/bpyenv/bin/python scripts/render/render.py [--only name1,name2] [--samples 64] [--scale 1.0]

Outputs PNG files to scripts/render/out/.
"""
import math
import os
import random
import sys
import time

import bpy
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
os.makedirs(OUT, exist_ok=True)

ARGS = sys.argv[1:]


def arg(name, default=None):
    if name in ARGS:
        i = ARGS.index(name)
        return ARGS[i + 1]
    return default


ONLY = set(filter(None, (arg("--only", "") or "").split(",")))
SAMPLES = int(arg("--samples", "96"))
SCALE = float(arg("--scale", "1.0"))
SKIP_EXISTING = "--skip-existing" in ARGS

# ───────────────────────── scene helpers ─────────────────────────


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = SAMPLES
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.02
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.cycles.glossy_bounces = 4
    sc.cycles.transmission_bounces = 4
    sc.cycles.diffuse_bounces = 3
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.render.film_transparent = False
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_depth = "8"
    world = bpy.data.worlds.new("World")
    sc.world = world
    return sc


def set_world(color=(0.02, 0.022, 0.025), strength=1.0, gradient=None):
    world = bpy.context.scene.world
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = strength
    if gradient:
        # vertical sky gradient: gradient=[(pos,(r,g,b)),...]
        tc = nt.nodes.new("ShaderNodeTexCoord")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        mapr = nt.nodes.new("ShaderNodeMapRange")
        mapr.inputs["From Min"].default_value = -0.2
        mapr.inputs["From Max"].default_value = 0.6
        nt.links.new(tc.outputs["Generated"], sep.inputs[0])
        # use normalized direction z from Window/Generated is not ideal; use Normal-ish via Object? use "Generated" z
        nt.links.new(sep.outputs["Z"], mapr.inputs["Value"])
        nt.links.new(mapr.outputs["Result"], ramp.inputs["Fac"])
        els = ramp.color_ramp.elements
        els[0].position = gradient[0][0]
        els[0].color = (*gradient[0][1], 1)
        els[1].position = gradient[-1][0]
        els[1].color = (*gradient[-1][1], 1)
        for pos, col in gradient[1:-1]:
            e = els.new(pos)
            e.color = (*col, 1)
        nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    else:
        bg.inputs["Color"].default_value = (*color, 1)
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])


_mat_cache = {}


def mat(name, color=(0.8, 0.8, 0.8), metallic=0.0, rough=0.5, coat=0.0, aniso=0.0, emission=None, estrength=0.0,
        transmission=0.0, alpha=1.0, noise_rough=0.0, ior=1.45, speckle=None, scale_noise=40.0):
    key = name
    if key in _mat_cache:
        return _mat_cache[key]
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Coat Weight"].default_value = coat
    bsdf.inputs["Anisotropic"].default_value = aniso
    bsdf.inputs["IOR"].default_value = ior
    if transmission:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
    if emission:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1)
        bsdf.inputs["Emission Strength"].default_value = estrength
    if noise_rough:
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = scale_noise
        mr = nt.nodes.new("ShaderNodeMapRange")
        mr.inputs["To Min"].default_value = max(0.0, rough - noise_rough)
        mr.inputs["To Max"].default_value = min(1.0, rough + noise_rough)
        nt.links.new(noise.outputs["Fac"], mr.inputs["Value"])
        nt.links.new(mr.outputs["Result"], bsdf.inputs["Roughness"])
    if speckle:
        # granite / concrete speckle color variation
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = speckle[2]
        noise.inputs["Detail"].default_value = 12
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = (*speckle[0], 1)
        ramp.color_ramp.elements[1].color = (*speckle[1], 1)
        nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    _mat_cache[key] = m
    return m


def reset_mats():
    _mat_cache.clear()


def M():
    """Material library (created lazily per scene)."""
    return {
        "ral7035": mat("ral7035", (0.62, 0.64, 0.63), 0.0, 0.42, coat=0.15, noise_rough=0.05),
        "graphite_paint": mat("graphite_paint", (0.05, 0.055, 0.06), 0.0, 0.38, coat=0.25, noise_rough=0.05),
        "stainless": mat("stainless", (0.78, 0.78, 0.77), 1.0, 0.22, aniso=0.6, noise_rough=0.06, scale_noise=200),
        "alu": mat("alu", (0.86, 0.87, 0.88), 1.0, 0.28, aniso=0.4, noise_rough=0.05, scale_noise=300),
        "alu_anod": mat("alu_anod", (0.55, 0.57, 0.6), 1.0, 0.35, noise_rough=0.04),
        "steel": mat("steel", (0.56, 0.57, 0.58), 1.0, 0.3, aniso=0.3, noise_rough=0.06, scale_noise=250),
        "zinc": mat("zinc", (0.7, 0.74, 0.78), 1.0, 0.33, noise_rough=0.08, scale_noise=60),
        "black_plastic": mat("black_plastic", (0.015, 0.016, 0.018), 0.0, 0.45),
        "dark_grey": mat("dark_grey", (0.09, 0.095, 0.1), 0.0, 0.5),
        "mid_grey": mat("mid_grey", (0.28, 0.29, 0.3), 0.0, 0.5),
        "white_plastic": mat("white_plastic", (0.82, 0.83, 0.84), 0.0, 0.4),
        "rubber": mat("rubber", (0.02, 0.02, 0.022), 0.0, 0.75),
        "blue": mat("blue", (0.0, 0.16, 0.75), 0.0, 0.35, coat=0.3),
        "blue_led": mat("blue_led", (0.1, 0.35, 1.0), 0.0, 0.3, emission=(0.12, 0.42, 1.0), estrength=12),
        "green_led": mat("green_led", (0.1, 0.9, 0.3), 0.0, 0.3, emission=(0.1, 1.0, 0.3), estrength=8),
        "amber_led": mat("amber_led", (1.0, 0.5, 0.1), 0.0, 0.3, emission=(1.0, 0.45, 0.05), estrength=8),
        "red": mat("red", (0.6, 0.02, 0.02), 0.0, 0.3, coat=0.4),
        "yellow": mat("yellow", (0.85, 0.6, 0.02), 0.0, 0.4, coat=0.2),
        "orange_plate": mat("orange_plate", (0.75, 0.32, 0.05), 0.0, 0.55),
        "glass": mat("glass", (0.9, 0.95, 1.0), 0.0, 0.03, transmission=1.0, ior=1.5),
        "glass_tint": mat("glass_tint", (0.55, 0.7, 0.85), 0.0, 0.05, transmission=0.9, ior=1.5),
        "screen": mat("screen", (0.01, 0.02, 0.04), 0.0, 0.08, emission=(0.05, 0.2, 0.6), estrength=2.5),
        "floor_concrete": mat("floor_concrete", (0.36, 0.36, 0.35), 0.0, 0.32, noise_rough=0.18, speckle=((0.3, 0.3, 0.3), (0.45, 0.45, 0.44), 3.0), scale_noise=6),
        "floor_epoxy": mat("floor_epoxy", (0.12, 0.13, 0.14), 0.0, 0.14, noise_rough=0.08, scale_noise=4),
        "granite": mat("granite", (0.05, 0.05, 0.05), 0.0, 0.25, speckle=((0.02, 0.02, 0.02), (0.18, 0.18, 0.18), 220.0)),
        "wall": mat("wall", (0.16, 0.17, 0.18), 0.0, 0.75),
        "wall_white": mat("wall_white", (0.82, 0.83, 0.84), 0.0, 0.7),
        "light_panel": mat("light_panel", (1, 1, 1), 0.0, 0.5, emission=(1.0, 0.98, 0.95), estrength=7),
        "light_cool": mat("light_cool", (1, 1, 1), 0.0, 0.5, emission=(0.85, 0.92, 1.0), estrength=8),
        "copper": mat("copper", (0.9, 0.5, 0.3), 1.0, 0.25),
        "laminate": mat("laminate", (0.7, 0.72, 0.72), 0.0, 0.6),
        "safety_yellow": mat("safety_yellow", (0.9, 0.65, 0.02), 0.0, 0.5),
        "floor_line": mat("floor_line", (0.85, 0.85, 0.82), 0.0, 0.5),
        "spark": mat("spark", (1, 1, 1), 0.0, 0.5, emission=(0.75, 0.85, 1.0), estrength=60),
        "laser": mat("laser", (1, 1, 1), 0.0, 0.5, emission=(0.4, 0.6, 1.0), estrength=40),
        "wire_blue": mat("wire_blue", (0.1, 0.3, 1.0), 0.0, 0.4, emission=(0.15, 0.45, 1.0), estrength=6),
        "wire_white": mat("wire_white", (0.8, 0.85, 0.9), 0.0, 0.4, emission=(0.7, 0.8, 0.9), estrength=1.6),
        "facade": mat("facade", (0.18, 0.19, 0.2), 0.6, 0.35),
        "facade_light": mat("facade_light", (0.7, 0.71, 0.72), 0.5, 0.35),
        "warm_glass": mat("warm_glass", (1.0, 0.8, 0.55), 0.0, 0.2, emission=(1.0, 0.75, 0.45), estrength=1.6),
        "asphalt": mat("asphalt", (0.05, 0.05, 0.055), 0.0, 0.7, noise_rough=0.15, scale_noise=80),
        "brass": mat("brass", (0.85, 0.65, 0.35), 1.0, 0.3),
        "cable_grey": mat("cable_grey", (0.2, 0.21, 0.22), 0.0, 0.55),
        "cable_blue": mat("cable_blue", (0.05, 0.15, 0.5), 0.0, 0.5),
        "duct": mat("duct", (0.45, 0.46, 0.47), 0.0, 0.6),
    }


import bmesh


def _link(o):
    bpy.context.scene.collection.objects.link(o)
    return o


def _mesh_obj(name, bm, loc, rot, material):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    o.location = loc
    o.rotation_euler = rot
    me.materials.append(material)
    return _link(o)


def box(size, loc, material, bevel=0.0, rot=(0, 0, 0), name="box", segments=3):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= size[0]
        v.co.y *= size[1]
        v.co.z *= size[2]
    o = _mesh_obj(name, bm, loc, rot, material)
    if bevel > 0:
        mod = o.modifiers.new("bevel", "BEVEL")
        mod.width = min(bevel, min(size) * 0.45)
        mod.segments = segments
        mod.limit_method = "ANGLE"
        try:
            mod.harden_normals = True
        except Exception:
            pass
    return o


def cyl(radius, depth, loc, material, rot=(0, 0, 0), verts=48, bevel=0.0, name="cyl"):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=verts, radius1=radius, radius2=radius, depth=depth)
    bm.normal_update()
    for f in bm.faces:
        f.smooth = abs(f.normal.z) < 0.9
    o = _mesh_obj(name, bm, loc, rot, material)
    if bevel > 0:
        mod = o.modifiers.new("bevel", "BEVEL")
        mod.width = min(bevel, radius * 0.4, depth * 0.4)
        mod.segments = 2
        mod.limit_method = "ANGLE"
        try:
            mod.harden_normals = True
        except Exception:
            pass
    return o


def sphere(radius, loc, material, name="sph"):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=radius)
    for f in bm.faces:
        f.smooth = True
    return _mesh_obj(name, bm, loc, (0, 0, 0), material)


def smooth(o):
    pass


PENDING_CUTTERS = []


def boolean_cut(target, cutter):
    PENDING_CUTTERS.append(cutter)
    mod = target.modifiers.new("bool", "BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.object = cutter
    mod.solver = "EXACT"
    # move bevel after boolean
    cutter.hide_render = True
    cutter.hide_viewport = True
    return mod


def join(objs, name="group"):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = name
    return o


def parent_all(objs, empty_loc=(0, 0, 0), rot_z=0.0, loc=(0, 0, 0)):
    e = _link(bpy.data.objects.new("group", None))
    e.location = empty_loc
    objs = list(objs) + PENDING_CUTTERS
    PENDING_CUTTERS.clear()
    for o in objs:
        o.parent = e
    e.rotation_euler = (0, 0, rot_z)
    e.location = loc
    return e


def area_light(loc, target, size=2.0, energy=500, color=(1, 1, 1), size_y=None, shape="RECTANGLE"):
    data = bpy.data.lights.new("area", type="AREA")
    data.energy = energy
    data.color = color
    data.shape = shape
    data.size = size
    data.size_y = size_y if size_y else size
    o = bpy.data.objects.new("area", data)
    bpy.context.collection.objects.link(o)
    o.location = loc
    look_at(o, target)
    return o


def point_light(loc, energy=100, color=(1, 1, 1), radius=0.05):
    data = bpy.data.lights.new("pt", type="POINT")
    data.energy = energy
    data.color = color
    data.shadow_soft_size = radius
    o = bpy.data.objects.new("pt", data)
    bpy.context.collection.objects.link(o)
    o.location = loc
    return o


def sun(rot, energy=3.0, color=(1.0, 0.97, 0.92), angle=1.5):
    data = bpy.data.lights.new("sun", type="SUN")
    data.energy = energy
    data.color = color
    data.angle = math.radians(angle)
    o = bpy.data.objects.new("sun", data)
    bpy.context.collection.objects.link(o)
    o.rotation_euler = rot
    return o


def look_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def camera(loc, target, lens=50, shift_x=0.0, shift_y=0.0, dof=None, fstop=4.0):
    data = bpy.data.cameras.new("cam")
    data.lens = lens
    data.shift_x = shift_x
    data.shift_y = shift_y
    data.sensor_width = 36
    if dof:
        data.dof.use_dof = True
        data.dof.focus_distance = dof
        data.dof.aperture_fstop = fstop
    o = bpy.data.objects.new("cam", data)
    bpy.context.collection.objects.link(o)
    o.location = loc
    look_at(o, target)
    bpy.context.scene.camera = o
    return o


def studio(bg=(0.035, 0.038, 0.042), floor_mat=None, key=900, fill=250, rim=600, warm=False, light_bg=False):
    """Infinite sweep backdrop + three-point softbox lighting."""
    m = M()
    if floor_mat is None:
        floor_mat = mat("sweep", tuple(c * 0.55 for c in bg), 0.0, 0.42, noise_rough=0.08, scale_noise=3)
    # sweep: plane + curved back via bent plane (simple: big floor + back wall with large bevel)
    floor = box((30, 30, 0.02), (0, 0, -0.01), floor_mat, name="floor")
    back = box((30, 0.02, 20), (0, 6, 10), floor_mat, name="back")
    set_world(bg, 0.12 if not light_bg else 0.6)
    area_light((-2.2, -2.6, 3.0), (0, 0, 0.5), size=2.4, energy=key, color=(1.0, 0.98, 0.95))
    area_light((3.0, -2.0, 1.6), (0, 0, 0.5), size=3.0, energy=fill, color=(0.9, 0.95, 1.0))
    area_light((1.5, 3.0, 3.2), (0, 0, 0.8), size=1.6, energy=rim, color=(0.85, 0.9, 1.0))
    return floor


def exposure(v):
    bpy.context.scene.view_settings.exposure = v


def render(name, w=1600, h=1200):
    path = os.path.join(OUT, name + ".png")
    sc = bpy.context.scene
    sc.render.resolution_x = int(w * SCALE)
    sc.render.resolution_y = int(h * SCALE)
    sc.render.resolution_percentage = 100
    sc.render.filepath = path
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"[render] {name} {sc.render.resolution_x}x{sc.render.resolution_y} {time.time() - t:.1f}s", flush=True)


def want(name):
    if ONLY and name not in ONLY:
        return False
    if SKIP_EXISTING and os.path.exists(os.path.join(OUT, name + ".png")):
        return False
    return True


# ───────────────────────── product models ─────────────────────────


def model_wall_enclosure(m, w=0.6, d=0.25, h=0.8, body="ral7035", loc=(0, 0, 0), rot_z=0.0, sloped=False):
    x0, y0, z0 = loc
    objs = []
    b = box((w, d, h), (0, 0, h / 2), m[body], bevel=0.006, name="body")
    objs.append(b)
    if sloped:
        # sloped hygienic roof
        roof = box((w + 0.01, d + 0.03, 0.03), (0, -0.005, h + 0.012), m[body], bevel=0.004, rot=(math.radians(9), 0, 0))
        objs.append(roof)
    door = box((w - 0.012, 0.018, h - 0.012), (0, -d / 2 - 0.006, h / 2), m[body], bevel=0.005, name="door")
    objs.append(door)
    # gasket shadow gap
    gap = box((w - 0.004, 0.004, h - 0.004), (0, -d / 2 + 0.002, h / 2), m["black_plastic"])
    objs.append(gap)
    # handle + lock
    objs.append(box((0.022, 0.03, 0.12), (w / 2 - 0.05, -d / 2 - 0.028, h * 0.55), m["black_plastic"], bevel=0.006))
    objs.append(cyl(0.011, 0.02, (w / 2 - 0.05, -d / 2 - 0.04, h * 0.55 - 0.035), m["steel"], rot=(math.radians(90), 0, 0)))
    # hinges
    for zz in (0.15, h - 0.15):
        objs.append(cyl(0.012, 0.07, (-w / 2 + 0.006, -d / 2 - 0.012, zz), m["dark_grey"], bevel=0.002))
    # wall brackets
    for xx in (-w / 2 + 0.04, w / 2 - 0.04):
        for zz in (-0.02, h + 0.02):
            objs.append(box((0.04, 0.004, 0.05), (xx, d / 2 + 0.004, zz), m["dark_grey"], bevel=0.002))
    # gland plate
    objs.append(box((w * 0.7, d * 0.7, 0.01), (0, 0, -0.004), m["dark_grey"], bevel=0.002))
    # earth stud / rating plate
    objs.append(box((0.07, 0.002, 0.035), (-w / 2 + 0.08, -d / 2 - 0.016, h - 0.06), m["alu"], bevel=0.001))
    return parent_all(objs, rot_z=rot_z, loc=loc)


def model_floor_cabinet(m, w=1.2, d=0.5, h=2.0, loc=(0, 0, 0), rot_z=0.0, body="ral7035", doors=2, accent=True):
    objs = []
    plinth = 0.1
    objs.append(box((w, d - 0.02, plinth), (0, 0, plinth / 2), m["black_plastic"], bevel=0.004))
    objs.append(box((w, d, h - plinth), (0, 0, plinth + (h - plinth) / 2), m[body], bevel=0.008))
    dw = w / doors
    for i in range(doors):
        cx = -w / 2 + dw * (i + 0.5)
        objs.append(box((dw - 0.012, 0.02, h - plinth - 0.03), (cx, -d / 2 - 0.008, plinth + (h - plinth) / 2), m[body], bevel=0.005))
        # swing handle
        hx = cx + (dw / 2 - 0.06) * (1 if i % 2 == 0 else -1)
        objs.append(box((0.03, 0.04, 0.22), (hx, -d / 2 - 0.035, plinth + 1.0), m["black_plastic"], bevel=0.008))
        # louvres
        for k in range(6):
            objs.append(box((dw * 0.5, 0.006, 0.012), (cx, -d / 2 - 0.02, plinth + 0.12 + k * 0.03), m["dark_grey"], bevel=0.002))
            objs.append(box((dw * 0.5, 0.006, 0.012), (cx, -d / 2 - 0.02, h - 0.3 + k * 0.03), m["dark_grey"], bevel=0.002))
    if accent:
        # thin electric-blue status strip at the top edge (brand accent)
        objs.append(box((w - 0.08, 0.004, 0.012), (0, -d / 2 - 0.02, h - 0.05), m["blue_led"]))
    # roof
    objs.append(box((w + 0.01, d + 0.01, 0.025), (0, 0, h + 0.0125), m["dark_grey"], bevel=0.004))
    return parent_all(objs, rot_z=rot_z, loc=loc)


def din_components(m, x0, x1, z, depth_y, objs, kind="breakers"):
    """Row of DIN-rail components along x at height z, protruding toward -y from depth_y."""
    objs.append(box((x1 - x0, 0.008, 0.035), ((x0 + x1) / 2, depth_y - 0.004, z), m["zinc"]))
    x = x0 + 0.01
    rnd = random.Random(int(z * 1000))
    while x < x1 - 0.03:
        if kind == "breakers":
            wmod = 0.018 * rnd.choice([1, 1, 1, 2, 3])
            objs.append(box((wmod - 0.001, 0.07, 0.09), (x + wmod / 2, depth_y - 0.04, z), m["white_plastic"], bevel=0.002))
            objs.append(box((wmod * 0.5, 0.012, 0.02), (x + wmod / 2, depth_y - 0.08, z + 0.005), m["blue" if rnd.random() < 0.5 else "dark_grey"], bevel=0.001))
            x += wmod
        elif kind == "terminals":
            wmod = 0.0062
            colr = m["blue"] if rnd.random() < 0.12 else m["mid_grey"]
            objs.append(box((wmod - 0.0008, 0.05, 0.06), (x + wmod / 2, depth_y - 0.03, z), colr))
            x += wmod
        elif kind == "plc":
            wmod = rnd.choice([0.035, 0.035, 0.07])
            objs.append(box((wmod - 0.002, 0.08, 0.11), (x + wmod / 2, depth_y - 0.045, z), m["dark_grey"], bevel=0.003))
            for k in range(3):
                objs.append(box((0.004, 0.002, 0.004), (x + 0.008 + k * 0.006, depth_y - 0.086, z + 0.04), m["green_led" if rnd.random() < 0.7 else "amber_led"]))
            x += wmod
        else:
            break


def model_control_panel_open(m, w=0.8, d=0.3, h=1.0, loc=(0, 0, 0), rot_z=0.0, door_angle=105):
    objs = []
    t = 0.0015
    # open-front body: back, sides, top, bottom
    objs.append(box((w, t * 2, h), (0, d / 2, h / 2), m["ral7035"], bevel=0.002))
    objs.append(box((t * 2, d, h), (-w / 2, 0, h / 2), m["ral7035"], bevel=0.002))
    objs.append(box((t * 2, d, h), (w / 2, 0, h / 2), m["ral7035"], bevel=0.002))
    objs.append(box((w, d, t * 2), (0, 0, h), m["ral7035"], bevel=0.002))
    objs.append(box((w, d, t * 2), (0, 0, 0), m["ral7035"], bevel=0.002))
    # front frame lip
    for xx in (-w / 2 + 0.015, w / 2 - 0.015):
        objs.append(box((0.03, 0.02, h), (xx, -d / 2 + 0.01, h / 2), m["ral7035"], bevel=0.003))
    for zz in (0.015, h - 0.015):
        objs.append(box((w, 0.02, 0.03), (0, -d / 2 + 0.01, zz), m["ral7035"], bevel=0.003))
    # mounting plate
    py = d / 2 - 0.03
    objs.append(box((w - 0.08, 0.004, h - 0.08), (0, py, h / 2), m["zinc"], bevel=0.002))
    # wire ducts (horizontal + vertical)
    for zz in (h - 0.1, h * 0.62, h * 0.36, 0.1):
        objs.append(box((w - 0.12, 0.06, 0.04), (0, py - 0.032, zz), m["duct"], bevel=0.002))
    for xx in (-w / 2 + 0.07, w / 2 - 0.07):
        objs.append(box((0.04, 0.06, h - 0.2), (xx, py - 0.032, h / 2), m["duct"], bevel=0.002))
    # component rows
    din_components(m, -w / 2 + 0.1, w / 2 - 0.1, h * 0.79, py, objs, "plc")
    din_components(m, -w / 2 + 0.1, w / 2 - 0.1, h * 0.49, py, objs, "breakers")
    din_components(m, -w / 2 + 0.1, w / 2 - 0.1, h * 0.23, py, objs, "terminals")
    # power supply
    objs.append(box((0.09, 0.09, 0.12), (w / 2 - 0.16, py - 0.05, h * 0.79), m["alu_anod"], bevel=0.004))
    # door (rotated around left hinge)
    door_objs = []
    dw = w - 0.01
    door_objs.append(box((dw, 0.02, h - 0.01), (dw / 2, -0.01, h / 2), m["ral7035"], bevel=0.004))
    door_objs.append(box((dw - 0.06, 0.012, h - 0.07), (dw / 2, 0.012, h / 2), m["ral7035"], bevel=0.003))  # inner skin
    door_objs.append(box((0.2, 0.02, 0.26), (dw / 2, 0.026, h * 0.62), m["black_plastic"], bevel=0.004))  # doc pocket
    door_objs.append(box((0.022, 0.03, 0.12), (dw - 0.05, -0.03, h * 0.55), m["black_plastic"], bevel=0.006))
    hinge = parent_all(door_objs)
    hinge.location = (-w / 2, -d / 2 - 0.01, 0)
    hinge.rotation_euler = (0, 0, math.radians(-door_angle))
    objs.append(hinge)
    return parent_all(objs, rot_z=rot_z, loc=loc)


def model_mcc(m, sections=3, loc=(0, 0, 0), rot_z=0.0, w=0.6, d=0.6, h=2.2):
    objs = []
    for s in range(sections):
        cx = -sections * w / 2 + w * (s + 0.5)
        objs.append(box((w - 0.004, d, h - 0.1), (cx, 0, 0.1 + (h - 0.1) / 2), m["ral7035"], bevel=0.006))
        objs.append(box((w - 0.004, d - 0.02, 0.1), (cx, 0, 0.05), m["black_plastic"]))
        # top busbar compartment
        objs.append(box((w - 0.03, 0.015, 0.3), (cx, -d / 2 - 0.006, h - 0.2), m["ral7035"], bevel=0.004))
        # drawers
        z = 0.2
        rnd = random.Random(s * 7 + 3)
        while z < h - 0.45:
            dh = rnd.choice([0.2, 0.2, 0.3, 0.4])
            if z + dh > h - 0.4:
                dh = h - 0.4 - z
            objs.append(box((w - 0.03, 0.018, dh - 0.01), (cx, -d / 2 - 0.008, z + dh / 2), m["ral7035"], bevel=0.004))
            objs.append(box((0.05, 0.04, 0.05), (cx + w / 2 - 0.08, -d / 2 - 0.03, z + dh / 2), m["black_plastic"], bevel=0.008))  # rotary handle
            objs.append(box((0.012, 0.03, 0.06), (cx + w / 2 - 0.08, -d / 2 - 0.055, z + dh / 2), m["red"] if rnd.random() < 0.3 else m["dark_grey"], bevel=0.004))
            for k in range(2):
                objs.append(cyl(0.008, 0.012, (cx - w / 2 + 0.06 + k * 0.03, -d / 2 - 0.02, z + dh / 2 + 0.02), m["green_led" if k == 0 else "amber_led" if rnd.random() < 0.2 else "dark_grey"], rot=(math.radians(90), 0, 0), verts=24))
            objs.append(box((0.08, 0.002, 0.02), (cx - w / 2 + 0.08, -d / 2 - 0.018, z + dh / 2 - 0.025), m["white_plastic"]))  # label
            z += dh
        objs.append(box((w - 0.08, 0.004, 0.01), (cx, -d / 2 - 0.02, h - 0.03), m["blue_led"]))
    objs.append(box((sections * w + 0.01, d + 0.01, 0.025), (0, 0, h + 0.012), m["dark_grey"], bevel=0.004))
    return parent_all(objs, rot_z=rot_z, loc=loc)


def model_console(m, loc=(0, 0, 0), rot_z=0.0):
    objs = []
    objs.append(box((1.0, 0.7, 0.75), (0, 0, 0.375 + 0.08), m["graphite_paint"], bevel=0.01))
    objs.append(box((0.98, 0.68, 0.08), (0, 0, 0.04), m["black_plastic"]))
    # rear instrument housing
    objs.append(box((1.0, 0.3, 0.7), (0, 0.2, 0.83 + 0.35), m["graphite_paint"], bevel=0.01))
    # sloped operator desk from the front edge up to the housing
    tilt = math.atan2(0.16, 0.4)
    cy, cz = -0.15, 0.83 + 0.08
    objs.append(box((1.0, 0.44, 0.03), (0, cy, cz), m["graphite_paint"], bevel=0.006, rot=(tilt, 0, 0)))
    nrm = Vector((0, -math.sin(tilt), math.cos(tilt)))
    axis = Vector((0, math.cos(tilt), math.sin(tilt)))

    def on_desk(x, along, up=0.015):
        p = Vector((x, cy, cz)) + axis * along + nrm * up
        return (p.x, p.y, p.z)

    for i, mm in enumerate(["green_led", "red", "white_plastic", "blue"]):
        objs.append(cyl(0.02, 0.025, on_desk(-0.35 + i * 0.09, -0.06, 0.02), m[mm], rot=(tilt, 0, 0), verts=32, bevel=0.003))
        objs.append(cyl(0.026, 0.01, on_desk(-0.35 + i * 0.09, -0.06, 0.012), m["steel"], rot=(tilt, 0, 0), verts=32))
    objs.append(cyl(0.05, 0.012, on_desk(0.33, -0.04, 0.012), m["yellow"], rot=(tilt, 0, 0), verts=48))
    objs.append(cyl(0.032, 0.04, on_desk(0.33, -0.04, 0.035), m["red"], rot=(tilt, 0, 0), verts=48, bevel=0.01))
    for i in range(3):
        objs.append(cyl(0.018, 0.02, on_desk(0.02 + i * 0.07, 0.07, 0.015), m["black_plastic"], rot=(tilt, 0, 0), verts=32))
    # HMI screen on the housing front
    fy = 0.2 - 0.15
    objs.append(box((0.5, 0.02, 0.32), (-0.1, fy - 0.01, 1.25), m["black_plastic"], bevel=0.006))
    objs.append(box((0.46, 0.005, 0.28), (-0.1, fy - 0.021, 1.25), m["screen"]))
    for i in range(4):
        objs.append(box((0.08, 0.002, 0.05), (-0.27 + i * 0.1, fy - 0.025, 1.31), m["blue_led"]))
    objs.append(box((0.38, 0.002, 0.006), (-0.1, fy - 0.025, 1.2), m["wire_white"]))
    objs.append(box((0.3, 0.002, 0.006), (-0.14, fy - 0.025, 1.18), m["wire_blue"]))
    # stack light
    objs.append(cyl(0.02, 0.25, (0.4, 0.25, 1.65), m["alu"], verts=24))
    red_led = mat("red_led", (1, 0.1, 0.05), 0, 0.3, emission=(1, 0.08, 0.04), estrength=0.6)
    for i, mm in enumerate(["green_led", "amber_led", "red_led"]):
        objs.append(cyl(0.032, 0.06, (0.4, 0.25, 1.8 + i * 0.065), m[mm] if mm != "red_led" else red_led, verts=32))
    objs.append(box((0.9, 0.004, 0.012), (0, -0.351, 0.7), m["blue_led"]))
    return parent_all(objs, rot_z=rot_z, loc=loc)


def model_flange(m, loc=(0, 0, 0), rot=(0, 0, 0), r=0.12):
    base = cyl(r, 0.03, (0, 0, 0.015), m["alu"], verts=128, bevel=0.002)
    hub = cyl(r * 0.55, 0.05, (0, 0, 0.055), m["alu"], verts=128, bevel=0.002)
    bore = cyl(r * 0.3, 0.3, (0, 0, 0.05), m["alu"], verts=96)
    boolean_cut(base, bore)
    boolean_cut(hub, bore)
    cutters = []
    for i in range(8):
        a = i / 8 * 2 * math.pi
        c = cyl(0.009, 0.2, (math.cos(a) * r * 0.78, math.sin(a) * r * 0.78, 0.015), m["alu"], verts=32)
        boolean_cut(base, c)
        cutters.append(c)
    # chamfer groove ring
    ring = cyl(r * 0.62, 0.006, (0, 0, 0.0305), m["steel"], verts=128)
    e = parent_all([base, hub, ring])
    e.location = loc
    e.rotation_euler = rot
    return e


def model_bracket(m, loc=(0, 0, 0), rot=(0, 0, 0), material="zinc"):
    t = 0.004
    a = box((0.16, 0.1, t), (0, 0, t / 2), m[material], bevel=0.0015)
    b = box((0.16, t, 0.12), (0, 0.05 - t / 2, 0.06), m[material], bevel=0.0015)
    for xx in (-0.05, 0.05):
        c = cyl(0.007, 0.05, (xx, -0.015, 0), m[material], verts=32)
        boolean_cut(a, c)
        s = box((0.012, 0.05, 0.03), (xx, 0.05, 0.07), m[material])
        boolean_cut(b, s)
    e = parent_all([a, b])
    e.location = loc
    e.rotation_euler = rot
    return e


def model_shaft(m, loc=(0, 0, 0), rot=(0, 0, 0)):
    parts = []
    x = 0.0
    for r, L in [(0.012, 0.05), (0.016, 0.03), (0.02, 0.07), (0.028, 0.012), (0.02, 0.05), (0.014, 0.06)]:
        parts.append(cyl(r, L, (x + L / 2, 0, 0), m["steel"], rot=(0, math.radians(90), 0), verts=96, bevel=0.0008))
        x += L
    key = box((0.04, 0.006, 0.006), (0.03, 0, 0.012), m["steel"])
    boolean_cut(parts[0], key)
    coupling = cyl(0.03, 0.05, (x + 0.04, 0, 0), m["alu"], rot=(0, math.radians(90), 0), verts=96, bevel=0.002)
    for k in range(6):
        slot = box((0.003, 0.08, 0.08), (x + 0.025 + k * 0.006, 0, 0.012 if k % 2 == 0 else -0.012), m["alu"])
        boolean_cut(coupling, slot)
    parts.append(coupling)
    e = parent_all(parts)
    e.location = loc
    e.rotation_euler = rot
    return e


def model_conveyor(m, length=2.4, width=0.6, height=0.85, loc=(0, 0, 0), rot_z=0.0):
    objs = []
    for yy in (-width / 2, width / 2):
        objs.append(box((length, 0.04, 0.12), (0, yy, height - 0.06), m["alu_anod"], bevel=0.004))
        for xx in (-length / 2 + 0.1, 0, length / 2 - 0.1):
            objs.append(box((0.045, 0.045, height - 0.12), (xx, yy, (height - 0.12) / 2), m["alu_anod"], bevel=0.003))
            objs.append(cyl(0.03, 0.02, (xx, yy, 0.01), m["rubber"]))
    for xx in (-length / 2 + 0.1, length / 2 - 0.1):
        objs.append(box((0.04, width, 0.04), (xx, 0, 0.18), m["alu_anod"], bevel=0.003))
    objs.append(box((length - 0.1, width - 0.06, 0.012), (0, 0, height + 0.006), m["rubber"], bevel=0.003))
    for xx in (-length / 2 + 0.05, length / 2 - 0.05):
        objs.append(cyl(0.04, width - 0.05, (xx, 0, height - 0.035), m["steel"], rot=(math.radians(90), 0, 0)))
    # drive motor + gearbox (brand blue)
    objs.append(box((0.16, 0.16, 0.16), (length / 2 - 0.12, width / 2 + 0.12, height - 0.1), m["blue"], bevel=0.01))
    objs.append(cyl(0.07, 0.26, (length / 2 - 0.12, width / 2 + 0.33, height - 0.1), m["blue"], rot=(math.radians(90), 0, 0), bevel=0.006))
    # guide rails
    for yy in (-width / 2 + 0.02, width / 2 - 0.02):
        objs.append(box((length - 0.2, 0.012, 0.03), (0, yy, height + 0.06), m["steel"], bevel=0.002))
    # product boxes on belt
    for xx in (-0.7, 0.1, 0.8):
        objs.append(box((0.22, 0.2, 0.14), (xx, 0, height + 0.08), m["white_plastic"], bevel=0.006))
    return parent_all(objs, rot_z=rot_z, loc=loc)


def model_workstation(m, w=1.6, d=0.8, h=0.9, loc=(0, 0, 0), rot_z=0.0, with_cabinet=False):
    objs = []
    p = 0.045
    for xx in (-w / 2 + p / 2, w / 2 - p / 2):
        for yy in (-d / 2 + p / 2, d / 2 - p / 2):
            objs.append(box((p, p, h), (xx, yy, h / 2), m["alu_anod"], bevel=0.003))
        objs.append(box((p, p, 1.1), (xx, d / 2 - p / 2, h + 0.55), m["alu_anod"], bevel=0.003))
    objs.append(box((w, d, 0.04), (0, 0, h + 0.02), m["laminate"], bevel=0.004))
    objs.append(box((w, p, p), (0, d / 2 - p / 2, h + 1.08), m["alu_anod"], bevel=0.003))
    objs.append(box((w - 0.1, 0.3, 0.02), (0, d / 2 - 0.17, h + 0.72), m["alu_anod"], bevel=0.003))  # shelf
    objs.append(box((w - 0.2, 0.08, 0.03), (0, d / 2 - 0.12, h + 1.04), m["dark_grey"], bevel=0.004))  # light bar
    objs.append(box((w - 0.24, 0.06, 0.006), (0, d / 2 - 0.12, h + 1.022), m["light_cool"]))
    objs.append(box((0.45, d - 0.1, 0.55), (w / 2 - 0.3, 0, 0.35), m["graphite_paint"], bevel=0.006))  # drawers
    for k in range(4):
        objs.append(box((0.4, 0.01, 0.12), (w / 2 - 0.3, -d / 2 + 0.045, 0.14 + k * 0.135), m["graphite_paint"], bevel=0.003))
        objs.append(box((0.18, 0.02, 0.012), (w / 2 - 0.3, -d / 2 + 0.035, 0.18 + k * 0.135), m["alu"], bevel=0.002))
    objs.append(box((w - 0.1, 0.004, 0.01), (0, -d / 2 - 0.002, h + 0.035), m["blue_led"]))
    if with_cabinet:
        objs.append(model_wall_enclosure(m, 0.5, 0.2, 0.6, loc=(-0.3, 0, h + 0.04), rot_z=0.0))
    return parent_all(objs, rot_z=rot_z, loc=loc)


def model_skid(m, loc=(0, 0, 0), rot_z=0.0):
    objs = []
    L, W = 2.0, 1.1
    for yy in (-W / 2, W / 2):
        objs.append(box((L, 0.1, 0.16), (0, yy, 0.08), m["graphite_paint"], bevel=0.004))
    for xx in (-L / 2 + 0.05, -0.35, 0.35, L / 2 - 0.05):
        objs.append(box((0.08, W, 0.12), (xx, 0, 0.06), m["graphite_paint"], bevel=0.004))
    for xx in (-L / 2 + 0.2, L / 2 - 0.2):
        for yy in (-W / 2, W / 2):
            objs.append(cyl(0.035, 0.012, (xx, yy, 0.166), m["yellow"]))
            objs.append(box((0.06, 0.02, 0.08), (xx, yy + (0.06 if yy > 0 else -0.06), 0.2), m["yellow"], bevel=0.006))
    objs.append(box((L - 0.2, W - 0.1, 0.006), (0, 0, 0.163), m["steel"]))
    # mounted pump-like unit and small cabinet
    objs.append(cyl(0.2, 0.6, (-0.4, 0, 0.47), m["blue"], rot=(0, math.radians(90), 0), bevel=0.02))
    objs.append(box((0.3, 0.3, 0.3), (0.05, 0, 0.33), m["blue"], bevel=0.02))
    objs.append(model_wall_enclosure(m, 0.45, 0.2, 0.55, loc=(0.6, 0.2, 0.17), rot_z=0.0))
    return parent_all(objs, rot_z=rot_z, loc=loc)


def model_robot(m, loc=(0, 0, 0), rot_z=0.0, pose=(30, -35, 60, 0)):
    a0, a1, a2, a3 = [math.radians(x) for x in pose]
    objs = []
    objs.append(cyl(0.25, 0.12, (0, 0, 0.06), m["graphite_paint"], bevel=0.01))
    objs.append(cyl(0.2, 0.35, (0, 0, 0.29), m["white_plastic"], bevel=0.02))
    # shoulder
    sh = []
    sh.append(box((0.3, 0.28, 0.22), (0, 0, 0.0), m["white_plastic"], bevel=0.04))
    upper = []
    upper.append(box((0.16, 0.2, 0.75), (0, 0, 0.375), m["white_plastic"], bevel=0.05))
    upper.append(cyl(0.13, 0.26, (0, 0, 0.0), m["graphite_paint"], rot=(0, math.radians(90), 0), bevel=0.01))
    fore = []
    fore.append(box((0.13, 0.16, 0.65), (0, 0, 0.325), m["white_plastic"], bevel=0.04))
    fore.append(cyl(0.1, 0.22, (0, 0, 0.0), m["graphite_paint"], rot=(0, math.radians(90), 0), bevel=0.01))
    tool = []
    tool.append(cyl(0.05, 0.12, (0, 0, 0.06), m["graphite_paint"], bevel=0.005))
    tool.append(cyl(0.02, 0.22, (0, 0, 0.23), m["copper"]))
    tip = sphere(0.012, (0, 0, 0.35), m["spark"])
    tool.append(tip)
    e_tool = parent_all(tool)
    e_tool.location = (0, 0, 0.65)
    e_tool.rotation_euler = (a3 + math.radians(40), 0, 0)
    e_fore = parent_all(fore + [e_tool])
    e_fore.location = (0, 0, 0.75)
    e_fore.rotation_euler = (a2, 0, 0)
    e_upper = parent_all(upper + [e_fore])
    e_upper.location = (0, 0, 0.0)
    e_upper.rotation_euler = (a1, 0, 0)
    e_sh = parent_all(sh + [e_upper])
    e_sh.location = (0, 0, 0.55)
    e_sh.rotation_euler = (0, 0, a0)
    objs.append(e_sh)
    root = parent_all(objs, rot_z=rot_z, loc=loc)
    return root, tip


# ───────────────────────── factory environment ─────────────────────────


def hall(m, length=60, width=24, height=11, floor="floor_epoxy", skylights=True, lines=True, wall_mat="wall"):
    objs = []
    objs.append(box((width, length, 0.05), (0, length / 2 - 6, -0.025), m[floor], name="hallfloor"))
    objs.append(box((width, 0.3, height), (0, length - 6, height / 2), m[wall_mat]))
    objs.append(box((0.3, length, height), (-width / 2, length / 2 - 6, height / 2), m[wall_mat]))
    objs.append(box((0.3, length, height), (width / 2, length / 2 - 6, height / 2), m[wall_mat]))
    objs.append(box((width, length, 0.3), (0, length / 2 - 6, height + 0.15), m["dark_grey"]))
    objs.append(box((width, 0.3, height), (0, -6.5, height / 2), m[wall_mat]))
    # columns + trusses
    for k in range(0, int(length / 8) + 1):
        y = -2 + k * 8
        for x in (-width / 2 + 1.2, width / 2 - 1.2):
            objs.append(box((0.4, 0.4, height), (x, y, height / 2), m["graphite_paint"], bevel=0.01))
            objs.append(box((0.42, 0.42, 1.2), (x, y, 0.6), m["safety_yellow"], bevel=0.01))
        objs.append(box((width - 2, 0.25, 0.7), (0, y, height - 0.6), m["graphite_paint"]))
    # crane rail
    for x in (-width / 2 + 1.6, width / 2 - 1.6):
        objs.append(box((0.3, length, 0.4), (x, length / 2 - 6, height - 2.2), m["graphite_paint"]))
    objs.append(box((width - 3, 0.6, 0.6), (0, 18, height - 2.0), m["safety_yellow"], bevel=0.02))
    if skylights:
        for k in range(0, int(length / 8)):
            y = 2 + k * 8
            objs.append(box((width * 0.55, 2.4, 0.05), (0, y, height - 0.01), m["light_panel"]))
    # high-bay lights
    for k in range(0, int(length / 8)):
        y = 2 + k * 8
        for x in (-width / 4, width / 4):
            objs.append(box((1.4, 0.4, 0.06), (x, y + 2, height - 1.5), m["light_cool"]))
    if lines:
        for x in (-3.2, 3.2):
            objs.append(box((0.12, length, 0.004), (x, length / 2 - 6, 0.002), m["floor_line"]))
    return objs


def blue_strip_wall(m, y0, y1, x, z=3.0):
    return box((0.04, y1 - y0, 0.05), (x, (y0 + y1) / 2, z), m["blue_led"])


# ───────────────────────── renders: products ─────────────────────────


def studio_product(name, build, cam_loc, target, lens=70, w=1400, h=1050, bg=(0.045, 0.048, 0.052), key=800, fill=220, rim=700):
    if not want(name):
        return
    sc = reset()
    reset_mats()
    m = M()
    random.seed(7)
    studio(bg=bg, key=key, fill=fill, rim=rim)
    build(m)
    camera(cam_loc, target, lens=lens)
    render(name, w, h)


def build_products():
    studio_product("p-wall-enclosure", lambda m: model_wall_enclosure(m, rot_z=math.radians(-12)), (1.3, -2.1, 1.05), (0, 0, 0.4), 62)
    studio_product("p-stainless-enclosure", lambda m: model_wall_enclosure(m, 0.5, 0.25, 0.7, body="stainless", rot_z=math.radians(12), sloped=True), (-1.1, -2.0, 1.0), (0, 0, 0.36), 62)
    studio_product("p-floor-cabinet", lambda m: model_floor_cabinet(m, rot_z=math.radians(-8)), (2.6, -4.2, 1.7), (0, 0, 1.0), 50)
    studio_product("p-control-panel", lambda m: model_control_panel_open(m, rot_z=math.radians(-12)), (0.7, -2.2, 1.05), (0.05, 0, 0.5), 50)
    studio_product("p-mcc", lambda m: model_mcc(m, rot_z=math.radians(-6)), (2.8, -4.6, 1.6), (0, 0, 1.05), 45)
    studio_product("p-operator-console", lambda m: model_console(m, rot_z=math.radians(8)), (-1.6, -2.6, 1.7), (0, 0, 0.95), 50)
    studio_product("p-flange", lambda m: model_flange(m, rot=(math.radians(0), 0, 0)), (0.32, -0.42, 0.36), (0, 0, 0.03), 80, bg=(0.06, 0.063, 0.068))
    studio_product("p-bracket", lambda m: model_bracket(m, rot=(0, 0, math.radians(-30))), (0.32, -0.42, 0.3), (0, 0, 0.05), 80, bg=(0.06, 0.063, 0.068))
    studio_product("p-shaft", lambda m: model_shaft(m, loc=(-0.15, 0, 0.03), rot=(0, 0, math.radians(-20))), (0.25, -0.55, 0.3), (0, 0, 0.03), 80, bg=(0.06, 0.063, 0.068))
    studio_product("p-conveyor", lambda m: model_conveyor(m, rot_z=math.radians(8)), (2.6, -3.6, 2.0), (0, 0, 0.7), 45)
    studio_product("p-workstation", lambda m: model_workstation(m, rot_z=math.radians(6), with_cabinet=True), (-2.0, -3.2, 1.9), (0, 0, 1.0), 45)
    studio_product("p-skid", lambda m: model_skid(m, rot_z=math.radians(10)), (2.6, -3.4, 2.1), (0, 0, 0.4), 45)


def build_categories():
    def enclosures(m):
        model_floor_cabinet(m, 0.8, 0.4, 1.8, loc=(0.5, 0.3, 0), rot_z=math.radians(15))
        model_wall_enclosure(m, 0.6, 0.25, 0.8, loc=(-0.45, -0.2, 0), rot_z=math.radians(20))
        model_wall_enclosure(m, 0.4, 0.2, 0.5, body="stainless", loc=(-0.05, -0.7, 0), rot_z=math.radians(10), sloped=True)
    studio_product("c-enclosures", enclosures, (1.2, -4.2, 1.5), (0.0, 0, 0.7), 45, w=1600, h=1000)

    def panels(m):
        model_control_panel_open(m, loc=(0.35, 0.2, 0), rot_z=math.radians(-10), door_angle=110)
        model_console(m, loc=(-0.9, -0.3, 0), rot_z=math.radians(-28))
    studio_product("c-control-panels", panels, (0.2, -3.8, 1.6), (-0.2, 0, 0.75), 42, w=1600, h=1000)

    def comps(m):
        model_flange(m, loc=(-0.12, 0.05, 0))
        model_bracket(m, loc=(0.18, 0.02, 0), rot=(0, 0, math.radians(-35)))
        model_shaft(m, loc=(-0.2, -0.22, 0.03), rot=(0, 0, math.radians(-8)))
    studio_product("c-components", comps, (0.25, -0.85, 0.55), (0.0, -0.05, 0.03), 60, w=1600, h=1000, bg=(0.06, 0.063, 0.068))

    def equip(m):
        model_conveyor(m, loc=(0.4, 0.6, 0), rot_z=math.radians(10))
        model_workstation(m, loc=(-1.1, -0.6, 0), rot_z=math.radians(-15))
    studio_product("c-equipment", equip, (1.6, -5.0, 2.4), (-0.2, 0, 0.7), 40, w=1600, h=1000)


# ───────────────────────── renders: scenes ─────────────────────────


def scene_hall_hero():
    names = ["s-hero-hall", "s-hall-aisle"]
    if not any(want(n) for n in names):
        return
    sc = reset()
    reset_mats()
    m = M()
    random.seed(3)
    set_world((0.02, 0.022, 0.026), 0.3)
    hall(m)
    # assembled cabinets along the left side, conveyor line on the right
    for k in range(7):
        model_floor_cabinet(m, 1.2, 0.5, 2.0, loc=(-6.5, 1 + k * 3.2, 0), rot_z=math.radians(90))
        model_floor_cabinet(m, 0.8, 0.5, 2.0, loc=(-6.5, 2.3 + k * 3.2, 0), rot_z=math.radians(90))
    for k in range(4):
        model_conveyor(m, 3.0, 0.7, 0.85, loc=(5.2, 2 + k * 3.1, 0), rot_z=math.radians(90))
    for k in range(3):
        model_workstation(m, loc=(8.5, 3 + k * 5, 0), rot_z=math.radians(-90))
    model_mcc(m, sections=4, loc=(-10.5, 26, 0), rot_z=math.radians(90))
    r, tip = model_robot(m, loc=(3.2, 14, 0), rot_z=math.radians(-60))
    blue_strip_wall(m, -6, 54, -11.8, 3.2)
    blue_strip_wall(m, -6, 54, 11.8, 3.2)
    sun((math.radians(50), math.radians(10), math.radians(30)), energy=2.5)
    area_light((0, 10, 9.5), (0, 10, 0), size=12, energy=2500, color=(1, 0.97, 0.92), size_y=30)
    exposure(0.2)
    if want("s-hero-hall"):
        camera((0.6, -5.2, 1.55), (0, 30, 2.6), lens=24, shift_y=0.04)
        render("s-hero-hall", 2400, 1350)
    if want("s-hall-aisle"):
        camera((-3.6, 0.0, 1.2), (-6.4, 10, 1.1), lens=35)
        render("s-hall-aisle", 1920, 1280)


def scene_laser():
    names = ["s-laser-cutting", "s-laser-detail"]
    if not any(want(n) for n in names):
        return
    sc = reset()
    reset_mats()
    m = M()
    set_world((0.015, 0.017, 0.02), 0.2)
    hall(m, length=30, width=20, height=9, skylights=False)
    objs = []
    # machine frame
    objs.append(box((4.0, 2.2, 0.9), (0, 4, 0.45), m["graphite_paint"], bevel=0.02))
    objs.append(box((3.8, 2.0, 0.03), (0, 4, 0.92), m["steel"]))
    # slats
    for k in range(30):
        objs.append(box((0.005, 1.9, 0.08), (-1.8 + k * 0.125, 4, 0.95), m["dark_grey"]))
    objs.append(box((3.0, 1.6, 0.006), (0.2, 4.0, 1.0), m["stainless"], bevel=0.001))  # sheet
    # gantry
    objs.append(box((0.25, 2.6, 0.3), (0.4, 4, 1.65), m["blue"], bevel=0.02))
    for yy in (2.7, 5.3):
        objs.append(box((0.3, 0.3, 0.9), (0.4, yy, 1.25), m["blue"], bevel=0.02))
    objs.append(box((0.18, 0.18, 0.45), (0.4, 3.6, 1.35), m["graphite_paint"], bevel=0.01))
    objs.append(cyl(0.03, 0.15, (0.4, 3.6, 1.07), m["copper"]))
    objs.append(cyl(0.004, 0.06, (0.4, 3.6, 1.02), m["laser"]))
    sphere(0.015, (0.4, 3.6, 1.003), m["spark"])
    # spark streaks
    rnd = random.Random(5)
    for k in range(40):
        ang = rnd.uniform(0, 2 * math.pi)
        L = rnd.uniform(0.02, 0.12)
        cyl(0.0012, L, (0.4 + math.cos(ang) * L / 2, 3.6 + math.sin(ang) * L / 2, 1.004 + rnd.uniform(0, 0.03)), m["spark"], rot=(math.radians(90), 0, ang + math.radians(90)), verts=6)
    point_light((0.4, 3.6, 1.05), energy=8, color=(0.6, 0.75, 1.0))
    # cut parts lying on sheet (dark slots)
    for k in range(5):
        box((0.2, 0.12, 0.002), (-0.8 + k * 0.32, 4.3, 1.0035), m["black_plastic"], bevel=0.0)
    # safety enclosure glass walls (tinted)
    objs.append(box((5.0, 0.02, 2.4), (0, 6.3, 1.2), m["glass_tint"]))
    objs.append(box((0.08, 0.08, 2.4), (-2.5, 6.3, 1.2), m["graphite_paint"]))
    objs.append(box((0.08, 0.08, 2.4), (2.5, 6.3, 1.2), m["graphite_paint"]))
    objs.append(box((5.0, 0.08, 0.08), (0, 6.3, 2.4), m["graphite_paint"]))
    model_floor_cabinet(m, 0.8, 0.5, 2.0, loc=(3.4, 5.5, 0), rot_z=0)
    area_light((-2, 1, 4), (0, 4, 1), size=3, energy=900, color=(0.9, 0.95, 1.0))
    area_light((3, 7, 3.5), (0, 4, 1), size=2, energy=500, color=(1, 0.95, 0.9))
    if want("s-laser-cutting"):
        camera((-2.8, -0.6, 2.2), (0.2, 4.0, 1.0), lens=32)
        render("s-laser-cutting", 1920, 1280)
    if want("s-laser-detail"):
        exposure(-1.6)
        camera((-0.3, 2.65, 1.35), (0.4, 3.6, 1.0), lens=70, dof=1.25, fstop=2.8)
        render("s-laser-detail", 1920, 1280)


def scene_press_brake():
    if not want("s-press-brake"):
        return
    sc = reset()
    reset_mats()
    m = M()
    set_world((0.015, 0.017, 0.02), 0.2)
    hall(m, length=30, width=20, height=9, skylights=True)
    # press brake
    for x in (-1.8, 1.8):
        box((0.35, 1.2, 2.8), (x, 4, 1.4), m["graphite_paint"], bevel=0.03)
    box((3.9, 0.4, 0.7), (0, 3.8, 2.55), m["graphite_paint"], bevel=0.02)  # upper beam
    box((3.6, 0.12, 0.25), (0, 3.8, 2.08), m["blue"], bevel=0.01)
    box((3.4, 0.05, 0.12), (0, 3.8, 1.9), m["steel"])  # punch
    box((3.9, 0.45, 0.9), (0, 3.8, 0.45), m["graphite_paint"], bevel=0.02)  # lower beam
    box((3.4, 0.1, 0.1), (0, 3.8, 0.95), m["steel"])  # die
    # bent sheet
    box((1.6, 0.5, 0.004), (0, 3.4, 1.0), m["stainless"], rot=(math.radians(-18), 0, 0))
    box((1.6, 0.5, 0.004), (0, 4.2, 1.0), m["stainless"], rot=(math.radians(18), 0, 0))
    # control pendant
    box((0.35, 0.12, 0.5), (2.4, 3.0, 1.5), m["graphite_paint"], bevel=0.02)
    box((0.28, 0.01, 0.2), (2.4, 2.935, 1.6), m["screen"])
    cyl(0.03, 1.5, (2.4, 3.0, 2.5), m["alu"], verts=24)
    # light curtain posts
    for x in (-2.15, 2.15):
        box((0.05, 0.05, 1.6), (x, 3.1, 1.6), m["safety_yellow"])
    area_light((-3, -1, 4), (0, 4, 1.5), size=3, energy=1200)
    area_light((4, 2, 3), (0, 4, 1.5), size=2, energy=400, color=(0.85, 0.92, 1.0))
    sun((math.radians(45), 0, math.radians(20)), 2.0)
    camera((-3.2, -1.6, 1.6), (0.3, 3.8, 1.4), lens=30)
    render("s-press-brake", 1920, 1280)


def scene_cnc():
    if not want("s-cnc-machining"):
        return
    sc = reset()
    reset_mats()
    m = M()
    set_world((0.015, 0.017, 0.02), 0.2)
    hall(m, length=30, width=20, height=9, skylights=True)
    for i, x in enumerate((-2.6, 0.4, 3.4)):
        box((2.6, 2.2, 2.4), (x, 4.5, 1.2), m["ral7035"], bevel=0.04)
        box((1.2, 0.03, 1.0), (x - 0.2, 3.39, 1.4), m["glass_tint"])
        box((1.28, 0.05, 1.08), (x - 0.2, 3.38, 1.4), m["graphite_paint"])
        box((0.4, 0.2, 0.6), (x + 0.95, 3.3, 1.5), m["graphite_paint"], bevel=0.02)
        box((0.3, 0.01, 0.22), (x + 0.95, 3.195, 1.6), m["screen"])
        box((2.5, 0.01, 0.06), (x, 3.39, 2.32), m["blue_led"])
        # interior
        box((1.6, 1.2, 0.3), (x - 0.2, 4.6, 0.7), m["steel"])
        cyl(0.08, 0.5, (x - 0.2, 4.4, 1.6), m["graphite_paint"])
        cyl(0.02, 0.15, (x - 0.2, 4.4, 1.28), m["alu"])
        point_light((x - 0.2, 4.4, 2.0), 40, (0.9, 0.95, 1.0), 0.3)
        box((0.3, 0.3, 0.2), (x - 0.2, 4.4, 0.95), m["alu"], bevel=0.005)
    # chip cart & parts rack
    model_workstation(m, 1.4, 0.7, 0.9, loc=(-1.0, 0.8, 0), rot_z=math.radians(0))
    for k in range(5):
        model_flange(m, loc=(-1.5 + k * 0.25, 0.75, 0.94), r=0.09)
    area_light((-3, -1, 4.5), (0, 4, 1), size=4, energy=1400)
    sun((math.radians(50), 0, math.radians(-30)), 2.0)
    camera((-3.4, -1.9, 1.75), (0.0, 3.8, 1.15), lens=28)
    render("s-cnc-machining", 1920, 1280)


def scene_robot():
    names = ["s-robotic-welding", "s-automation-line"]
    if not any(want(n) for n in names):
        return
    sc = reset()
    reset_mats()
    m = M()
    set_world((0.01, 0.012, 0.015), 0.15)
    hall(m, length=30, width=20, height=9, skylights=False)
    r1, tip1 = model_robot(m, loc=(-0.9, 4.0, 0), rot_z=math.radians(-40), pose=(0, -30, 70, 0))
    r2, tip2 = model_robot(m, loc=(1.3, 4.6, 0), rot_z=math.radians(200), pose=(0, -25, 60, 10))
    # fixture table
    box((1.6, 1.0, 0.8), (0.2, 4.3, 0.4), m["graphite_paint"], bevel=0.02)
    box((1.5, 0.9, 0.03), (0.2, 4.3, 0.815), m["steel"])
    model_skid(m, loc=(0.2, 4.3, 0.83), rot_z=math.radians(90))
    # weld sparks as point lights at tool tips
    bpy.context.view_layer.update()
    for tip in (tip1, tip2):
        p = tip.matrix_world.translation
        point_light(tuple(p), energy=120, color=(0.65, 0.8, 1.0), radius=0.02)
    # cell fence
    for x in (-2.8, 3.2):
        box((0.06, 4.0, 2.2), (x, 4.2, 1.1), mat("mesh", (0.1, 0.1, 0.1), 0.6, 0.4, alpha=0.35))
    box((6.0, 0.06, 2.2), (0.2, 6.3, 1.1), mat("mesh", (0.1, 0.1, 0.1), 0.6, 0.4, alpha=0.35))
    for x in (-2.8, 3.2):
        box((0.08, 0.08, 2.2), (x, 2.2, 1.1), m["safety_yellow"])
    model_conveyor(m, 3.0, 0.7, 0.85, loc=(-4.6, 3.5, 0), rot_z=math.radians(90))
    area_light((0, 1, 4), (0.2, 4.3, 0.8), size=3, energy=500, color=(0.85, 0.9, 1.0))
    area_light((-4, 6, 3), (0.2, 4.3, 0.8), size=2, energy=300, color=(0.3, 0.5, 1.0))
    if want("s-robotic-welding"):
        camera((-1.9, 0.6, 1.9), (0.2, 4.3, 1.0), lens=30)
        render("s-robotic-welding", 1920, 1280)
    if want("s-automation-line"):
        camera((-6.2, 0.2, 2.4), (-0.5, 4.5, 0.9), lens=28)
        render("s-automation-line", 1920, 1280)


def scene_assembly():
    if not want("s-panel-assembly"):
        return
    sc = reset()
    reset_mats()
    m = M()
    set_world((0.02, 0.022, 0.026), 0.3)
    hall(m, length=36, width=22, height=9, skylights=True)
    for row in range(3):
        for k in range(3):
            y = 2 + k * 3.5
            x = -5 + row * 5
            model_workstation(m, 1.8, 0.8, 0.9, loc=(x, y, 0), rot_z=math.radians(0))
            model_control_panel_open(m, 0.6, 0.25, 0.8, loc=(x - 0.3, y + 0.05, 0.94), rot_z=math.radians(0), door_angle=95 + k * 5)
    for k in range(4):
        model_floor_cabinet(m, 0.8, 0.5, 2.0, loc=(8.5, 1 + k * 1.0, 0), rot_z=math.radians(-90))
    area_light((0, 6, 7), (0, 6, 0), size=10, energy=1800, size_y=14)
    sun((math.radians(50), 0, math.radians(25)), 2.0)
    camera((-7.4, -2.8, 2.6), (-1.0, 6.0, 0.9), lens=28)
    render("s-panel-assembly", 1920, 1280)


def scene_cmm():
    names = ["s-quality-inspection", "s-quality-detail"]
    if not any(want(n) for n in names):
        return
    sc = reset()
    reset_mats()
    m = M()
    set_world((0.04, 0.045, 0.05), 0.4)
    # clean metrology room
    box((12, 12, 0.05), (0, 3, -0.025), m["floor_epoxy"])
    box((12, 0.2, 5), (0, 8, 2.5), m["wall_white"])
    box((0.2, 12, 5), (-5, 3, 2.5), m["wall_white"])
    for k in range(3):
        box((1.2, 3.6, 0.04), (-1.5 + k * 1.8, 3, 3.6), m["light_panel"])
    box((12, 12, 0.1), (0, 3, 3.65), m["wall_white"])
    # CMM
    box((1.6, 1.2, 0.75), (0, 4, 0.375), m["graphite_paint"], bevel=0.02)
    box((1.5, 1.1, 0.25), (0, 4, 0.875), m["granite"], bevel=0.005)
    for x in (-0.65, 0.65):
        box((0.12, 0.16, 0.9), (x, 4.2, 1.45), m["white_plastic"], bevel=0.02)
    box((1.45, 0.16, 0.16), (0, 4.2, 1.9), m["white_plastic"], bevel=0.02)
    box((0.18, 0.2, 0.25), (0.1, 4.2, 1.75), m["alu"], bevel=0.01)
    cyl(0.04, 0.6, (0.1, 4.0, 1.45), m["alu"])
    cyl(0.008, 0.1, (0.1, 4.0, 1.12), m["steel"])
    sphere(0.008, (0.1, 4.0, 1.07), mat("ruby", (0.8, 0.05, 0.1), 0, 0.05, transmission=0.6))
    model_flange(m, loc=(0.1, 4.0, 1.0), r=0.1)
    model_bracket(m, loc=(-0.45, 3.8, 1.0), rot=(0, 0, math.radians(20)))
    # monitor desk
    box((1.0, 0.6, 0.04), (1.6, 3.2, 0.9), m["laminate"])
    for x in (1.2, 2.0):
        box((0.04, 0.5, 0.9), (x, 3.2, 0.45), m["alu_anod"])
    box((0.6, 0.03, 0.36), (1.6, 3.4, 1.25), m["black_plastic"], bevel=0.005)
    box((0.56, 0.005, 0.32), (1.6, 3.383, 1.25), m["screen"])
    for i in range(6):
        box((0.06, 0.002, 0.02), (1.38 + i * 0.08, 3.38, 1.3), m["blue_led"])
    area_light((-1.5, 1.5, 3), (0, 4, 1), size=2, energy=300)
    exposure(-0.6)
    if want("s-quality-inspection"):
        camera((-1.9, 1.0, 1.75), (0.15, 4.0, 1.05), lens=35)
        render("s-quality-inspection", 1920, 1280)
    if want("s-quality-detail"):
        camera((-0.35, 3.35, 1.25), (0.1, 4.0, 1.04), lens=85, dof=0.78, fstop=2.0)
        render("s-quality-detail", 1920, 1280)


def scene_exterior():
    names = ["s-factory-exterior", "s-factory-entrance"]
    if not any(want(n) for n in names):
        return
    sc = reset()
    reset_mats()
    m = M()
    set_world(gradient=[(0.0, (0.02, 0.025, 0.04)), (0.45, (0.08, 0.12, 0.22)), (0.7, (0.35, 0.3, 0.32)), (1.0, (0.6, 0.45, 0.35))], strength=0.9)
    box((200, 200, 0.05), (0, 0, -0.025), m["asphalt"])
    # main hall
    L = 70
    box((L, 30, 12), (0, 20, 6), m["facade"], bevel=0.05)
    # vertical fins
    for k in range(int(L / 1.2)):
        box((0.12, 0.3, 11.6), (-L / 2 + 0.6 + k * 1.2, 4.9, 5.8), m["facade_light"])
    # office block
    box((22, 14, 9), (-18, 0, 4.5), m["facade_light"], bevel=0.05)
    for fl in range(3):
        box((21, 0.1, 1.6), (-18, -7.05, 1.6 + fl * 3), m["warm_glass"])
        for k in range(14):
            box((0.12, 0.2, 1.8), (-28.5 + k * 1.5, -7.1, 1.6 + fl * 3), m["facade"])
    box((22.4, 0.4, 0.35), (-18, -7.2, 9.1), m["blue_led"])  # brand light line
    box((7, 3.2, 0.3), (-18, -8.6, 3.3), m["facade"], bevel=0.03)  # entrance canopy
    box((6.6, 0.1, 0.06), (-18, -10.15, 3.15), m["light_panel"])
    for xx in (-21.2, -14.8):
        box((0.25, 0.25, 3.2), (xx, -10.0, 1.6), m["facade"])
    # loading docks
    for k in range(5):
        box((3.2, 0.2, 4), (6 + k * 5, 4.8, 2), m["dark_grey"])
        box((3.4, 0.4, 0.3), (6 + k * 5, 4.6, 4.2), m["safety_yellow"])
        box((3.4, 0.6, 0.12), (6 + k * 5, 4.5, 4.45), m["light_panel"])
    # parking lines and lights
    for k in range(18):
        box((0.12, 5, 0.01), (-30 + k * 2.6, -14, 0.005), m["floor_line"])
    for k in range(6):
        x = -30 + k * 10
        cyl(0.08, 7, (x, -18, 3.5), m["dark_grey"], verts=16)
        box((0.8, 0.3, 0.1), (x + 0.3, -18, 7), m["light_panel"])
    sun((math.radians(83), 0, math.radians(-50)), energy=0.8, color=(1.0, 0.6, 0.4), angle=3)
    area_light((-18, -14, 4), (-18, -7, 3), size=6, energy=1200, color=(1, 0.8, 0.6))
    exposure(0.4)
    if want("s-factory-exterior"):
        camera((24, -42, 4.0), (-6, 6, 5.5), lens=35)
        render("s-factory-exterior", 2400, 1350)
    if want("s-factory-entrance"):
        camera((-6.5, -16.2, 1.6), (-18, -7, 3.6), lens=30)
        render("s-factory-entrance", 1920, 1280)


def scene_electrical_room():
    if not want("s-project-water"):
        return
    sc = reset()
    reset_mats()
    m = M()
    set_world((0.02, 0.022, 0.026), 0.25)
    box((14, 14, 0.05), (0, 3, -0.025), m["floor_epoxy"])
    box((14, 0.2, 4), (0, 8, 2), m["wall_white"])
    box((0.2, 14, 4), (-4, 3, 2), m["wall_white"])
    box((14, 14, 0.1), (0, 3, 4.05), m["wall_white"])
    model_mcc(m, sections=6, loc=(1.0, 6.8, 0), rot_z=0)
    model_mcc(m, sections=4, loc=(-3.4, 3.0, 0), rot_z=math.radians(-90))
    # cable tray
    for y in (6.3,):
        box((7, 0.5, 0.06), (1.0, y, 3.2), m["zinc"])
        for k in range(14):
            cyl(0.02, 7, (1.0, y - 0.2 + (k % 7) * 0.06, 3.26 + (k // 7) * 0.04), m["cable_grey"] if k % 3 else m["cable_blue"], rot=(0, math.radians(90), 0), verts=12)
    for k in range(3):
        box((3.6, 0.6, 0.04), (-1 + k * 2.5, 3, 3.98), m["light_panel"])
    area_light((2, -2, 3), (1, 6, 1.2), size=3, energy=400)
    exposure(-0.5)
    camera((4.4, -0.6, 1.6), (0.0, 6.2, 1.2), lens=26)
    render("s-project-water", 1920, 1280)


def scene_hygienic():
    if not want("s-project-food"):
        return
    sc = reset()
    reset_mats()
    m = M()
    set_world((0.05, 0.055, 0.06), 0.5)
    box((14, 14, 0.05), (0, 3, -0.025), mat("floor_white", (0.62, 0.64, 0.66), 0, 0.15))
    box((14, 0.2, 4.5), (0, 8, 2.25), m["wall_white"])
    box((0.2, 14, 4.5), (-4.5, 3, 2.25), m["wall_white"])
    for k in range(3):
        box((3, 0.8, 0.04), (-1 + k * 3, 3, 4.2), m["light_panel"])
    box((14, 14, 0.1), (0, 3, 4.3), m["wall_white"])
    # stainless conveyor
    stainless_conv = model_conveyor(m, 5, 0.6, 0.9, loc=(0.6, 3.6, 0), rot_z=math.radians(8))
    for x in (-2.0, 0.0, 2.0):
        model_wall_enclosure(m, 0.6, 0.25, 0.8, body="stainless", loc=(x, 7.75, 1.1), rot_z=math.radians(180), sloped=True)
    model_floor_cabinet(m, 1.0, 0.5, 2.0, loc=(-3.9, 4.6, 0), rot_z=math.radians(-90), body="stainless", accent=True)
    area_light((-2, -1, 3.5), (0, 4, 1), size=3, energy=350)
    exposure(-0.6)
    camera((3.6, -1.8, 1.7), (-0.6, 5.5, 1.0), lens=28)
    render("s-project-food", 1920, 1280)


def scene_data_hall():
    if not want("s-project-power"):
        return
    sc = reset()
    reset_mats()
    m = M()
    set_world((0.008, 0.01, 0.014), 0.1)
    box((14, 30, 0.05), (0, 10, -0.025), mat("raised_floor", (0.22, 0.23, 0.24), 0, 0.35))
    for k in range(30):
        box((14, 0.01, 0.002), (0, -4 + k * 0.6, 0.001), m["dark_grey"])
    box((14, 30, 0.1), (0, 10, 3.5), m["dark_grey"])
    for row_x in (-1.4, 1.4):
        for k in range(10):
            model_floor_cabinet(m, 0.6, 1.0, 2.1, loc=(row_x, k * 0.62, 0), rot_z=math.radians(90 if row_x < 0 else -90), body="graphite_paint", doors=1)
    for k in range(8):
        box((0.12, 2.0, 0.03), (0, k * 2.5, 3.44), m["light_cool"])
    box((0.02, 7, 0.03), (-0.9, 3, 2.3), m["blue_led"])
    box((0.02, 7, 0.03), (0.9, 3, 2.3), m["blue_led"])
    camera((0.0, -3.2, 1.45), (0, 8, 1.2), lens=26)
    render("s-project-power", 1920, 1280)


def scene_engineering():
    if not want("s-engineering-design"):
        return
    sc = reset()
    reset_mats()
    m = M()
    set_world((0.012, 0.016, 0.03), 0.4)
    floor = box((30, 30, 0.02), (0, 0, -0.01), mat("bp_floor", (0.012, 0.018, 0.035), 0, 0.6))
    # grid lines
    for k in range(-20, 21):
        box((0.004, 12, 0.001), (k * 0.25, 2, 0.001), mat("grid", (0.1, 0.2, 0.5), 0, 0.5, emission=(0.1, 0.25, 0.7), estrength=0.35))
        box((12, 0.004, 0.001), (0, 2 + k * 0.25, 0.001), mat("grid", (0.1, 0.2, 0.5), 0, 0.5, emission=(0.1, 0.25, 0.7), estrength=0.35))
    e = model_floor_cabinet(m, 1.2, 0.5, 2.0, loc=(0, 0.6, 0.0), rot_z=math.radians(30), accent=False)
    # wireframe material for everything except floor/grid
    wire = m["wire_blue"]
    for o in bpy.data.objects:
        if o.type == "MESH" and o.name not in ("floor",) and o.data.materials and o.data.materials[0].name not in ("bp_floor", "grid"):
            mod = o.modifiers.new("wf", "WIREFRAME")
            mod.thickness = 0.004
            mod.use_replace = True
            o.data.materials.clear()
            o.data.materials.append(wire)
    # exploded door ghost
    camera((2.8, -3.6, 2.4), (0, 0.6, 0.95), lens=40)
    render("s-engineering-design", 1920, 1280)


SCENES = [build_products, build_categories, scene_hall_hero, scene_laser, scene_press_brake, scene_cnc, scene_robot,
          scene_assembly, scene_cmm, scene_exterior, scene_electrical_room, scene_hygienic, scene_data_hall, scene_engineering]

if __name__ == "__main__":
    t0 = time.time()
    for fn in SCENES:
        try:
            fn()
        except Exception as exc:  # keep going; report clearly
            import traceback
            traceback.print_exc()
            print(f"[render] FAILED in {fn.__name__}: {exc}", flush=True)
    print(f"[render] all done in {time.time() - t0:.0f}s", flush=True)
