"""可选的 Blender 建模步骤，普通网页打包无需安装 bpy。

在安装了 bpy 5.3.1 的 Python 3.13 环境中运行。
python atelier.py --blend guest.blend   生成可编辑的冠饰、系带、耳廓及网页网格
python atelier.py --from-blend guest.blend   导出手工调整过的模型
python build.py   重新生成独立网页

编辑时保留对象自定义属性 scroll_part。场景为米制，原点在双眼中点后方。
"""

import argparse
import base64
import json
import sys
from array import array
from math import cos, exp, pi, sin, tau
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parent
objects = []
materials = {}


def mesh(name, group, points, faces, subdivisions=1):
    # Draft in millimetres, Y up. Convert to Blender coordinates for editing.
    data = bpy.data.meshes.new(name)
    data.from_pydata([(x * 0.001, -z * 0.001, y * 0.001) for x, y, z in points], [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    obj["scroll_part"] = group
    bpy.context.collection.objects.link(obj)
    if group not in materials:
        mat = bpy.data.materials.new(group)
        mat.diffuse_color = {
            "silk": (0.019, 0.015, 0.017, 1),
            "cord": (0.052, 0.034, 0.017, 1),
            "ear": (0.53, 0.23, 0.13, 1),
            "inlay": (0.54, 0.28, 0.05, 1),
        }[group]
        materials[group] = mat
    obj.data.materials.append(materials[group])
    for poly in data.polygons:
        poly.use_smooth = True
    if subdivisions:
        mod = obj.modifiers.new("Soft folds", "SUBSURF")
        mod.levels = mod.render_levels = subdivisions
    objects.append((obj, group))


def rings(name, group, rows, n, point, levels=1):
    faces = []
    points = []
    for j, row in enumerate(rows):
        for i in range(n):
            points.append(point(row, tau * i / n))
            if j:
                p = (j - 1) * n + i
                q = (j - 1) * n + (i + 1) % n
                faces.append((p, q, q + n, p + n))
    mesh(name, group, points, faces, levels)


def futou():
    # A tied silk headcloth, with a rounded rear bun and a tension fold
    # down its middle. The two trailing ties are flattened folded strips.
    crown = [
        (42, 80, 99, -14),
        (56, 87, 116, -16),
        (85, 91, 117, -18),
        (112, 96, 115, -21),
        (123, 94, 113, -24),
        (130, 89, 112, -27),
        (135, 89, 110, -30),
        (144, 90, 106, -34),
        (161, 84, 92, -43),
        (173, 77, 80, -50),
        (182, 65, 68, -57),
        (186, 47, 49, -62),
        (188, 23, 20, -64),
        (188, 1, 1, -64),
        (187, 0, 0, -64),
    ]

    def drape(row, a):
        y, w, d, offset = row
        x = w * sin(a)
        f = max(0, (y - 95) / 94)
        r = (
            1
            + 0.009 * sin(9 * a + y * 0.08)
            + 0.013 * cos(16 * a + y * 0.037)
            + 0.007 * sin(22 * a - y * 0.07)
        )
        pleat = exp(-(((x + 4 * cos(y * 0.05)) / 12) ** 2))
        return (
            x * r,
            y + f * (0.044 * x - 14 * pleat + 2 * sin(5 * a)),
            offset + d * cos(a) * r * (1 - 0.075 * f * pleat),
        )

    rings("Silk crown", "silk", crown, 72, drape)

    def wrap(row, a):
        f, extra = row
        side = (1 - cos(a)) / 2
        y = 57 - 48 * side + f * (40 + 37 * side) + 4 * sin(a + f * 2) + 3 * sin(2 * a - 1.3 * f)
        r = extra + 0.6 * sin(9 * a + f * 2) + 0.42 * sin(16 * a + f * 4)
        return (88 + 8 * f + r) * sin(a), y, -14 + (119 + 6 * f + r) * cos(a)

    for i, (lo, hi, lift) in enumerate([(0, 0.8, 0), (0.37, 1.13, 2), (0.79, 1.21, 2.3)]):

        def band(row, a, lo=lo, hi=hi, lift=lift, i=i):
            f, r = row
            return wrap(
                (
                    lo + f * (hi - lo) + (0.23 * sin(2 * a + i * 1.6) + 0.11 * cos(3 * a)) * i / 2,
                    r + lift,
                ),
                a,
            )

        profile = [
            (0.06, -6),
            (0, -2),
            (0, 1),
            (0.09, 2),
            (0.26, 0.4),
            (0.31, 0.2),
            (0.51, 1.8),
            (0.76, 2.6),
            (0.96, 1.7),
            (1, 0.8),
            (0.98, -5),
        ]
        rings("Bias binding " + str(i), "silk", profile, 72, band)
    for h in [0.06, 0.115]:
        rings(
            "Braided edge",
            "cord",
            [(h + 0.018 * cos(j * tau / 8), 1.86 + 0.65 * sin(j * tau / 8)) for j in range(9)],
            80,
            wrap,
            0,
        )
    for sign in (-1, 1):
        tie = [
            (44, 94, -110, 7),
            (73, 101, -144, 10),
            (90, 107, -160, 14),
            (125, 107, -178, 17),
            (162, 98, -191, 17),
            (192, 74, -205, 16),
            (204, 43, -211, 13),
            (214, 10, -209, 10),
            (223, -16, -196, 8),
            (225, -20, -194, 7),
            (226, -21, -193, 0.4),
        ]

        def tail(row, a, sign=sign):
            x, y, z, w = row
            angle = (x - 60) / 100
            width = w * cos(a)
            thickness = 2.4 * sin(a) + 1.8 * sin(6 * cos(a))
            return (
                sign * (x + sin(angle) * width),
                y + cos(angle) * width + sign * (x - 44) * 0.024,
                z + thickness - 0.31 * width,
            )

        rings("Falling tie", "silk", tie, 18, tail, 2)


def ears():
    # Helix, scapha, antihelix, concha, tragus and earlobe. The inside
    # is deeply recessed so it can catch indirect light in profile.
    for s in [-1, 1]:

        def ear(row, a, s=s):
            r, h = row
            x = sin(a) * r * (13 + 3 * cos(a)) + 3 * cos(a) * r
            y = cos(a) * r * 30
            h += max(0, -cos(a)) ** 5 * (4 - h * 0.79)
            return s * (74 + x * 0.72 + h * 0.694), y - 23, 3 + h * 0.72 - x * 0.694

        rings(
            "Pinna",
            "ear",
            [
                (0, -6),
                (0.65, -6),
                (0.98, -4),
                (1, 0),
                (0.95, 5),
                (0.81, 6),
                (0.78, 1),
                (0.69, -1),
                (0.58, 4),
                (0.42, 4),
                (0.35, 1),
                (0.28, -3),
                (0, -4),
            ],
            28,
            ear,
            2,
        )
        for x, y, w, h in [
            (69, -26, 5, 7),
        ]:

            def detail(t, a, s=s, x=x, y=y, w=w, h=h):
                return s * x + w * sin(a) * cos(t), y + h * sin(t), 8 + w * cos(a) * cos(t)

            rings("Lobe", "ear", [(j / 8 - 0.5) * pi for j in range(9)], 16, detail)


def ornament():
    # Repousse four-lobed mount around a small cabochon.
    def boss(row, a):
        r, z = row
        r *= 1 + 0.135 * cos(4 * a) + 0.056 * cos(8 * a)
        return r * sin(a), 77 + r * 1.2 * cos(a), z

    rings(
        "Bronze mount",
        "inlay",
        [
            (0, 105),
            (14, 106),
            (14, 111),
            (13, 112),
            (11, 109),
            (9, 110),
            (9, 114),
            (7, 115),
            (6, 112),
            (0, 111),
        ],
        48,
        boss,
    )


def encode(values, fmt):
    return base64.b64encode(array(fmt, values).tobytes()).decode("ascii")


def export():
    graph = bpy.context.evaluated_depsgraph_get()
    parts = {}
    for obj, group in objects:
        evaluated = obj.evaluated_get(graph)
        geo = evaluated.data
        verts, faces = parts.setdefault(group, ([], []))
        base = len(verts)
        for v in geo.vertices:
            p = evaluated.matrix_world @ v.co
            verts.append(Vector((p.x, p.z, -p.y)))
        geo.calc_loop_triangles()
        faces.extend(tuple(base + i for i in f.vertices) for f in geo.loop_triangles)
    # Use Blender's ray intersections to bake soft contact shadows into
    # the cloth seams. Reuse the same mesh for everyone at the banquet.
    if set(parts) != {"silk", "cord", "inlay", "ear"}:
        raise ValueError("检查模型对象的 scroll_part 属性，需包含 silk、cord、inlay、ear 四组。")
    cloth = BVHTree.FromPolygons(*parts["silk"], all_triangles=True)
    result = {}
    for group, (verts, faces) in parts.items():
        assert len(verts) < 65535
        tree = BVHTree.FromPolygons(verts, faces, all_triangles=True) if group == "ear" else cloth
        ao = []
        normals = [Vector((0, 0, 0)) for v in verts]
        for a, b, c in faces:
            n = (verts[b] - verts[a]).cross(verts[c] - verts[a])
            for j in (a, b, c):
                normals[j] += n
        for p, n in zip(verts, normals):
            n.normalize()
            radial = (
                Vector((p.x, max(0, p.y - 0.11), p.z + 0.02))
                if group != "ear"
                else Vector((0.7 if p.x > 0 else -0.7, 0, 0.72))
            )
            if n.dot(radial) < 0:
                n.negate()
            u = n.orthogonal().normalized()
            v = n.cross(u)
            light = 1
            for j in range(24):
                z = ((j + 0.5) / 24) ** 0.5
                a = j * 2.399963
                d = n * z + (u * cos(a) + v * sin(a)) * (1 - z * z) ** 0.5
                hit = tree.ray_cast(p + n * 0.00018, d, 0.024)[3]
                if hit is not None:
                    light -= 0.039 * (1 - hit / 0.024)
            ao.append(round(255 * max(0.19, light)))
        print(group, len(verts), len(faces))
        result[group] = {
            "position": encode((round(x * 100000) for p in verts for x in p), "h"),
            "index": encode((x for f in faces for x in f), "H"),
            "ao": encode(ao, "B"),
        }
    (ROOT / "assets" / "costume.js").write_text(
        "Scroll.costume = " + json.dumps(result, separators=(",", ":")) + "\n"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--blend", type=Path)
    modes.add_argument("--from-blend", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else None)
    if args.from_blend:
        bpy.ops.wm.open_mainfile(filepath=str(args.from_blend.resolve()), use_scripts=False)
        objects.extend(
            (obj, obj["scroll_part"])
            for obj in bpy.context.scene.objects
            if obj.type == "MESH" and "scroll_part" in obj
        )
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        futou()
        ears()
        ornament()
    export()
    if args.blend:
        bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()))
