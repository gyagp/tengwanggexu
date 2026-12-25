Scroll.land = (() => {
  'use strict'
  const T = THREE
  const { masonry, pavilion, bridge, corridor } = Scroll.buildings
  const { place, fabric, flock, fleet, particles, lanterns, tau } = Scroll.motion
  const { glow } = Scroll.life
  const { dial } = Scroll.orbits
  const { positionWorld, reflector, texture, vec2, vec3, mix, smoothstep, sin: wave } = THREE.TSL
  const { sin, cos, PI } = Math

  function ridge(ctx, x, z, height, radius) {
    const { scene, rand, index } = ctx
    const n = 60,
      m = 39,
      geo = new T.PlaneGeometry(1, 1, n, m)
    const pos = geo.attributes.position,
      colors = []
    const night = index === 6 || index === 7
    const rock = new T.Color(night ? 0x13253e : 0x2d4340),
      bright = new T.Color(night ? 0x497081 : 0xbb8956)
    for (let j = 0; j <= m; j++) {
      const u = j / m
      for (let i = 0; i <= n; i++) {
        const a = (tau * i) / n
        const edge =
          0.84 +
          0.135 * cos(7 * a + 2 * u) +
          0.08 * sin(14 * a + u) +
          0.042 * sin(a * 29 - 0.34 * u) +
          0.08 * sin(4 * a + u)
        const h = u * height - 6 * (1 - u) ** 8
        const r = radius * edge * (0.43 + 0.82 * (1 - u) ** 3) * Math.min(1, ((1 - u) * 8) ** 0.47)
        const px = r * cos(a) + u * radius * 0.19,
          pz = r * sin(a)
        const py = h - 3 + (sin(4 * a + z) + cos(7 * a) * 0.75) * u * (1 - u) * 5 + (rand() - 0.5) * 0.67
        pos.setXYZ(j * (n + 1) + i, px, py, pz)
        const k = Math.max(0, -cos(a + 0.4)) * (0.44 + 0.36 * u)
        const c = rock
          .clone()
          .lerp(bright, k * k * 0.81)
          .multiplyScalar(0.56 + rand() * 0.32 + 0.24 * sin(14 * a) + 0.23 * u)
        colors.push(...c.multiplyScalar(7.9).toArray())
        if (u > 0.22 && rand() < 0.042) {
          const size = 1.36 + rand() * 3.57
          ctx.garden.plant(
            u > 0.81 ? 'pine' : rand() > 0.43 ? 'juniper' : 'maple',
            x + px,
            py - 0.54,
            z + pz,
            size,
            night ? 0.08 : 0.41 + k,
          )
        }
      }
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    place(
      scene,
      new T.Mesh(
        geo,
        new T.MeshBasicMaterial({ map: ctx.surfaces.crag, vertexColors: true, side: T.DoubleSide }),
      ),
      x,
      0,
      z,
    )
  }

  function town(ctx) {
    const { scene, rand } = ctx
    const embankment = masonry()
    for (const side of [-1, 1]) {
      for (let i = 0; i < 25; i++)
        embankment.box(side * 62, 0.38, 144 - i * 12, 64, 3.6, 12, 0xe9ded4, 0.68, 3)
      for (let j = 0; j < 28; j++) {
        const z = 124 - j * 10
        embankment.box(side * 30, 1.2, z, 2.7, 3.5, 1.32, 0x746555)
        for (let row = 0; row < 4; row++) {
          const x = side * (36 + row * 12)
          if (row === 0 && (j % 8 === 2 || j % 8 === 3)) continue
          const w = 4.3 + rand(),
            h = 2.6 + rand() * 4.1,
            d = 3.7 + rand()
          embankment.box(x, 2 + h / 2, z, w * 1.66, h, d * 1.65, 0xffca8b, 0.73, 0)
          for (let k = -2; k <= 2; k++)
            embankment.box(x - side * w * 0.84, 2 + h * 0.5, z + d * k * 0.39, 0.17, h, 0.16, 0x552614)
          embankment.box(x, 2.43, z, w * 1.74, 0.91, d * 1.72, 0xb8b4a2, 0.63, 3)
          embankment.box(x, 1.88 + h, z, w * 1.84, 0.48, d * 1.82, 0xb69874, 0.71, 1)
          for (const dir of [-1, 1]) {
            const y = 2 + h
            for (let k = -12; k <= 12; k++) {
              const u = k / 12
              embankment.beam(
                [x + w * u, y, z + d * dir],
                [x + w * u * 0.73, y + 2.35, z],
                0.076,
                0x535558,
              )
            }
            embankment.beam([x - w, y, z + d * dir], [x + w, y, z + d * dir], 0.21, 0x321b14)
            embankment.quad(
              [x - w, y, z + d * dir],
              [x + w, y, z + d * dir],
              [x + w * 0.73, y + 2.3, z],
              [x - w * 0.73, y + 2.3, z],
              0x26383a,
              0.82 + dir * 0.23,
            )
            embankment.quad(
              [x + w * dir, y, z + d],
              [x + w * dir, y, z - d],
              [x + w * 0.73 * dir, y + 2.3, z],
              [x + w * 0.73 * dir, y + 2.3, z],
              0x172631,
            )
          }
          embankment.box(x, 4.28 + h, z, w * 1.62, 0.27, 0.32, 0x6c5741)
        }
      }
      for (let j = 0; j < 4; j++) place(scene, pavilion(j % 2 ? 3 : 2), side * 37, 2.3, 99 - j * 80, 1.12)
    }
    scene.add(embankment.finish())
    place(scene, bridge(), 0, 0, 0)
    place(scene, pavilion(5), 25, 1.8, -83, 1.79).rotation.y = 0.43
    const base = masonry()
    for (let i = 0; i < 4; i++) base.box(25, 0.16 + 0.52 * i, -83, 32 - i * 2, 0.6, 32 - i * 2, 0x7b6450)
    scene.add(base.finish())
  }

  function hall(ctx) {
    const { scene, time, clouds } = ctx
    scene.add(corridor())
    const brass = masonry()
    for (let j = 0; j < 9; j++) {
      const z = 50 - j * 8
      for (const side of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const x = side * (2.92 + k * 0.09)
          brass.box(x, 0.013, z, 0.039, 0.015, 8.02, 0xce873f, 0.69)
        }
        for (let k = 0; k < 10; k++) {
          const angle = (k * PI) / 5
          for (const h of [1.12, 5.95]) {
            const point = (a, y) => [side * 4.8 + 0.438 * cos(a), h + y, z + 0.438 * sin(a)]
            for (const s of [-1, 1])
              brass.beam(point(angle, 0), point(angle + (s * PI) / 10, 0.19), 0.021, 0xe7983d, 0.85)
          }
        }
      }
    }
    scene.add(brass.finish())
    // A lacquered floor reflects the moving lanterns, silk, and the open valley.
    const reflection = reflector({ resolutionScale: 0.7, bounces: false })
    const floor = new T.MeshBasicNodeMaterial()
    const boards = place(scene, new T.Mesh(new T.PlaneGeometry(19.8, 72), floor), 0, 0.004, 20)
    boards.rotation.x = -PI / 2
    boards.add(reflection.target)
    const p = positionWorld.xz
    const grain = texture(clouds, p.mul(vec2(3.7, 0.098))).r
    const plank = p.x.mul(1.786).fract()
    const diffuse = grain
      .mul(0.5)
      .add(0.45)
      .mul(smoothstep(0, 0.023, plank))
      .mul(wave(p.x.mul(1.17)).mul(0.19).add(0.85))
    const shadow = smoothstep(0.42, 0.86, wave(p.y.add(p.x.mul(0.59)).mul(0.785).add(0.8)))
    reflection.uvNode = reflection.uvNode.add(vec2(grain.mul(0.006), grain.mul(0.018)))
    floor.colorNode = mix(
      vec3(0.117, 0.025, 0.009).mul(diffuse).mul(shadow.mul(-0.68).add(1)),
      reflection.rgb,
      0.24,
    )
    const drape = fabric(time, true, ctx.surfaces.brocade)
    const cloth = new T.PlaneGeometry(2.35, 6.33, 50, 50)
    for (let j = 0; j < 8; j++)
      for (const side of [-1, 1]) {
        const curtain = place(scene, new T.Mesh(cloth, drape), side * 5.03, 4.16, 46 - 8 * j)
        curtain.rotation.y = side * (1.09 + sin(j) * 0.36)
      }
    lanterns(ctx, 18)
  }

  function cosmos(ctx) {
    const { scene, update, rand } = ctx
    const brass = new T.MeshStandardMaterial({
      color: 0xe5a042,
      roughness: 0.28,
      metalness: 0.58,
      emissive: 0x5b2c0e,
    })
    scene.add(new T.HemisphereLight(0xffdba5, 0x5072ab, 1.35))
    place(scene, new T.DirectionalLight(0xffdfa2, 3.4), 8, 24, 12)
    const wire = new T.MeshBasicMaterial({ color: 0xffdf9b, transparent: true, opacity: 0.64 })
    // A brass armillary sphere. Equator, meridian, and oblique rings rotate on separate axes.
    const system = place(scene, new T.Group(), 6, 18, 0)
    dial(system, update, rand)
    place(system, new T.PointLight(0xffc274, 470, 40), 0, 0, 0)
    for (let i = 0; i < 5; i++) {
      const ring = new T.Group()
      system.add(ring)
      const radius = 10.8 + i * 0.95
      const markings = masonry()
      for (let j = 0; j < 120; j++) {
        const a = (j * tau) / 120,
          r = radius - (j % 5 ? 0.28 : 0.85)
        markings.beam(
          [r * cos(a), r * sin(a), 0],
          [radius * cos(a), radius * sin(a), 0],
          0.032,
          0xffd892,
          1.2,
        )
      }
      ring.add(markings.finish())
      for (const dr of [0, 0.21])
        ring.add(
          new T.Mesh(new T.TorusGeometry(radius + dr, dr ? 0.025 : 0.082, 8, 168), dr ? wire : brass),
        )
      for (let j = 0; j < 8; j++) {
        const a = (tau * j) / 8
        place(ring, new T.Mesh(new T.SphereGeometry(0.181), brass), radius * cos(a), radius * sin(a), 0)
        glow(ring, 0xffad4c, 1.62, radius * cos(a), radius * sin(a), 0)
      }
      update.push((t, u) => {
        ring.rotation.set(
          i * 0.67 + 0.23 * sin(t * 0.26 + i),
          i * 0.28 + 0.24 * t * (i % 2 ? 1 : -1),
          i * 0.3 + t * 0.083,
        )
      })
    }
    const ball = place(
      system,
      new T.Mesh(new T.SphereGeometry(1.3, 48, 24), new T.MeshBasicMaterial({ color: 0xffe4a2 })),
      0,
      0,
      0,
    )
    glow(ball, 0xffbc63, 15, 0, 0, 1.41)
    const lines = new T.LineBasicMaterial({ color: 0x9ddfff, transparent: true, opacity: 0.41 })
    for (let i = 0; i < 12; i++) {
      const group = place(
        scene,
        new T.Group(),
        (i % 2 ? 1 : -1) * (7 + rand() * 32),
        rand() * 38,
        98 - i * 6.6,
      )
      const points = []
      for (let j = 0; j < 7; j++) {
        const p = new T.Vector3((j - 3) * 2.6, sin(i + j * 1.4) * 3.3 + rand() * 3, rand() * 5)
        points.push(p)
        glow(group, 0xa8dcff, 1.95, p.x, p.y, p.z, 1)
      }
      group.add(new T.Line(new T.BufferGeometry().setFromPoints(points), lines))
      update.push((t) => (group.rotation.z = 0.36 * sin(t * 0.2 + i)))
    }
    for (let i = 0; i < 8; i++) {
      const meteor = place(scene, new T.Group(), 0, 0, 0)
      const ray = new T.Mesh(new T.ConeGeometry(0.046, 18, 6).rotateZ(-PI / 2), brass)
      ray.position.x = 9
      meteor.add(ray)
      glow(meteor, 0xffdd99, 2.5, 0, 0, 0)
      meteor.rotation.z = 0.44
      update.push((t, u, cam) => {
        const f = (t * 0.12 + i * 0.317) % 1
        meteor.position.set(
          cam.position.x + 63 - 145 * f,
          cam.position.y + 45 - 69 * f,
          cam.position.z - 41 - 4 * i,
        )
      })
    }
  }

  function temple(ctx) {
    const { scene } = ctx
    const g = masonry()
    for (let j = 0; j < 6; j++) g.box(0, 0.64 * j, 0, 37 - j * 2, 0.84, 37 - j * 2, 0xd4afa2, 0.84, 3)
    for (const side of [-1, 1]) {
      place(scene, pavilion(2), side * 24, 1.8, 0, 1.04)
      g.box(side * 24, 0.71, 0, 16, 2.1, 17, 0xe1b395, 0.78, 3)
      place(scene, pavilion(1), side * 15, 2.24, 15, 0.66)
      g.box(side * 15, 1.02, 15, 11, 2.18, 11, 0xe1b395, 0.78, 3)
    }
    scene.add(g.finish())
    place(scene, pavilion(6), 0, 3.63, 0, 1.91)
    for (let n = 0; n < 6; n++) {
      const w = 9.8 - n * 1.02,
        y = 9 + n * 8.02
      for (let s = 0; s < 4; s++)
        for (const k of [-1, 0, 1]) {
          const a = (s * PI) / 2
          glow(
            scene,
            0xff5d0b,
            5.8,
            (w + 0.43) * cos(a) + k * w * 0.67 * sin(a),
            y,
            (w + 0.43) * sin(a) - k * w * 0.67 * cos(a),
            0.59,
          )
        }
    }
  }
  function build(ctx) {
    const { index, rand } = ctx
    if (index === 1) town(ctx)
    if (index === 2 || index === 6) {
      for (let i = 0; i < 20; i++) {
        const night = index === 6
        ridge(
          ctx,
          (i % 2 ? -1 : 1) * (night ? 46 + rand() * 48 : 18 + rand() * 32),
          97 - 13 * i,
          night ? 9 + rand() * 18 : 24 + rand() * 46,
          night ? 35 : 18 + rand() * 7,
        )
      }
    }
    if (index === 3) hall(ctx)
    if (index === 6) cosmos(ctx)
    if (index === 8) temple(ctx)
    if ([0, 1, 5, 7, 8].includes(index)) fleet(ctx, index === 1 ? 13 : index === 5 ? 14 : 1, index === 1)
    if (![6, 3].includes(index)) flock(ctx, index === 4 ? 1 : index === 7 ? 4 : 11)
    if (index === 5 || index === 8) lanterns(ctx, index === 5 ? 127 : 48, true)
    particles(ctx, index === 6 ? 3700 : 215)
    if ([0, 2, 3, 8].includes(index)) particles(ctx, index === 2 ? 410 : 98, true)
  }

  return { build }
})()
