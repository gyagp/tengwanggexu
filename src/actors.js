Scroll.actors = (() => {
  'use strict'
  const handsData = Scroll.hands
  const portraits = Scroll.portraits
  const T = THREE
  const { sin, cos, PI } = Math
  const V = (...p) => new T.Vector3(...p)
  function add(parent, obj, x = 0, y = 0, z = 0) {
    parent.add(obj)
    obj.position.set(x, y, z)
    return obj
  }
  const group = (parent, ...p) => add(parent, new T.Group(), ...p)
  const material = (color, extra) =>
    new T.MeshStandardMaterial({ color, roughness: 0.79, ...extra })
  const brass = material(0xad7335, { metalness: 0.42, roughness: 0.32 })
  const black = material(0x171623),
    hair = material(0x170f11),
    ivory = material(0xf5e4c2),
    jade = material(0x6fbbb3),
    skin = material(0xb97e64, { side: T.DoubleSide, roughness: 0.68 })
  const sphere = new T.SphereGeometry(1, 32, 20)
  const cube = new T.BoxGeometry()
  function ball(parent, mat, x, y, z, w, h, d) {
    const obj = add(parent, new T.Mesh(sphere, mat), x, y, z)
    obj.scale.set(w, h, d)
    return obj
  }
  function block(parent, mat, x, y, z, w, h, d) {
    const obj = add(parent, new T.Mesh(cube, mat), x, y, z)
    obj.scale.set(w, h, d)
    return obj
  }
  function rod(parent, mat, a, b, r, s = r, n = 16) {
    const dir = b.clone().sub(a)
    const obj = add(
      parent,
      new T.Mesh(new T.CylinderGeometry(s, r, dir.length(), n), mat),
      ...a.clone().lerp(b, 0.5).toArray(),
    )
    obj.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize())
    return obj
  }
  function line(parent, mat, r, ...points) {
    const path = new T.CatmullRomCurve3(points.map((p) => V(...p)))
    return add(parent, new T.Mesh(new T.TubeGeometry(path, points.length * 5, r, 8), mat))
  }
  // Sections are ordered from hem to collar. Offset and radius vary down
  // the garment so folds bunch at the sash and broaden over the knees.
  function garment(parent, mat, sections, fold = 0) {
    const shape = new T.PlaneGeometry(1, 1, 64, sections.length - 1)
    const p = shape.attributes.position
    sections.forEach(([y, w, d, z = 0], j) => {
      for (let i = 0; i <= 64; i++) {
        const a = (2 * PI * i) / 64
        const k = 1 + fold * (sin(a * 16 + 2 * y) * 0.54 + sin(a * 23 - y * 3) * 0.31 + sin(a * 9 + y))
        p.setXYZ(j * 65 + i, sin(a) * w * k, y, z + d * cos(a) * k)
      }
    })
    shape.computeVertexNormals()
    return add(parent, new T.Mesh(shape, mat))
  }
  // The fitted relief is in metres. The rear hemisphere joins the temple
  // and jaw at the last measured depth on each horizontal section.
  function head(parent, imgs, id, poet) {
    const index = [0, 1, 2, 5, 3, 4, 5, 3][id]
    const model = portraits[index]
    const atlas = imgs[['poetskin', 'courtfaces', 'generalface'][index >> 1]]
    const root = group(parent, 0, 0.617, 0.032)
    const { mid, scale, widths, depth, bottom, eyes, mouth } = model
    const count = 144
    const geo = new T.PlaneGeometry(1, 1, count, widths.length - 1)
    const { position, uv } = geo.attributes
    const colours = [],
      blink = [],
      smile = [],
      brows = []
    const gauss = (x, y) => Math.exp(-x * x - y * y)
    const col = new T.Color()
    const uvx = (x) => 0.5 * (index % 2) + (mid[0] + x / scale) / atlas.image.width
    const uvy = (y) => 1 - (mid[1] - y / scale) / atlas.image.height
    for (let j = 0; j < widths.length; j++) {
      const w = widths[j] * 1e-5
      const y = bottom + ((0.101 - bottom) * j) / (widths.length - 1)
      for (let i = 0; i <= count; i++) {
        const k = j * (count + 1) + i
        let x,
          z,
          tx,
          ty = y
        if (i <= 96) {
          x = w * sin(((i - 48) * PI) / 96)
          z = depth[j * 97 + i] * 1e-5
          tx = x
          if (poet && y > 0.037) ty += 0.01 * T.MathUtils.smoothstep(y, 0.037, 0.084)
          const side = T.MathUtils.smoothstep(Math.abs(i - 48), 31, 48)
          const edge =
            1.08 -
            0.36 * side -
            0.21 * T.MathUtils.smoothstep(y, 0.04, 0.09) -
            0.2 * (1 - T.MathUtils.smoothstep(y, bottom, bottom + 0.014))
          col.setRGB(edge, edge, edge)
          const e = eyes[x < 0 ? 0 : 1],
            dx = x - e[0],
            dy = y - e[1]
          // Upper and lower lids slide over the corneal arc and meet slightly
          // below the pupil. Do not squeeze the iris texture with the eyelids.
          if (Math.abs(dx) < 0.019 && Math.abs(dy) < 0.014) {
            const lid = 1 - T.MathUtils.smoothstep(Math.abs(dx), 0.007, 0.017)
            const b = lid * (1 - T.MathUtils.smoothstep(Math.abs(dy), 0.005, 0.014))
            blink.push([k, y, z, uvy(ty), b, dy, uvx(tx), gauss(dx / 0.009, dy / 0.0057)])
          }
          if (dy > 0.008 && dy < 0.042) brows.push([k, y, gauss(dx / 0.023, (dy - 0.021) / 0.009)])
          const [mx, my] = mouth[x < 0 ? 1 : 2]
          if (Math.abs(y - my) < 0.038) smile.push([k, x, y, gauss((x - mx) / 0.016, (y - my) / 0.018)])
        } else {
          const a = ((i - 96) * PI) / 48
          x = w * cos(a)
          const b = depth[j * 97 + 96],
            end = depth[j * 97]
          z =
            (b + ((end - b) * a) / PI) * 1e-5 -
            w * 1.84 * sin(a) * T.MathUtils.smoothstep(y, bottom, -0.046)
          const fade = 1 - T.MathUtils.smoothstep(y, -0.092, -0.035)
          tx = Math.sign(x) * w * 0.98
          ty = y
          col.setScalar(0.11 + 0.34 * fade)
        }
        colours.push(...col.toArray())
        position.setXYZ(k, x, y, z)
        uv.setXY(k, uvx(tx), uvy(ty))
      }
    }
    // Winding of the fitted grid runs from chin to forehead.
    const idx = geo.index.array
    for (let i = 0; i < idx.length; i += 3) {
      const v = idx[i]
      idx[i] = idx[i + 1]
      idx[i + 1] = v
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
    geo.computeVertexNormals()
    const faceMat = material(0xfff8f2, {
      map: atlas,
      vertexColors: true,
      roughness: 0.54,
      side: T.DoubleSide,
    })
    add(root, new T.Mesh(geo, faceMat))
    root.userData.lips = V(...mouth[0])
    root.userData.expression = (t, tilt, joy = 0) => {
      const phase = 1.41 * t + 0.76 * sin(t * 0.51) + index * 1.31
      const amount = Math.max(0, cos(phase)) ** 148
      const close = Math.min(1, amount + Math.max(tilt, 0) * 0.84)
      const look = 0.0013 * Math.tanh(4 * sin(1.08 * t + index)) + 0.0006 * sin(0.7 * t)
      const gaze = 0.0021 * Math.tanh(3 * tilt) + 0.00055 * sin(2 * t + 0.6)
      const brow = 0.0013 * sin(0.84 * t + index) - 0.001 * close + 0.0009 * joy
      for (const [k, y, w] of brows) position.setY(k, y + brow * w)
      for (const [k, y, z, v, strength, dy, u, iris] of blink) {
        const b = close * strength
        position.setY(k, y - (dy + 0.0014) * b * 0.92)
        position.setZ(k, z + 0.0012 * b)
        uv.setX(k, u + (look * iris * (1 - b)) / (scale * atlas.image.width))
        uv.setY(
          k,
          v + (Math.sign(dy + 0.0014) * b * 0.0059 + gaze * iris * (1 - b)) / (scale * atlas.image.height),
        )
      }
      for (const [k, x, y, s] of smile) {
        position.setX(k, x + Math.sign(x) * s * joy * 0.0017)
        position.setY(k, y + s * joy * 0.0024)
      }
      position.needsUpdate = uv.needsUpdate = true
    }
    for (const s of [-1, 1]) {
      const ear = group(root, s * 0.073, -0.022, 0.001)
      ear.rotation.y = s * 0.72
      const shell = new T.SphereGeometry(1, 30, 28)
      const { position: p, uv } = shell.attributes
      for (let j = 0; j < p.count; j++) {
        const x = p.getX(j),
          y = p.getY(j),
          z = p.getZ(j)
        p.setXYZ(
          j,
          0.014 * x + s * 0.004 * y,
          y * 0.029,
          z * (0.008 + 0.003 * sin(6 * y) - 0.003 * cos(x * 5)),
        )
        uv.setXY(j, uvx(s * 0.08 + x * 0.006 + s * y * 0.004), uvy(-0.023 + 0.022 * y))
      }
      shell.computeVertexNormals()
      add(ear, new T.Mesh(shell, material(0xf4dbcc, { map: atlas })))
    }
    hairStyle(root, poet, index)
    return root
  }

  function hairStyle(root, poet, index) {
    const cap = material(0x18161b, { roughness: 0.89 })
    ball(root, hair, 0, 0.019, -0.058, 0.083, 0.109, 0.085)
    ball(root, hair, 0, 0.087, -0.022, 0.081, 0.052, 0.103)
    const strands = [],
      colors = []
    let state = index + 993
    const rand = () => (state = (state * 16807) % 2147483647) / 2147483647
    function strand(points, color) {
      const curve = new T.CatmullRomCurve3(points)
      let last = curve.getPoint(0)
      for (let j = 1; j <= 14; j++) {
        const p = curve.getPoint(j / 14)
        strands.push(...last.toArray(), ...p.toArray())
        colors.push(...color.toArray(), ...color.toArray())
        last = p
      }
    }
    const strandColor = new T.Color()
    for (const side of [-1, 1]) {
      const lock = ball(root, hair, side * 0.071, 0.039, 0.009, 0.011, 0.057, 0.033)
      lock.rotation.z = side * 0.047
      for (let j = 0; j < 570; j++) {
        const a = rand()
        const x = side * (0.075 * a)
        const top = 0.085 - 0.026 * a * a + 0.012 * rand() + 0.003 * sin(11 * a)
        const f = rand()
        strandColor.setHex(f > 0.94 ? 0x493327 : f > 0.66 ? 0x241811 : 0x100e0f)
        strand(
          [
            V(x, top, 0.086 - 0.053 * a * a + 0.005 * rand()),
            V(x * 1.04, top + 0.011, 0.084 - 0.054 * a * a),
            V(x * 0.97, 0.141 - a * a * 0.042, 0.028),
            V(x * 0.68, 0.142, -0.036),
            V(x * 0.24, 0.13, -0.089),
          ],
          strandColor,
        )
      }
      if (index === 1 || index === 4 || index === 2) {
        for (let j = 0; j < 270; j++) {
          const a = rand(),
            x = side * 0.049 * a,
            y = -0.104 + 0.023 * a - 0.013 * rand()
          const h =
            (index === 2 ? 0.039 : index === 1 ? 0.027 : 0.032) *
            (0.7 + 0.44 * rand()) *
            (1 - 0.62 * a * a)
          const z = 0.073 - 0.026 * a * a + 0.004 * rand()
          strandColor.setHex(
            rand() < (index === 1 ? 0.14 : 0.052) ? 0x786a58 : rand() > 0.5 ? 0x39251a : 0x1b110c,
          )
          strand(
            [
              V(x, y, z),
              V(x * 0.96, y - 0.012, z + 0.002),
              V(x * 0.84, y - h * 0.7, z - 0.006),
              V(x * 0.64 + 0.002 * sin(j), y - h, z - 0.01),
            ],
            strandColor,
          )
        }
      }
    }
    if (poet) {
      ball(root, hair, 0, 0.15, -0.04, 0.049, 0.049, 0.055)
      for (let j = 0; j < 420; j++) {
        const a = j * 0.113,
          r = 0.049 + 0.003 * sin(j * 1.72)
        strandColor.setHex(j % 12 ? 0x181313 : 0x523b27)
        strand(
          [
            V(0.03 * sin(a), 0.131, 0.03 * cos(a) - 0.04),
            V(r * sin(a), 0.164, r * cos(a) - 0.04),
            V(0.034 * sin(a + 0.13), 0.19, 0.034 * cos(a + 0.13) - 0.04),
            V(0.012 * sin(a), 0.199, -0.04),
          ],
          strandColor,
        )
      }
      rod(root, brass, V(0, 0.135, -0.04), V(0, 0.15, -0.04), 0.05, 0.053, 48)
      rod(root, jade, V(-0.109, 0.143, -0.038), V(0.12, 0.163, -0.038), 0.0026, 0.0045)
      ball(root, jade, 0.112, 0.163, -0.038, 0.012, 0.007, 0.009)
      for (const s of [-1, 1]) {
        line(
          root,
          hair,
          0.001,
          [s * 0.068, 0.071, 0.044],
          [s * 0.079, 0.04, 0.032],
          [s * 0.076, -0.006, 0.037],
          [s * 0.077, -0.033, 0.033],
        )
      }
      const ribbons = []
      for (const s of [-1, 1]) {
        const knot = group(root, s * 0.024, 0.132, -0.095)
        const ribbon = new T.PlaneGeometry(0.017, 0.345, 3, 29)
        const p = ribbon.attributes.position
        for (let k = 0; k < p.count; k++) {
          const u = 1 - ribbon.attributes.uv.getY(k)
          p.setXYZ(k, p.getX(k) + 0.023 * sin(u * 6 + s), -0.345 * u, 0.029 * sin(u * 10 + s))
        }
        ribbon.computeVertexNormals()
        add(knot, new T.Mesh(ribbon, material(0x18302d, { side: T.DoubleSide })))
        ribbons.push(knot)
      }
      root.userData.sway = (t) =>
        ribbons.forEach((r, i) =>
          r.rotation.set(0.36 + 0.15 * sin(2 * t + i), 0.15, 0.33 * sin(t * 1.34 + i)),
        )
    } else {
      ball(root, cap, 0, 0.113, -0.026, 0.104, 0.066, 0.133)
      const band = rod(root, cap, V(0, 0.066, -0.009), V(0, 0.119, -0.009), 0.093, 0.103, 52)
      const piping = material(0x302420, { roughness: 0.65 })
      for (const y of [0.07, 0.103, 0.116]) {
        const seam = add(
          root,
          new T.Mesh(new T.TorusGeometry(0.094 + (y - 0.07) * 0.18, 0.0013, 6, 64), piping),
          0,
          y,
          -0.009,
        )
        seam.rotation.x = PI / 2
        seam.scale.y = 1.26
      }
      band.scale.z = 1.26
      for (const s of [-1, 1]) {
        ball(root, cap, s * 0.039, 0.151, -0.068, 0.058, 0.039, 0.079)
        line(
          root,
          cap,
          0.012,
          [s * 0.056, 0.096, -0.097],
          [s * 0.135, 0.093, -0.144],
          [s * 0.179, 0.067, -0.181],
          [s * 0.19, 0.018, -0.228],
        )
      }
      if (index === 1 || index === 4) {
        ball(root, brass, 0, 0.092, 0.111, 0.012, 0.014, 0.003)
        ball(root, jade, 0, 0.092, 0.114, 0.008, 0.011, 0.003)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(strands, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    root.add(
      new T.LineSegments(
        geo,
        new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6 }),
      ),
    )
  }

  function cup(parent) {
    const obj = group(parent)
    const porcelain = material(0xb2c8ae, { roughness: 0.23 })
    const profile = [
      [0.001, 0],
      [0.034, 0],
      [0.034, 0.006],
      [0.019, 0.012],
      [0.012, 0.027],
      [0.018, 0.045],
      [0.036, 0.056],
      [0.049, 0.075],
      [0.054, 0.099],
      [0.049, 0.099],
      [0.042, 0.072],
      [0.027, 0.056],
      [0.001, 0.051],
    ]
    add(
      obj,
      new T.Mesh(
        new T.LatheGeometry(
          profile.map((p) => new T.Vector2(...p)),
          36,
        ),
        porcelain,
      ),
    )
    const rim = add(obj, new T.Mesh(new T.TorusGeometry(0.052, 0.0012, 8, 56), brass), 0, 0.099, 0)
    rim.rotation.x = PI / 2
    const wine = rod(
      obj,
      material(0x471a08, { roughness: 0.17 }),
      V(0, 0.087, 0),
      V(0, 0.089, 0),
      0.047,
      0.047,
      48,
    )
    obj.userData.surface = (angle) => {
      wine.rotation.x = -angle
      const tilt = Math.abs(Math.sin(angle))
      wine.position.y = 0.089 - tilt * 0.033
      wine.scale.set(1 - tilt * 0.31, 1, 1 - tilt * 0.16)
    }
    return obj
  }
  function tailored(parent, mat, sections, front, fold = 0.04) {
    const rings = 50,
      n = 96
    const g = new T.PlaneGeometry(1, 1, n, rings)
    const { position: p, uv } = g.attributes
    const shade = []
    const curve = new T.CatmullRomCurve3(sections.map(([y, w, d]) => V(w, y, d)))
    for (let j = 0; j <= rings; j++) {
      const f = j / rings
      const { x: w, y, z: d } = curve.getPointAt(f)
      for (let i = 0; i <= n; i++) {
        const k = j * (n + 1) + i
        const a = (i / n - 0.5) * 2 * PI
        const wave = 0.84 * sin(12 * a + 4 * f) + 0.45 * sin(19 * a + 7 * f) + 0.52 * sin(26 * a + f * 3)
        const r = 1 + fold * wave * (1 - 0.64 * f)
        const x = sin(a) * w * r,
          z = cos(a) * d * r
        const neck = T.MathUtils.smoothstep(y, 0.347, 0.491)
        const plunge = front ? 0.041 * neck * Math.max(0, cos(a)) ** 5 : 0
        p.setXYZ(k, x, y - plunge, z)
        const u = front ? 0.5 + x * 0.92 : i / n
        uv.setXY(k, u, front ? 0.06 + 0.881 * T.MathUtils.clamp(y / 0.494, 0, 1) : f)
        const light = (0.83 + 0.09 * wave) * (1 - 0.27 * neck)
        shade.push(light, light, light)
      }
    }
    g.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
    g.computeVertexNormals()
    return add(parent, new T.Mesh(g, mat))
  }
  function costume(body, root, imgs, color, standing) {
    const tint = new T.Color(color)
    const silken = (map, amount) =>
      material(tint.clone().multiplyScalar(amount), {
        map,
        bumpMap: map,
        bumpScale: 0.0009,
        side: T.DoubleSide,
        vertexColors: true,
        roughness: 0.62,
      })
    const torso = silken(imgs.silktailor, 2.4),
      robe = silken(imgs.sleevesilk, 1.79)
    const trim = material(tint.clone().multiplyScalar(0.46), { side: T.DoubleSide })
    const skirt = standing
      ? [
          [0.032, 0.338, 0.24],
          [0.22, 0.314, 0.213],
          [0.64, 0.223, 0.17],
          [0.97, 0.181, 0.136],
        ]
      : [
          [0.037, 0.348, 0.32],
          [0.118, 0.335, 0.289],
          [0.22, 0.306, 0.265],
          [0.35, 0.176, 0.144],
        ]
    tailored(root, robe, skirt, false, 0.057)
    tailored(
      body,
      torso,
      [
        [-0.034, 0.179, 0.13],
        [0.049, 0.17, 0.128],
        [0.208, 0.196, 0.153],
        [0.339, 0.216, 0.132],
        [0.404, 0.213, 0.1],
        [0.44, 0.152, 0.081],
        [0.463, 0.089, 0.075],
        [0.481, 0.069, 0.074],
      ],
      true,
      0.035,
    )
    // Project the neck from below the jaw of the original portrait. Collar
    // pressure and the shadow of the jaw darken the sides of the throat.
    const neck = garment(
      body,
      material(0xf1dccf, { map: imgs.poetskin, side: T.DoubleSide, vertexColors: true }),
      [
        [0.396, 0.058, 0.053],
        [0.446, 0.063, 0.072],
        [0.46, 0.055, 0.064],
        [0.483, 0.052, 0.064],
        [0.51, 0.054, 0.067],
        [0.55, 0.063, 0.074],
        [0.591, 0.068, 0.075],
      ],
    )
    const c = []
    const { position: np, uv: nt } = neck.geometry.attributes
    for (let i = 0; i < np.count; i++) {
      const f = T.MathUtils.clamp((np.getY(i) - 0.445) / 0.069, 0, 1)
      const angle = ((i % 65) * PI) / 32
      const b = (0.41 + 0.44 * sin(PI * f)) * (0.74 + 0.25 * cos(angle))
      const tendon = 0.0024 * cos(8 * angle + 2 * f) * sin(PI * f)
      np.setZ(i, np.getZ(i) + tendon + 0.011 * f)
      nt.setXY(i, 0.25 + sin(angle) * 0.086, 0.016 + 0.081 * f)
      c.push(b, b, b)
    }
    neck.geometry.setAttribute('color', new T.Float32BufferAttribute(c, 3))
    neck.geometry.computeVertexNormals()
    const collar = material(0xab9579, { side: T.DoubleSide })
    for (const s of [-1, 1]) {
      const path = [
        [s * 0.046, 0.499, -0.054],
        [s * 0.067, 0.486, -0.007],
        [s * 0.061, 0.459, 0.076],
        [s * 0.034, 0.391, 0.126],
        [s * -0.011, 0.309, 0.146],
        [-s * 0.084, 0.18, 0.149],
        [-s * 0.131, 0.058, 0.098],
      ]
      const ends = s === 1 ? 7 : 5
      const strip = new T.CatmullRomCurve3(path.slice(0, ends).map((p) => V(...p)))
      const geo = new T.PlaneGeometry(1, 1, 6, 34)
      const attr = geo.attributes.position
      const colors = []
      const palette = [
        collar.color,
        collar.color,
        trim.color,
        trim.color,
        brass.color,
        trim.color,
        trim.color,
      ]
      for (let j = 0; j <= 34; j++) {
        const f = j / 34,
          a = strip.getPoint(f),
          tangent = strip.getTangent(f)
        const normal = V(a.x * 0.64, 0.041 * (1 - f), a.z).normalize()
        const width = tangent.cross(normal).normalize()
        for (let k = 0; k <= 6; k++) {
          const b = a
            .clone()
            .addScaledVector(width, s * [0.009, 0.003, 0.002, -0.017, -0.018, -0.019, -0.032][k])
          b.addScaledVector(normal, 0.005 + 0.004 * sin((PI * k) / 6) + (s === 1 ? 0.004 : 0))
          attr.setXYZ(j * 7 + k, b.x, b.y, b.z)
          colors.push(...palette[k].toArray())
        }
      }
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      geo.computeVertexNormals()
      add(body, new T.Mesh(geo, material(0xffffff, { side: T.DoubleSide, vertexColors: true })))
    }
    garment(body, black, [
      [-0.014, 0.186, 0.15],
      [0.044, 0.183, 0.145],
    ])
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.314
      const buckle = group(body, 0.185 * sin(a), 0.015, 0.15 * cos(a))
      buckle.rotation.y = a
      block(buckle, brass, 0, 0, 0, 0.037, 0.029, 0.005)
      block(buckle, jade, 0, 0, 0.003, 0.029, 0.021, 0.005)
    }
    if (standing) {
      for (const s of [-1, 1]) ball(root, black, s * 0.127, 0.038, 0.108, 0.068, 0.042, 0.147)
      line(root, brass, 0.003, [0.129, 0.964, 0.11], [0.197, 0.794, 0.146], [0.21, 0.655, 0.149])
      ball(root, jade, 0.21, 0.655, 0.149, 0.03, 0.039, 0.012)
    }
    return { robe, trim }
  }

  const handsCache = new Map()
  function hand(parent, s, mode, imgs) {
    const kind =
      mode === 'cup' && s === -1
        ? 'cup'
        : s === 1 && ['brush', 'bow', 'rest'].includes(mode)
          ? 'open'
          : 'grip'
    const data = handsData[kind]
    const root = group(parent)
    const palm = group(root)
    palm.scale.x = s
    if (!handsCache.has(kind)) {
      const unpack = (v) => Uint8Array.from(atob(v), (c) => c.charCodeAt(0))
      const positions = Float32Array.from(new Int16Array(unpack(data.vertices).buffer), (v) => v * 0.00001)
      const colors = [],
        uv = []
      const geom = new T.BufferGeometry()
      const shade = unpack(data.shade)
      for (let i = 0; i < shade.length; i++) {
        const x = positions[3 * i],
          y = positions[3 * i + 1],
          z = positions[3 * i + 2]
        const a = shade[i] / 255
        colors.push(a, a * 0.92, a * 0.9)
        // Use the same skin grain and pigmentation as the forehead.
        uv.push(0.25 + x * 0.97 + z * 0.23, 0.656 + y * 0.63 + z * 0.075)
      }
      geom.setAttribute('position', new T.BufferAttribute(positions, 3))
      geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      geom.setIndex(new T.BufferAttribute(new Uint16Array(unpack(data.index).buffer), 1))
      geom.computeVertexNormals()
      handsCache.set(kind, geom)
    }
    add(
      palm,
      new T.Mesh(
        handsCache.get(kind),
        material(0xdecdc6, { vertexColors: true, map: imgs.poetskin, side: T.DoubleSide }),
      ),
    )
    const nail = material(0xc68879, { roughness: 0.47 })
    for (const [ax, ay, az, bx, by, bz, r] of data.nails) {
      const along = V(bx - ax, by - ay, bz - az).normalize()
      const normal = along
        .clone()
        .cross(V(0, -1, 0))
        .normalize()
      const p = V(bx, by, bz)
        .addScaledVector(normal, r * 0.77)
        .addScaledVector(along, -3.3)
        .multiplyScalar(0.001)
      const n = ball(palm, nail, ...p.toArray(), 0.006, r * 0.00057, 0.00125)
      n.quaternion.setFromUnitVectors(V(1, 0, 0), along)
    }
    const anchor = V(...data.anchor).multiplyScalar(0.001)
    anchor.x *= s
    root.userData.wrist = anchor
    if (kind === 'open') root.rotation.z = -s * 1.39
    return root
  }

  // A swept elliptical section follows shoulder, elbow and wrist each frame.
  function sleeve(root, cloth, trim, s, standing) {
    const segments = 20,
      n = 32
    const geo = new T.PlaneGeometry(1, 1, n, segments)
    const p = geo.attributes.position
    const colors = []
    for (let j = 0; j <= segments; j++)
      for (let i = 0; i <= n; i++) {
        const k = j * (n + 1) + i
        geo.attributes.uv.setXY(k, j / segments, i / n)
        const b = 0.62 + 0.42 * cos((i / n) * 2 * PI)
        colors.push(b, b, b)
      }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    const mesh = add(root, new T.Mesh(geo, cloth))
    mesh.frustumCulled = false
    const cuff = group(root)
    // Roll the cloth back inside the sleeve. The deepest rings stay in shade.
    const rings = [
      [-0.035, 0.065, 0],
      [-0.008, 0.067, 0],
      [0.004, 0.066, 0],
      [0.006, 0.066, 1],
      [0.008, 0.066, 0],
      [0.019, 0.064, 0],
      [0.021, 0.062, 0],
      [0.019, 0.058, 0],
      [0.016, 0.053, 2],
      [0.029, 0.05, 2],
      [0.03, 0.047, 2],
      [0.025, 0.045, 3],
      [-0.013, 0.037, 3],
      [-0.025, 0.009, 3],
    ]
    const shell = new T.PlaneGeometry(1, 1, 64, rings.length - 1)
    const shades = []
    const palette = [trim.color, brass.color, new T.Color(0xb39d7a), new T.Color(0x361b13)]
    rings.forEach(([y, r, m], j) => {
      for (let i = 0; i <= 64; i++) {
        const a = (i * PI) / 32,
          b = 0.65 + 0.28 * sin(a * 5) + 0.09 * cos(a * 3)
        const w = r * (1 + 0.07 * cos(5 * a) + 0.041 * sin(8 * a))
        shell.attributes.position.setXYZ(j * 65 + i, w * sin(a), y + 0.004 * sin(a * 3), w * cos(a) * 1.25)
        shades.push(...palette[m].clone().multiplyScalar(b).toArray())
      }
    })
    shell.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
    shell.computeVertexNormals()
    add(cuff, new T.Mesh(shell, material(0xffffff, { side: T.DoubleSide, vertexColors: true })))
    ball(cuff, material(0x623a2c), 0, -0.012, 0, 0.025, 0.045, 0.026)
    const shoulder = V(s * 0.142, 0.354, 0)
    return (target, t) => {
      const elbow = V(s * 0.3, 0.114 + target.y * 0.21, target.z * 0.54)
      const axis = target.clone().sub(elbow).normalize()
      const stop = target.clone().addScaledVector(axis, -0.029)
      const path = new T.QuadraticBezierCurve3(
        shoulder,
        elbow.clone().multiplyScalar(1.6).sub(shoulder.clone().lerp(stop, 0.5).multiplyScalar(0.6)),
        stop,
      )
      const across = V(0, 1, 0),
        norm = V(),
        v = V(),
        up = V()
      for (let j = 0; j <= segments; j++) {
        const f = j / segments
        const center = path.getPoint(f)
        const tangent = path.getTangent(f)
        norm.crossVectors(across, tangent).normalize()
        up.crossVectors(tangent, norm).normalize()
        const rad = 0.089 + 0.022 * sin(PI * f) - 0.033 * f
        for (let i = 0; i <= n; i++) {
          const a = (i / n) * 2 * PI
          const k =
            rad *
            (1 +
              0.076 * sin(9 * a + f * 6 + t * 0.19) +
              0.061 * cos(f * PI * 8 + sin(a) * 3) +
              0.029 * sin(13 * a + f * 11))
          v.copy(center)
            .addScaledVector(norm, k * sin(a))
            .addScaledVector(up, cos(a) * k * (1 + 0.28 * f))
          v.y -= sin(f * PI) * (0.095 + 0.008 * sin(t * 1.4 + s)) * (1 - cos(a))
          // Resolve cloth against the desktop in seat space even during a bow.
          if (!standing) {
            const h = cos(root.rotation.x) * v.y - sin(root.rotation.x) * v.z
            const z = sin(root.rotation.x) * v.y + cos(root.rotation.x) * v.z
            const table = T.MathUtils.smoothstep(z, 0.086, 0.148)
            const gap = 0.118 + 0.003 * sin(13 * a + 4 * f) - h
            v.y += (table * 0.5 * (gap + Math.sqrt(gap * gap + 0.00023))) / cos(root.rotation.x)
          }
          p.setXYZ(j * (n + 1) + i, v.x, v.y, v.z)
        }
      }
      p.needsUpdate = true
      geo.computeVertexNormals()
      cuff.position.copy(stop)
      cuff.quaternion.setFromUnitVectors(across, axis)
    }
  }

  function actor(parent, imgs, id, color, standing = false, mode = 'cup') {
    const root = group(parent)
    const waist = standing ? 0.94 : 0.32
    const body = group(root, 0, waist, 0)
    const poet = id === 0
    const { robe, trim } = costume(body, root, imgs, color, standing)
    const face = head(body, imgs, id, poet)
    const sleeves = [-1, 1].map((s) => sleeve(body, robe, trim, s, standing))
    const hands = [-1, 1].map((s) => hand(body, s, mode, imgs))
    const vessel = mode === 'cup' ? cup(hands[0]) : null
    if (vessel) {
      vessel.scale.setScalar(0.81)
      vessel.position.y = -0.047
    }
    let pen
    if (mode === 'brush') {
      pen = group(hands[0])
      rod(pen, black, V(0, -0.115, 0), V(0, 0.21, 0), 0.006, 0.005)
      for (const y of [-0.11, -0.081, 0.187, 0.208])
        rod(pen, brass, V(0, y, 0), V(0, y + 0.005, 0), 0.0066)
      rod(pen, ivory, V(0, -0.147, 0), V(0, -0.116, 0), 0.008, 0.006)
      rod(pen, black, V(0, -0.18, 0), V(0, -0.146, 0), 0.001, 0.008)
    }
    if (mode === 'pipes') {
      const instrument = group(body, 0, 0.534, 0.164)
      for (let i = -6; i <= 6; i++) {
        const x = i * 0.019
        rod(instrument, brass, V(x, -0.22 + 0.009 * i, 0), V(x, 0.01, 0), 0.009)
      }
      for (const y of [-0.12, -0.042]) block(instrument, black, 0, y, 0, 0.26, 0.013, 0.021)
      instrument.rotation.x = -0.46
    }
    return {
      root,
      pose(t, { turn = 0, bow = 0, tilt = 0, lift = 0, tip = null, greet = false } = {}) {
        const rhythm = sin(t * 1.59 + id)
        body.rotation.x = bow + 0.01 * rhythm
        face.rotation.set(
          0.035 + tilt + 0.019 * rhythm,
          turn + 0.052 * sin(0.83 * t + id),
          0.023 * sin(0.72 * t + id),
          'YXZ',
        )
        face.userData.sway?.(t)
        face.userData.expression(t, tilt, poet ? 0.33 * sin(0.96 * t) + 0.1 : lift)
        const positions = [V(-0.137, 0.217 + 0.285 * lift, 0.335 + 0.028 * lift), V(0.176, 0.158, 0.308)]
        if (vessel) {
          // During a sip the inner rim stays on the subject's lower lip.
          const liftCup = T.MathUtils.smoothstep(lift, 0, 0.68)
          const touch = T.MathUtils.smoothstep(lift, 0.49, 0.88)
          const sip = T.MathUtils.smoothstep(lift, 0.84, 1)
          face.rotation.x += 0.068 * liftCup - 0.194 * sip
          const lip = face.userData.lips.clone().applyQuaternion(face.quaternion).add(face.position)
          const turn = face.rotation.y
          const angle = -0.065 - 0.41 * sip
          vessel.userData.surface(angle + body.rotation.x)
          hands[0].rotation.set(angle, turn, 0.037 * (1 - touch), 'YXZ')
          const rim = V(0, 0.034, -0.044).applyQuaternion(hands[0].quaternion)
          positions[0].set(
            -0.162 + 0.033 * liftCup,
            0.208 + 0.209 * liftCup,
            0.338 + 0.053 * sin(PI * liftCup),
          )
          positions[0].lerp(lip.sub(rim), touch)
          positions[1].set(0.131 - 0.181 * liftCup, 0.167 + 0.067 * liftCup, 0.27 + 0.021 * liftCup)
          hands[1].rotation.z = -0.45 - 0.44 * liftCup
        }
        if (pen) pen.visible = !greet
        if (greet || mode === 'bow' || mode === 'rest') {
          // The open left palm covers the right fist. The pair travels as
          // one gesture, with the wrists kept apart inside their sleeves.
          const resting = mode === 'rest'
          const h = (resting ? 0.173 : 0.307) + 0.009 * rhythm + 0.036 * bow
          const z = resting ? 0.224 : 0.303
          hands[0].rotation.set(0.02, 0.93, -0.11, 'YXZ')
          hands[1].rotation.set(0.014, -1.49, -0.105, 'YXZ')
          positions[0].set(-0.009, h, z)
          positions[1].set(0.023, h + 0.004, z + 0.035)
        } else if (mode === 'brush' && tip) {
          hands[1].rotation.set(-0.063, -0.095, -1.53, 'YXZ')
          const inv = body.quaternion.clone().invert()
          const angle = 0.44 + 0.054 * sin(t * 1.45)
          positions[0]
            .copy(tip)
            .add(V(-0.18 * sin(angle), 0.18 * cos(angle) - waist, 0))
            .applyQuaternion(inv)
          hands[0].quaternion.copy(inv).multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), angle))
          positions[1].set(0.434, 0.143, 0.343).applyQuaternion(inv)
        } else if (mode === 'pipes') {
          for (let i = 0; i < 2; i++) positions[i].set(i ? 0.104 : -0.104, 0.456 + 0.008 * rhythm, 0.204)
        }
        for (let i = 0; i < 2; i++) {
          hands[i].position.copy(positions[i])
          const wrist = hands[i].userData.wrist
            .clone()
            .applyQuaternion(hands[i].quaternion)
            .add(positions[i])
          sleeves[i](wrist, t)
        }
      },
    }
  }

  return { V, add, group, material, brass, ball, block, rod, line, cup, actor }
})()
