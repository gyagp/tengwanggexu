"""Regenerate the shared head and bind measurements with Blender 5 and NumPy.

python anatomy.py path/to/base.obj
Source: https://github.com/makehumancommunity/makehuman/blob/3c701a8e52f09e69922e8b598d23be2d7dfc49e3/makehuman/data/3dobjs/base.obj
MakeHuman hm08, Data Collection AB, Joel Palmius and Jonas Hauquier, CC0.
Uses the head and joint markers only. The website needs no Blender runtime.
"""

import base64
import itertools
import json
import sys
from collections import defaultdict
from pathlib import Path

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parent
# From inner corner to outer corner on the actor's right. The shared
# corners hold still during a blink. The left loops mirror these exactly.
TOP = [66, 63, 102, 60, 57, 54, 1, 0, 6, 9, 12, 15, 18, 21]
BOTTOM = [66, 69, 72, 53, 5080, 50, 47, 44, 41, 36, 33, 30, 5078, 27, 24, 21]


def read(path):
    points, groups = [], defaultdict(list)
    for line in path.read_text(encoding="utf8").splitlines():
        if line.startswith("v "):
            points.append(list(map(float, line.split()[1:])))
        elif line.startswith("g "):
            group = line[2:].strip()
        elif line.startswith("f "):
            groups[group].append([int(c.split("/")[0]) - 1 for c in line.split()[1:]])
    points = np.array(points)
    joints = {
        k: points[np.unique(v)].mean(axis=0) for k, v in groups.items() if k.startswith("joint-")
    }
    faces = np.asarray(groups["body"])
    if faces.shape != (13378, 4):
        raise ValueError("Expected the MakeHuman hm08 quad mesh")
    return points, faces, joints


def head_patch(v, faces):
    # Flood the external surface from the nose. Keep openings for the
    # rotating globes, omitting the deep inner eye bags and hidden neck.
    faces = faces[v[faces, 1].min(axis=1) > 5.91]
    links = defaultdict(list)
    for i, face in enumerate(faces):
        for a, b in zip(face, np.roll(face, 1)):
            links[tuple(sorted((a, b)))].append(i)
    lids = {}
    for sign in (-1, 1):
        for half, loop in [(1, TOP), (-1, BOTTOM)]:
            ids = [int(np.argmin(np.sum((v - v[i] * [-sign, 1, 1]) ** 2, axis=1))) for i in loop]
            for a, b in itertools.pairwise(ids):
                del links[tuple(sorted((a, b)))]
            for i in ids:
                lids[i] = half
    adjacency = defaultdict(list)
    for pair in links.values():
        if len(pair) == 2:
            a, b = pair
            adjacency[a].append(b)
            adjacency[b].append(a)
    seen = set()
    active = [np.where(faces == 297)[0][0]]
    while active:
        i = active.pop()
        if i not in seen:
            seen.add(i)
            active.extend(adjacency[i])
    selected = faces[sorted(seen)]
    assert 1056 not in selected and 0 in selected
    ids, indices = np.unique(selected, return_inverse=True)
    return v[ids], indices.reshape(-1, 4), np.array([lids.get(i, 0) for i in ids])


def fit(v, margin):
    # Millimetres relative to the midpoint between the eyes. Retain
    # anatomical loops for lips, nostrils, jaw, helix and eyelid folds.
    x, y, z = v.T
    X = x * 105.1
    Y = np.interp(
        y,
        [5.9, 6.16, 6.45, 6.605, 6.8, 6.91, 7.285, 7.55, 8.492],
        [-145, -122, -93, -76, -55, -42, 0, 29, 123],
    )
    Z = (z - 1.41) * 101 + 81
    Z -= 6 * np.exp(-(((Y + 79) / 19) ** 2))
    # Keep the eyes centred 65 mm apart. Blend the orbital rim into
    # the scleral arc, then raise the eyelids a little above its surface.
    dx = abs(X) - 32.5
    region = (abs(dx) < 23) & (abs(Y) < 22) & (Z > 51)
    aperture = margin != 0
    u = np.clip(dx / 14, -1, 1)
    crease = -1.55 + 1.65 * u
    arch = np.maximum(0, 1 - u * u) ** 0.74
    Y[aperture] = (crease + arch * np.where(margin > 0, 5.42, -3.1))[aperture]
    extent = np.sqrt(dx**2 + Y**2)
    globe = 68.4 + np.sqrt(np.maximum(0, 15**2 - extent**2))
    Z[region] = np.maximum(Z[region], globe[region] + 0.72)
    Z[aperture] = globe[aperture] + 0.13
    closed = Y.copy()
    t = np.clip((18 - abs(Y)) / 11, 0, 1) ** 1.25
    closed[region] = Y[region] - (arch * t * np.where(Y > crease, 5.42, -3.1))[region]
    closed[aperture] = (crease - margin * 0.16)[aperture]
    # Preserve the thickness of the upper and lower lids on closure.
    new_arc = 68.4 + np.sqrt(np.maximum(0, 15**2 - dx**2 - closed**2))
    delta = np.where(region, new_arc - globe, 0)
    return np.array([X, Y, Z]).T, np.array([X, closed, Z + delta]).T


def subdivide(vertices, indices):
    mesh = bpy.data.meshes.new("Portrait")
    mesh.from_pydata(vertices.tolist(), [], indices.tolist())
    mesh.update()
    obj = bpy.data.objects.new("Portrait", mesh)
    bpy.context.collection.objects.link(obj)
    mod = obj.modifiers.new("Facial loops", "SUBSURF")
    mod.levels = 1
    mod.boundary_smooth = "ALL"
    geo = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    result = np.array([p.co[:] for p in geo.vertices])
    # Fixed diagonal, so the closed and open shapes use identical triangles.
    quads = np.array([f.vertices[:] for f in geo.polygons])
    tris = quads[:, [0, 1, 2, 0, 2, 3]].reshape(-1, 3)
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.meshes.remove(mesh)
    return result, tris


def pack(data, fmt):
    return base64.b64encode(np.asarray(data, dtype=fmt).tobytes()).decode("ascii")


def generate(path):
    v, faces, joints = read(path)
    points, indices, margin = head_patch(v, faces)
    opened, closed = fit(points, margin)
    coords, triangles = subdivide(opened, indices)
    shut, other = subdivide(closed, indices)
    assert np.array_equal(triangles, other) and len(coords) < 65535
    delta = np.round((shut - coords) * 100).astype(int)
    affected = np.where(np.any(delta, axis=1))[0]
    bind = [joints["joint-l-" + k] for k in ["shoulder", "elbow", "hand"]]
    # Scale MakeHuman's decimetres to adult proportions.
    lengths = [round(float(np.linalg.norm(a - b)) * 0.116, 5) for a, b in itertools.pairwise(bind)]
    result = {
        "position": pack(np.rint(coords * 100), "<i2"),
        "index": pack(triangles, "<u2"),
        "lids": pack(np.column_stack((affected, delta[affected, 1:])), "<i2"),
        "arm": lengths,
    }
    header = "// MakeHuman hm08 (CC0), fitted in anatomy.py. Millimetres / 100.\n"
    (ROOT / "assets" / "anatomy.js").write_text(
        header + "Scroll.anatomy = " + json.dumps(result, separators=(",", ":")) + "\n",
        encoding="utf8",
    )
    print(
        len(coords),
        "vertices,",
        len(triangles),
        "triangles,",
        len(affected),
        "lid controls, arm",
        lengths,
    )


if __name__ == "__main__":
    generate(Path(sys.argv[-1]))
