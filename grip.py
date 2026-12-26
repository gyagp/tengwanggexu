"""Bake posed MakeHuman hands for the banquet using Blender Python and NumPy.

python -B grip.py path/to/base.obj
Uses the same CC0 hm08 file as anatomy.py. See that script for the source URL.
"""

import itertools
import json
import sys
from pathlib import Path

import bpy  # noqa: F401 - registers Blender's mathutils module
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from anatomy import ROOT, pack, read, subdivide


def unit(v):
    return v / np.linalg.norm(v)


def local_hand(points, faces, joints):
    wrist = joints["joint-l-hand"]
    chain = np.array(
        [[joints[f"joint-l-finger-{i}-{j}"] for j in range(1, 5)] for i in range(1, 6)]
    )
    forward = unit(chain[1:, 0].mean(axis=0) - wrist)
    back = unit(np.cross(chain[1, 0] - chain[4, 0], forward))
    up = unit(np.cross(forward, back))
    frame = np.stack((back, up, forward), axis=1)
    local = (points - wrist) @ frame * 100
    patch = faces[
        (local[faces, 2].min(axis=1) > -84) & (points[faces, 0].min(axis=1) > 3.3)
    ]
    ids, quads = np.unique(patch, return_inverse=True)
    return local[ids], quads.reshape(-1, 4), (chain - wrist) @ frame * 100


def finger_weights(verts, quads, fingers):
    # Distance to each phalanx. Diffuse the weights along mesh edges so
    # adjacent fingers can close independently without stretching the web.
    weights = []
    for chain in fingers:
        for a, b in itertools.pairwise(chain):
            d = b - a
            t = np.clip((verts - a) @ d / (d @ d), 0, 1)
            radius = np.linalg.norm(verts - a - t[:, None] * d, axis=1)
            weights.append(np.exp(-((radius / 7) ** 2)))
    palm = np.clip((100 - verts[:, 2]) / 16, 0, 1) * np.clip(
        (52 - verts[:, 1]) / 14, 0, 1
    )
    palm = np.maximum(palm, np.clip((63 - verts[:, 2]) / 21, 0, 1))
    weights = np.stack([palm * 0.37, *weights], axis=1)
    weights /= weights.sum(axis=1, keepdims=True)
    a = quads.ravel()
    b = np.roll(quads, 1, axis=1).ravel()
    count = np.bincount(a, minlength=len(verts))[:, None]
    for _ in range(4):
        temp = np.zeros_like(weights)
        np.add.at(temp, a, weights[b])
        weights = (temp + weights * count) / np.maximum(count * 2, 1)
    return weights


def align(a, b):
    u, v = unit(a), unit(b)
    x, y, z = np.cross(u, v)
    skew = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.eye(3) + skew + skew @ skew / (1 + u @ v)


def pose(verts, chain, weights, targets, wrist, palm_tilt):
    # Millimetres. Both poses use the same joint indices and subdivision.
    rotation = align(np.array([0, 0, 1]), np.array(palm_tilt))
    result = (verts @ rotation.T + wrist) * weights[:, 0, None]
    for i, path in enumerate(targets):
        for j, (c, d) in enumerate(itertools.pairwise(path)):
            a, b = chain[i, j : j + 2]
            u = unit(b - a)
            m = align(b - a, d - c) @ (
                np.eye(3)
                + (np.linalg.norm(d - c) / np.linalg.norm(b - a) - 1) * np.outer(u, u)
            )
            result += ((verts - a) @ m.T + c) * weights[:, 3 * i + j + 1, None]
    return result


def around_bowl():
    # Index finger around lip, next two around the narrower bowl, little
    # finger tucked towards the foot. Thumb opposes them on the far side.
    targets = [[[46, 11, -53], [31, 21, -57], [3, 24, -51], [-19, 22, -45]]]
    for y, radii, angles in [
        ([24, 24, 25, 22], [55, 53.5, 51, 49.6], [0.18, 0.65, 1.09, 1.57]),
        ([3, 5, 7, 5], [53, 47, 41, 37], [0.22, 0.85, 1.4, 2.01]),
        ([-16, -13, -11, -10], [48, 37, 26, 23], [0.12, 0.74, 1.36, 2.24]),
        ([-32, -31, -29, -28], [44, 35, 27, 24], [-0.08, 0.36, 0.81, 1.41]),
    ]:
        targets.append(
            np.column_stack((radii * np.cos(angles), y, radii * np.sin(angles)))
        )
    return np.array(targets)


def palm_up(fingers):
    # Modest arch beneath the foot. Index, middle and ring fingers touch
    # the bottom while the thumb lies clear of the other hand.
    out = fingers.copy()
    out[0] = [[-13, 23, 35], [-16, 39, 55], [-24, 46, 87], [-32, 45, 106]]
    for i in range(1, 5):
        out[i, :, 1] = np.linspace([0, 32, 9, -12, -30][i], [0, 30, 10, -9, -27][i], 4)
        out[i, :, 0] = [1, -2, -6, -14] if i < 4 else [1, -4, -11, -22]
    return out


def shade(verts, triangles):
    # Hemispherical occlusion at finger creases and palm.
    tree = BVHTree.FromPolygons(verts.tolist(), triangles.tolist(), all_triangles=True)
    normals = np.zeros_like(verts)
    a, b, c = verts[triangles].transpose(1, 0, 2)
    face_n = np.cross(b - a, c - a)
    for tri in triangles.T:
        np.add.at(normals, tri, face_n)
    result = []
    for p, n in zip(verts, normals):
        center = Vector(p)
        normal = Vector(n).normalized()
        u = normal.orthogonal().normalized()
        v = normal.cross(u)
        k = 1
        for i in range(20):
            z = ((i + 0.5) / 20) ** 0.5
            a = i * 2.399963
            d = normal * z + (u * np.cos(a) + v * np.sin(a)) * (1 - z * z) ** 0.5
            hit = tree.ray_cast(center + normal * 0.08, d, 23)[3]
            if hit is not None:
                k -= 0.05 * (1 - hit / 23)
        result.append(round(max(0.26, k) * 255))
    return result


def contact(verts, triangles):
    # Sample the gap between the fingers and the turned porcelain. The
    # table runs from the foot to the rim, in the lathe's angular order.
    tree = BVHTree.FromPolygons(verts.tolist(), triangles.tolist(), all_triangles=True)
    heights = np.arange(100)
    radii = np.interp(
        heights, [0, 6, 12, 27, 45, 56, 75, 99], [34, 34, 19, 12, 18, 36, 49, 54]
    )
    shadow = []
    for angle in np.arange(96) * np.pi / 48:
        for y, r in zip(heights, radii):
            # The right hand is reflected by the renderer.
            p = Vector(
                (-np.sin(angle) * r * 0.81, y * 0.81 - 47, np.cos(angle) * r * 0.81)
            )
            dist = tree.find_nearest(p)[3]
            shadow.append(round(255 * (1 - 0.73 * np.exp(-dist / 6.2))))
    return pack(shadow, "u1")


def generate(path):
    vertices, faces, chain = local_hand(*read(path))
    weights = finger_weights(vertices, faces, chain)
    palm = pose(vertices, chain, weights, palm_up(chain), [0, 0, 0], [0, 0, 1])
    hold = pose(
        vertices, chain, weights, around_bowl(), [65, -6, -78], [-0.16, 0.04, 1]
    )
    result = {}
    rest, rest_indices = subdivide(vertices, faces)
    for name, points, anchor in [
        ("hold", hold, [65, -6, -78]),
        ("offer", palm, [0, 0, 0]),
    ]:
        posed, indices = subdivide(points, faces)
        assert np.array_equal(indices, rest_indices)
        # Blend the natural forearm angle into a straight bind axis so the
        # wrist can turn in the local coordinate system of either hand.
        t = np.clip(-rest[:, 2] / 42, 0, 1)
        posed[:, 0] += t * (-rest[:, 2]) * 0.24
        posed[:, 1] += t * (-rest[:, 2]) * 0.03
        if name == "hold":
            # Keep the pads just on the fired ceramic surface. The profile
            # matches the 81% vessel scale and the local grip pivot.
            x, y, z = posed.T
            radius = (
                np.interp(
                    (y + 47) / 0.81,
                    [0, 6, 12, 27, 45, 56, 75, 99],
                    [34, 34, 19, 12, 18, 36, 49, 54],
                )
                * 0.81
            )
            ratio = np.maximum(1, (radius + 0.25) / np.maximum(0.1, np.hypot(x, z)))
            mask = (y > -47) & (y < 33)
            x[mask] *= ratio[mask]
            z[mask] *= ratio[mask]
            result["contact"] = contact(posed, indices)
            gap = np.hypot(
                np.maximum(np.hypot(x, z) - radius, 0),
                np.maximum(0, np.maximum(-47 - y, y - 33)),
            )
        ao = shade(posed, indices)
        shadow = 1 - 0.75 * np.clip((-rest[:, 2] - 3) / 47, 0, 1)
        if name == "hold":
            shadow *= 1 - 0.44 * np.exp(-gap / 4)
        result[name] = {
            "position": pack(np.rint(posed * 100), "<i2"),
            "shade": pack(np.asarray(ao) * shadow, "u1"),
            "anchor": anchor,
        }
        print(name, len(posed), "vertices", len(indices), "triangles")
    # Fingernails and knuckle colour are derived from the unposed hand.
    # Store the mask once, since the two hand shapes share topology.
    mask = np.zeros(len(rest))
    for finger in chain[1:]:
        a, b = finger[-2:]
        axis = unit(b - a)
        along = (rest - a) @ axis
        across = unit(np.cross(axis, [1, 0, 0]))
        normal = np.cross(across, axis)
        oval = ((along - np.linalg.norm(b - a) + 8) / 6.6) ** 2 + (
            ((rest - a) @ across) / 5.3
        ) ** 2
        mask = np.maximum(
            mask,
            np.clip(2.25 - oval * 1.7, 0, 1)
            * np.clip(((rest - a) @ normal - 2) / 2, 0, 1),
        )
    result["nail"] = pack(np.rint(mask * 255), "u1")
    result["index"] = pack(indices, "<u2")
    (ROOT / "assets" / "grip.js").write_text(
        "// MakeHuman hm08 (CC0), posed in grip.py.\nScroll.grip = "
        + json.dumps(result, separators=(",", ":"))
        + "\n",
        encoding="utf8",
    )


if __name__ == "__main__":
    generate(Path(sys.argv[-1]))
