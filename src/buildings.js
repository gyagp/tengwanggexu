Scroll.buildings = (() => {
  'use strict'
  const T = THREE
  const { sin, cos, PI } = Math
  const ink = 0x142634,
    red = 0x9a3824,
    gold = 0xf2ac57,
    teal = 0x15505a
  const cube = new T.BoxGeometry(),
    pole = new T.CylinderGeometry(0.5, 0.5, 1, 16)
  const timber = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  function bindAtlas(tex) {
    timber.map = tex
    timber.needsUpdate = true
  }
  const v = new T.Vector3(),
    q = new T.Quaternion(),
    zero = new T.Vector3(0, 1, 0)
  const sun = new T.Vector3(-0.62, 0.61, -0.48).normalize()
  // Bake sunlight, eave shadows and gilding into a single triangle batch per landmark.
  function masonry() {
    const pos = [],
      texcoords = [],
      colors = [],
      indices = []
    const color = new T.Color()
    function map(tile, u, v) {
      texcoords.push(((tile % 3) + 0.01 + 0.98 * u) / 3, 1 - (Math.floor(tile / 3) + 0.99 - 0.98 * v) / 2)
    }
    function add(g, x, y, z, w, h, d, tint, rot, lit = 0, tile = 5) {
      const p = g.attributes.position,
        n = g.attributes.normal
      const base = pos.length / 3
      color.set(tint)
      for (let i = 0; i < p.count; i++) {
        v.set(p.getX(i) * w, p.getY(i) * h, p.getZ(i) * d)
        if (rot) v.applyQuaternion(rot)
        pos.push(x + v.x, y + v.y, z + v.z)
        map(tile, g.attributes.uv.getX(i), g.attributes.uv.getY(i))
        v.fromBufferAttribute(n, i)
        if (rot) v.applyQuaternion(rot)
        const k = lit || 0.35 + 0.16 * v.y + Math.max(0, v.dot(sun)) * 1.15
        colors.push(color.r * k, color.g * k, color.b * (0.15 + 0.93 * k))
      }
      for (let i = 0; i < g.index.count; i++) indices.push(g.index.getX(i) + base)
    }
    function box(x, y, z, w, h, d, c, lit, tile) {
      add(cube, x, y, z, w, h, d, c, null, lit, tile)
    }
    function beam(a, b, r, c, lit = 0, round = false) {
      const [x, y, z] = a,
        [X, Y, Z] = b
      v.set(X - x, Y - y, Z - z)
      const length = v.length()
      q.setFromUnitVectors(zero, v.normalize())
      add(round ? pole : cube, (x + X) / 2, (y + Y) / 2, (z + Z) / 2, r, length, r, c, q, lit)
    }
    function quad(a, b, c, d, tint, k = 1, tile = 5, rect = [0, 0, 1, 1]) {
      const [l, t, r, bottom] = rect
      map(tile, l, t)
      map(tile, r, t)
      map(tile, r, bottom)
      map(tile, l, bottom)
      const i = pos.length / 3
      pos.push(...a, ...b, ...c, ...d)
      indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
      color.set(tint).multiplyScalar(k)
      for (let j = 0; j < 4; j++) colors.push(color.r, color.g, color.b)
    }
    function finish() {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(texcoords, 2))
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      geo.setIndex(indices)
      return new T.Mesh(geo, timber)
    }
    return { box, beam, quad, finish }
  }
  function side(i, x, y, z) {
    return [
      [x, y, z],
      [z, y, -x],
      [-x, y, -z],
      [-z, y, x],
    ][i]
  }
  const models = new Map()
  function pavilion(levels) {
    if (models.has(levels)) return models.get(levels).clone()
    const { box, beam, quad, finish } = masonry()
    for (let n = 0; n < levels; n++) {
      const y = n * 4.2,
        r = 6.65 - 0.47 * n,
        w = r - 1.57,
        top = n === levels - 1
      box(0, y, 0, 2 * r - 1, 0.5, 2 * r - 1, n ? 0x401b19 : 0x5d6265)
      box(0, y + 0.3, 0, 2 * r - 0.8, 0.12, 2 * r - 0.8, 0xb77947)
      box(0, y + 1.9, 0, 2 * w - 1.35, 3.1, 2 * w - 1.35, 0x3e2020)
      for (let s = 0; s < 4; s++) {
        const a = (x, h, z) => side(s, x, y + h, z)
        const across = (x1, x2, h, z, d, c, b) => beam(a(x1, h, z), a(x2, h, z), d, c, b)
        const panel = (x, q, y, h, z, tile, power) =>
          quad(a(x, y, z), a(q, y, z), a(q, h, z), a(x, h, z), 0xffffff, power, tile)
        panel(-r + 0.4, r - 0.4, -0.2, 0.24, r - 0.38, 1, 1.34)
        panel(-w, w, 2.92, 3.43, w + 0.39, 1, 1.25)
        for (let j = 0; j < 6; j++) {
          const x = -w + (2 * w * j) / 6,
            x2 = x + w / 3
          const z = w - 0.65
          const light = 0.45 + 0.56 * (0.5 + 0.5 * cos(13 * j + n * 4 + s))
          quad(
            a(x + 0.09, 0.83, z),
            a(x2 - 0.09, 0.83, z),
            a(x2 - 0.09, 2.91, z),
            a(x + 0.09, 2.91, z),
            0xffcf97,
            1.52 + light * 1.75,
            0,
          )
          panel(x, x2, 0.34, 0.82, z + 0.01, 1, 0.68)
          for (const dir of [-1, 1]) beam(a(x, 2.48, w), a(x + dir * 0.39, 2.93, w), 0.102, 0x8f582a)
          beam(a(x, 0.31, w), a(x, 3.45, w), 0.265, red, 0, true)
          for (const h of [0.47, 2.89, 3.15]) beam(a(x, h, w), a(x, h + 0.09, w), 0.293, gold, 0.67, true)
          for (let l = 0; l < 3; l++)
            across(
              x - 0.26 - l * 0.19,
              x + 0.26 + l * 0.19,
              3 + l * 0.17,
              w + 0.08 * l,
              0.17,
              l === 1 ? gold : teal,
            )
          if (j % 2 === 1 || levels >= 5) {
            const z = w + 0.58
            beam(a(x, 3.39, z), a(x, 2.89, z), 0.019, ink)
            beam(a(x, 2.92, z), a(x, 2.43, z), 0.32, 0xff611c, 2.6, true)
            beam(a(x, 2.88, z), a(x, 2.48, z), 0.357, 0xff972c, 2.15, true)
            for (const h of [2.41, 2.91]) beam(a(x, h, z), a(x, h + 0.04, z), 0.255, 0x743419, 0, true)
            beam(a(x, 2.4, z), a(x, 2.12, z), 0.029, 0xfd7625, 1)
          }
        }
        for (const h of [0.8, 2.91]) across(-w, w, h, w - 0.6, 0.066, red)
        for (const h of [0.5, 1.03]) across(0.52 - r, r - 0.52, h, r - 0.52, 0.114, red)
        for (let j = 0; j < 24; j++) {
          const x = (r - 0.52) * (j / 12 - 1)
          beam(a(x, 0.32, r - 0.52), a(x, j % 4 ? 1.02 : 1.23, r - 0.52), j % 4 ? 0.064 : 0.137, red)
          if (j % 4 === 0) beam(a(x, 1.21, r - 0.52), a(x, 1.29, r - 0.52), 0.156, gold, 0.98)
          beam(
            a(x, j % 2 ? 0.54 : 1, r - 0.52),
            a(x + (r - 0.52) / 12, j % 2 ? 1 : 0.54, r - 0.52),
            0.043,
            0x986132,
          )
        }
        across(-r, r, 3.36, r - 0.78, 0.29, teal)
        across(-r, r, 3.5, r - 0.75, 0.08, gold, 1)
        // Each tile course follows a concave roof surface with raised corners.
        const point = (u, t) => {
          const span = r + 1.02 - (top ? r + 0.94 : 2.39) * t
          const ridge = top ? r * 0.52 * t : 0
          return a(
            u * (span + (s % 2 ? 0 : ridge)),
            3.46 + (top ? 3.47 : 0.77) * (0.23 * t + 0.77 * t * t) + 1.33 * u ** 6 * (1 - t) ** 2,
            span + (s % 2 ? ridge : 0),
          )
        }
        const count = levels < 4 ? 36 : 72
        for (let j = 0; j < count; j++) {
          const u = (2 * j) / count - 1,
            next = u + 2 / count
          for (let k = 0; k < 6; k++) {
            const l = k / 6,
              h = (k + 1) / 6
            quad(
              point(u, l),
              point(next, l),
              point(next, h),
              point(u, h),
              j % 2 ? 0x223840 : 0x22353f,
              [0.78, 0.44, 1, 1.24][s] * (1.13 - 0.56 * h + 0.13 * sin(j * 37 + k * 0.3)),
            )
            if (!j) beam(point(u, l), point(u, h), 0.17, 0xad8445)
            if (levels >= 4 && (top || k % 2 === 0)) {
              const from = point(u, l),
                to = point(u, top ? h : (k + 2) / 6)
              from[1] += 0.036
              to[1] += 0.036
              beam(from, to, 0.064, 0x638189, 0.62 + 0.35 * cos(1.5 * s))
            }
          }
          beam(point(u, 0), point(next, 0), 0.158, ink)
          const trim = (u) => {
            const p = point(u, 0)
            p[1] -= 0.085
            return p
          }
          beam(trim(u), trim(next), 0.054, 0xe2a050, 0.8)
          if (j % 2 === 0) {
            const start = trim(u),
              end = a(u * (r - 0.64), 3.13, r - 0.64)
            beam(start, end, 0.096, 0x561e13)
          }
        }
        const corner = point(-1, 0)
        beam(corner, a(-r - 1.32, 5.44, r + 1.32), 0.118, 0xb6914b)
        beam(corner, a(-r - 1, 4.08, r + 1), 0.024, gold)
        beam(a(-r - 1, 4.16, r + 1), a(-r - 1, 3.93, r + 1), 0.18, gold, 0.83, true)
        beam(a(-r - 1, 3.94, r + 1), a(-r - 1, 3.54, r + 1), 0.035, 0xd14a16, 1)
        if (top && s % 2 === 0) {
          const half = r * 0.52 + 0.16
          across(-half, half, 7, 0, 0.28, ink)
          across(-half, half, 7.2, 0, 0.09, gold, 1)
          beam(a(-half, 7, 0), a(-half - 0.46, 7.76, 0), 0.206, 0xcc994b)
          beam(a(-half - 0.46, 7.76, 0), a(-half - 0.36, 8, 0), 0.116, gold)
        }
      }
    }
    const y = (levels - 1) * 4.2 + 7
    beam([0, y, 0], [0, y + 1.86, 0], 0.155, gold, 1, true)
    for (let i = 0; i < 4; i++) box(0, y + 0.36 * i, 0, 0.69 - 0.15 * i, 0.19, 0.69 - 0.15 * i, gold)
    const model = finish()
    models.set(levels, model)
    return model.clone()
  }
  function bridge() {
    const { quad, beam, box, finish } = masonry()
    for (let i = -3; i <= 3; i++) {
      const x = i * 21,
        r = i === 0 ? 9.45 : 8.5
      for (let j = 0; j < 32; j++) {
        const edge = (k, z, d = 0) => [
          x + (r + d) * cos((k * PI) / 32),
          1.04 + (r + d) * sin((k * PI) / 32),
          z,
        ]
        const a = edge(j, 3),
          b = edge(j + 1, 3)
        quad(a, b, edge(j + 1, -3), edge(j, -3), 0x615c56, 0.52, 3, [(j % 8) / 8, 0, ((j % 8) + 1) / 8, 1])
        for (const z of [-3, 3]) {
          const c = edge(j, z),
            d = edge(j + 1, z)
          quad(c, d, [d[0], 11.8, z], [c[0], 11.8, z], 0xcebf9e, 0.97, 3, [
            (j % 16) / 16,
            a[1] / 12,
            ((j % 16) + 1) / 16,
            1,
          ])
          quad(
            edge(j, z * 1.01),
            edge(j + 1, z * 1.01),
            edge(j + 1, z * 1.01, 0.88),
            edge(j, z * 1.01, 0.88),
            j % 2 ? 0x847769 : 0x928271,
          )
        }
      }
      for (const s of [-1, 1]) box(x + (s * (r + 10.51)) / 2, 5.3, 0, 10.51 - r, 13, 6, 0xbab09d, 0.86, 3)
      box(x, 11.9, 0, 21, 0.63, 6.86, 0x756759)
      for (const z of [-3.18, 3.18]) {
        beam([x - 10.5, 13.3, z], [x + 10.5, 13.3, z], 0.21, red)
        for (let j = 0; j < 14; j++) {
          const a = x - 10.5 + 1.5 * j
          box(a, 12.71, z, 0.22, 1.53, 0.22, red)
          box(a, 13.51, z, 0.26, 0.14, 0.26, gold)
          beam([a, 12.29, z], [a + 0.75, 13.17, z], 0.083, 0xaf6721)
          beam([a + 0.75, 13.17, z], [a + 1.5, 12.29, z], 0.083, 0xaf6721)
          if (j % 4 === 1) {
            beam([a, 12.2, z], [a, 10.98, z], 0.038, ink)
            beam([a, 11.43, z], [a, 10.55, z], 0.55, 0xff7719, 2.3, true)
            beam([a, 10.55, z], [a, 9.9, z], 0.07, red)
          }
        }
      }
    }
    return finish()
  }
  function corridor() {
    const { box, beam, quad, finish } = masonry()
    // Open end faces south. Reflected amber between the long floorboards.
    for (let i = 0; i < 36; i++) {
      const x = (i - 17.5) * 0.56
      box(
        x,
        -0.18,
        20,
        0.555,
        0.35,
        72,
        0x582b1c,
        0.48 + 0.21 * cos(i * 15) + 0.53 * Math.exp(-((x - 2) ** 2) / 6),
      )
    }
    for (let i = 0; i < 9; i++) {
      const z = 50 - i * 8
      for (const s of [-1, 1]) {
        const x = s * 4.8
        beam([x, 0, z], [x, 8, z], 0.84, red, 0, true)
        for (const h of [0.2, 0.51, 6.2, 6.44, 6.7])
          beam([x, h, z], [x, h + 0.1, z], 0.92, gold, 0.69, true)
        for (let j = 0; j < 5; j++) {
          box(
            x,
            6.83 + j * 0.23,
            z,
            1.25 + 0.52 * j,
            0.22,
            1.28 + 0.42 * j,
            j % 2 ? 0xc6a773 : 0x93c5bb,
            1.3,
            1,
          )
        }
        for (const dir of [-1, 1]) {
          beam([x, 5.91, z], [x + dir * 1.93, 7.51, z], 0.27, 0x893d19)
          beam([x, 6.11, z], [x + dir * 1.8, 7.44, z], 0.086, gold)
          beam([x, 5.99, z], [x, 7.53, z + dir * 2.3], 0.31, teal)
        }
        for (const h of [0.19, 1.14]) box(x, h, z, 0.21, 0.11, 8, gold, 0.75)
        for (let j = 0; j < 8; j++) {
          const zz = z + j
          for (const d of [-1, 1]) beam([x, 0.26, zz + 0.5 + 0.43 * d], [x, 0.92, zz + 0.5], 0.058, gold)
        }
        box(x, 1, z, 0.12, 0.15, 8, red)
        for (let j = 0; j < 16; j++) box(x, 0.51, z + j * 0.5, 0.081, 1, 0.081, 0x7f3420)
      }
      for (let k = -3; k <= 3; k++) box(k * 2, 7.63, z, 2, 0.79, 1.12, 0xffffff, 1.4, 1)
      for (const h of [7.35, 7.93]) box(0, h, z, 14, 0.073, 1.18, gold, 0.65)
      for (let j = -14; j <= 14; j++) box(j * 0.48, 8.14, z, 0.18, 0.27, 8, red)
      for (let j = -1; j <= 1; j++)
        for (let k = 0; k < 2; k++) {
          const x = j * 3,
            t = z - 2 + 4 * k
          box(x, 8.03, t, 2.97, 0.14, 3.91, 0xdecbb8, 1.2, 1)
          for (const s of [-1, 1]) box(x + s * 1.48, 7.89, t, 0.075, 0.19, 3.99, gold)
        }
    }
    box(0, 8.4, 18, 17, 0.4, 72, 0x361916)
    return finish()
  }

  return { bindAtlas, masonry, pavilion, bridge, corridor }
})()
