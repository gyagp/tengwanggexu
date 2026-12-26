Scroll.drama = (() => {
  'use strict'
  const T = THREE
  const { V, block, ball, group, add, material, rod, brass, cup, actor, line } = Scroll.actors
  const { manuscript } = Scroll.manuscript
  const { passage, stories } = Scroll.score
  const { glow, halo } = Scroll.life
  const { fabric } = Scroll.motion
  const { uniform, positionWorld, texture, vec2, vec3, mix, smoothstep } = THREE.TSL
  const cues = Scroll.cues

  const { sin, cos, PI } = Math
  const lacquer = material(0x712914),
    wood = material(0x351515),
    ink = material(0x25222a),
    jade = material(0x9cd1b9)
  const gold = new T.MeshBasicMaterial({ color: 0xeab25e })
  const plain = (map, extra) => new T.MeshBasicMaterial({ map, ...extra })
  function plane(parent, mat, x, y, z, w, h) {
    return add(parent, new T.Mesh(new T.PlaneGeometry(w, h), mat), x, y, z)
  }
  const shadow = new T.MeshBasicMaterial({
    map: halo,
    color: 0x09020a,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  })
  function contact(parent, x, y, z, w, d) {
    plane(parent, shadow, x, y, z, w, d).rotation.x = -PI / 2
  }
  function fruit(parent, x, kind) {
    const plate = group(parent, x, 0.424, 0.515)
    const porcelain = material(0x9ba590, { roughness: 0.26, side: T.DoubleSide })
    const profile = [
      [0.042, 0.001],
      [0.046, 0.009],
      [0.083, 0.014],
      [0.114, 0.024],
      [0.13, 0.037],
      [0.129, 0.04],
      [0.115, 0.034],
      [0.078, 0.02],
      [0.001, 0.016],
    ]
    add(
      plate,
      new T.Mesh(
        new T.LatheGeometry(
          profile.map((p) => new T.Vector2(...p)),
          54,
        ),
        porcelain,
      ),
    )
    const lip = add(plate, new T.Mesh(new T.TorusGeometry(0.13, 0.0013, 8, 60), brass), 0, 0.038, 0)
    lip.rotation.x = PI / 2
    contact(parent, x, 0.425, 0.515, 0.54, 0.49)
    contact(plate, 0, 0.024, 0, 0.295, 0.29)
    // Cluster grapes and autumn jujubes with variations in bloom and ripeness.
    const berries = new T.InstancedMesh(
      new T.SphereGeometry(1, 18, 12),
      material(0xffffff, { roughness: 0.44 }),
      kind ? 32 : 15,
    )
    plate.add(berries)
    const tmp = new T.Object3D()
    const colors = kind
      ? [0x898442, 0x757434, 0x626539, 0x777641]
      : [0x731c16, 0x611819, 0x8c2617, 0x9e381c]
    const count = kind ? [16, 10, 5, 1] : [9, 5, 1]
    let n = 0
    for (const [k, num] of count.entries()) {
      for (let j = 0; j < num; j++) {
        const a = (j * 2 * PI) / num + 2.16 * k + x
        const d = (num === 1 ? 0 : 0.084 - 0.027 * k) + 0.008 * sin(n * 18)
        const r = (kind ? 0.018 : 0.025) * (0.96 + 0.14 * sin(n * 4.88))
        tmp.position.set(d * sin(a), 0.02 + r * (1 + 1.45 * k) + 0.006 * cos(j * 2.7), d * cos(a))
        tmp.rotation.set(sin(n * 1.91), n * 0.86, 0.5 * cos(n))
        tmp.scale.set(r, r * 1.22, r)
        tmp.updateMatrix()
        berries.setMatrixAt(n, tmp.matrix)
        berries.setColorAt(n, new T.Color(colors[n % 4]).multiplyScalar(0.66 + 0.15 * k))
        n++
      }
    }
    const green = material(0x385029)
    for (let j = 0; j < 3; j++) {
      const a = j * 1.4
      ball(plate, green, 0.068 * sin(a), 0.054, 0.072 * cos(a), 0.022, 0.003, 0.049).rotation.set(
        0.23,
        a,
        0.45,
      )
    }
    line(plate, wood, 0.002, [0.02, 0.072, 0.03], [0.009, 0.096, 0], [-0.014, 0.102, -0.017])
  }
  function desk(parent, surface, author = false) {
    block(parent, surface, 0, 0.384, 0.45, 1.47, 0.08, 0.602)
    block(parent, wood, 0, 0.305, 0.45, 1.32, 0.096, 0.503)
    for (const y of [0.365, 0.408]) block(parent, brass, 0, y, 0.45, 1.475, 0.006, 0.61)
    for (const x of [-0.569, 0.569]) {
      for (const z of [0.244, 0.668]) {
        block(parent, wood, x, 0.174, z, 0.079, 0.346, 0.079)
        for (const y of [0.042, 0.245]) block(parent, brass, x, y, z, 0.088, 0.022, 0.088)
      }
      block(parent, lacquer, x, 0.03, 0.45, 0.123, 0.06, 0.602)
    }
    for (let i = -7; i <= 7; i++)
      block(parent, brass, i * 0.079, 0.305, 0.705, 0.032, 0.032, 0.009).rotation.z = PI * 0.25
    contact(parent, 0, 0.009, 0.413, 2.2, 1.21)
    if (author) {
      contact(parent, -0.479, 0.425, 0.467, 0.41, 0.52)
      contact(parent, 0.565, 0.425, 0.502, 0.19, 0.5)
      contact(parent, 0, 0.425, 0.454, 1.64, 0.96)
      contact(parent, 0.42, 0.426, 0.36, 0.29, 0.33)
      ball(parent, ink, -0.479, 0.442, 0.467, 0.104, 0.021, 0.137)
      ball(parent, material(0x060508, { roughness: 0.12 }), -0.479, 0.459, 0.466, 0.064, 0.007, 0.101)
      for (const z of [0.41, 0.46]) {
        rod(parent, wood, V(0.51, 0.45, z), V(0.622, 0.45, z + 0.15), 0.008)
      }
      block(parent, jade, 0.565, 0.436, 0.502, 0.033, 0.029, 0.192)
    } else {
      fruit(parent, -0.467, true)
      fruit(parent, 0.265, false)
      contact(parent, 0.494, 0.426, 0.323, 0.21, 0.21)
      cup(parent).position.set(0.494, 0.425, 0.323)
      for (const x of [0.061, 0.081]) rod(parent, brass, V(x, 0.43, 0.367), V(x, 0.43, 0.627), 0.005)
    }
  }
  function candle(parent, x, y, z, actions) {
    const stand = group(parent, x, y, z)
    contact(parent, x, y, z, 0.31, 0.31)
    for (const [a, b, r, s] of [
      [0, 0.02, 0.067, 0.052],
      [0.02, 0.133, 0.019, 0.01],
      [0.133, 0.16, 0.025, 0.056],
      [0.16, 0.167, 0.061, 0.06],
    ]) {
      rod(stand, brass, V(0, a, 0), V(0, b, 0), r, s)
    }
    rod(stand, material(0xab261b), V(0, 0.164, 0), V(0, 0.315, 0), 0.028)
    const fire = ball(
      stand,
      new T.MeshBasicMaterial({ color: new T.Color(3, 1.8, 0.48) }),
      0,
      0.342,
      0,
      0.012,
      0.034,
      0.012,
    )
    const light = glow(stand, 0xff7018, 0.46, 0, 0.346, 0.01, 0.54)
    actions.push((t) => {
      fire.rotation.z = 0.19 * sin(9 * t + x) + 0.12 * cos(14 * t + z)
      light.material.opacity = 0.62 + 0.12 * sin(9 * t + z * 8)
    })
  }
  function hall(ctx) {
    const { scene, actions, imgs } = ctx
    const runner = imgs.brocade.clone()
    runner.repeat.set(4, 3)
    runner.needsUpdate = true
    plane(scene, material(0x733128, { map: runner }), 0, 0.002, -1, 15, 11).rotation.x = -PI / 2
    for (const side of [-1, 1]) {
      for (const z of [-0.4, -3.65, -7.1]) {
        const x = side * 4.12
        rod(scene, lacquer, V(x, 0, z), V(x, 6, z), 0.225, 0.207, 36)
        for (const h of [0.1, 0.26, 2.9, 3.2]) rod(scene, brass, V(x, h, z), V(x, h + 0.04, z), 0.244)
        const drape = add(
          scene,
          new T.Mesh(new T.PlaneGeometry(1.25, 3.07, 26, 42), fabric(ctx.time, true, imgs.brocade)),
          x + side * 0.36,
          2.41,
          z - 0.42,
        )
        drape.scale.set(0.44, 1, 0.48)
        drape.rotation.y = side * 1.1
        const lamp = group(scene, x - side * 0.76, 2.82, z)
        rod(lamp, brass, V(), V(0, 2, 0), 0.009)
        ball(lamp, new T.MeshBasicMaterial({ color: 0xed581e }), 0, 0, 0, 0.196, 0.267, 0.196)
        for (const y of [-0.247, 0.247]) rod(lamp, brass, V(0, y - 0.027, 0), V(0, y + 0.027, 0), 0.119)
        for (let i = 0; i < 9; i++) {
          const a = (i * 2 * PI) / 9
          line(
            lamp,
            brass,
            0.003,
            ...Array.from({ length: 11 }, (_, k) => [
              0.197 * sin(a) * cos(k * 0.24 - 1.2),
              0.267 * sin(k * 0.24 - 1.2),
              0.197 * cos(a) * cos(k * 0.24 - 1.2),
            ]),
          )
        }
        rod(lamp, lacquer, V(0, -0.26, 0), V(0, -0.52, 0), 0.017, 0.036)
        glow(lamp, 0xff8a22, 1.33, 0, 0, 0.186, 0.62)
        actions.push((t) => (lamp.rotation.z = 0.083 * sin(t * 1.54 + z + side)))
      }
    }
  }
  function banquet(ctx) {
    const { scene, imgs, actions } = ctx
    hall(ctx)
    const surface = material(0xffffff, {
      map: imgs.lacquer,
      bumpMap: imgs.lacquer,
      bumpScale: 0.0007,
      roughness: 0.66,
    })
    const row = []
    function guest(id, x, z, color, mode, orientation = 0) {
      const seat = group(scene, x, 0, z)
      seat.rotation.y = orientation
      const person = actor(seat, imgs, id, color, false, mode)
      desk(seat, surface, id === 0)
      contact(seat, -0.24, 0.426, 0.259, 0.65, 0.32)
      contact(seat, 0.226, 0.426, 0.269, 0.57, 0.38)
      candle(seat, -0.636, 0.426, 0.61, actions)
      contact(seat, 0, 0.008, 0, 1.57, 1.39)
      row.push(person)
      return seat
    }
    const author = guest(0, 0, 1, 0x369593, 'brush')
    const write = manuscript(author)
    const penShadow = plane(author, shadow.clone(), 0, 0.435, 0, 0.46, 0.18)
    penShadow.rotation.x = -PI / 2
    penShadow.material.opacity = 0.39
    penShadow.rotation.z = 0.92
    guest(1, -2.55, -1.67, 0x97262a, 'cup', 0.14)
    guest(2, -0.85, -1.67, 0x513354, 'bow', 0.09)
    const scholar = guest(4, 0.85, -1.67, 0x2a6677, 'cup', -0.09)
    const warrior = guest(5, 2.55, -1.67, 0x763c20, 'cup', -0.14)
    guest(6, -2.17, 1, 0x297163, 'pipes', 0.18)
    guest(3, 2.17, 1, 0x4b567e, 'bow', -0.24)
    for (let i = 0; i < 4; i++)
      guest(
        [7, 3, 6, 4][i],
        (i - 1.5) * 1.7,
        -4.16,
        [0x42666b, 0x733433, 0x886233, 0x41435b][i],
        i % 2 ? 'cup' : 'bow',
        (i - 1.5) * -0.24,
      )
    for (let k = 0; k < 3; k++)
      rod(
        scholar,
        material(0xefcd90),
        V(-0.16, 0.46 + 0.053 * k, 0.57),
        V(0.16, 0.46 + 0.053 * k, 0.57),
        0.027,
      )
    const sword = group(warrior, 0.45, 0.432, 0.587)
    sword.rotation.z = 0.23
    rod(sword, ink, V(-0.81, 0, 0), V(0.02, 0, 0), 0.029)
    rod(sword, brass, V(0, -0.065, 0), V(0, 0.065, 0), 0.018)
    rod(sword, lacquer, V(0.02, 0, 0), V(0.226, 0, 0), 0.023)
    for (const x of [-0.78, -0.62, -0.044, 0.033, 0.218])
      rod(sword, brass, V(x, 0, 0), V(x + 0.023, 0, 0), 0.033)
    for (const s of [-1, 1]) {
      const x = -2.55 + s * 0.61
      rod(scene, wood, V(x, 0.01, -2.13), V(x, 1.94, -2.13), 0.019)
      rod(scene, brass, V(x, 1.91, -2.13), V(x, 2.16, -2.13), 0.056, 0.001)
      rod(scene, brass, V(x - s * 0.19, 1.9, -2.13), V(x, 1.88, -2.13), 0.026)
      rod(scene, lacquer, V(x, 1.88, -2.13), V(x, 1.6, -2.13), 0.02, 0.062)
    }
    const light = add(scene, new T.PointLight(0xff993f, 0.31, 1.65), -0.564, 0.862, 1.569)
    actions.push((t) => (light.intensity = 0.31 + 0.023 * sin(t * 11)))
    return (cam, t, clock, mobile) => {
      const { i, f, progress } = passage(t)
      let eye, aim
      const close = (x, z, d = 1.59, y = 0.86, h = 0.82, dx = 0.17) => {
        eye = V(x + dx + (f - 0.5) * 0.23, y + 0.027 * sin(f * PI), z + d - 0.14 * f)
        aim = V(x - (mobile ? 0 : 0.213 * d), h, z + 0.072)
      }
      let writing = 0
      cam.fov = mobile ? 55 : 43
      if (i < 8) {
        close(0, 1, 1.67 - 0.41 * f, 1.195 - 0.27 * f, 0.739 + 0.127 * f, -0.49 + 0.67 * f)
      } else if (i === 8 || i === 9 || i === 12 || i === 13) {
        const x = [-2.55, -0.85, 0, 0, 0.85, 2.55][i - 8]
        const toast = i === 12 || i === 13
        close(x, -1.67, toast ? 1.17 : 1.04, 0.972, toast ? 0.83 : 0.889, x < 0 ? 0.43 : -0.47)
      } else if (i === 10 || i === 11) {
        const k = progress(10, 12)
        eye = V(-1.54 + 2.9 * k, 2.72 - 0.76 * k, 5.52 - 0.8 * k)
        aim = V(-0.53, 0.66, -1.5)
        cam.fov = mobile ? 65 : 49
      } else if (i === 33) {
        close(-2.17, 1, 1.56, 1.01, 0.803, 0.31)
      } else if (i === 70 || i === 71) {
        const k = progress(70, 72)
        close(0, 1, 2.09 - 0.48 * k, 1.25 + 0.32 * k, 0.739 - 0.105 * k, -0.73 + 0.2 * k)
      } else if (i === 72 || i === 73) {
        const k = progress(72, 74)
        writing = Math.min(1, k * 1.22)
        eye = V(0.269, 1.14 + 0.09 * k, 1.296)
        aim = V(0.22, 0.46, 1.462)
        cam.fov = mobile ? 63 : 41
      } else {
        const k = i === 14 || i === 15 ? progress(14, 16) : f
        if (i === 58) {
          cam.fov = mobile ? 52 : 37
          eye = V(-0.32 + 0.49 * f, 1.056 - 0.12 * f, 0.95 + 0.995 - 0.135 * f)
          aim = V(mobile ? 0 : -0.173, 0.932, 1.085)
        } else close(0, 1, 1.73, 1.019, 0.865, -0.38 + k * 0.54)
      }
      cam.focus = i >= 72 ? 10 : eye.distanceTo(aim) - 0.08
      const tip = write(writing)
      if (writing >= 1) {
        const lift = T.MathUtils.smoothstep(progress(72, 74), 0.819, 0.97)
        tip.add(V(-0.34 * lift, 0.059 * lift, -0.081 * lift))
      }
      if (!writing) tip.add(V(-0.44 + 0.02 * sin(clock * 1.5), 0.029 + 0.023 * sin(clock * 1.3), -0.063))
      penShadow.visible = i >= 70 || i === 0
      penShadow.position.set(tip.x - 0.077, 0.436, tip.z - 0.061)
      row[0].pose(clock, {
        tip,
        greet: i >= 8 && i < 70,
        turn: i >= 70 ? -0.08 : i === 58 ? -0.42 + 0.55 * f : -0.23 + 0.19 * sin(clock * 0.68),
        bow: i >= 70 ? 0.268 : i === 15 || i === 64 ? 0.293 * sin(PI * f) : 0.073,
        tilt:
          i >= 70
            ? 0.39
            : i === 0
              ? 0.39 * (1 - f)
              : i === 58
                ? 0.255 - 0.46 * T.MathUtils.smoothstep(f, 0.16, 0.8)
                : 0.045,
      })
      row.slice(1).forEach((person, j) => {
        const focused = i === [8, 9, 12, 13][j]
        // The host acknowledges the guests, brings the cup to his lips,
        // then tips it. Drive the beats from the narration so seeking works.
        const beat = (a, b) => T.MathUtils.smoothstep(f, a, b)
        const drinking = focused && j === 0
        const at = drinking
          ? 0.46 * beat(0.03, 0.3) +
            0.39 * beat(0.32, 0.52) +
            0.15 * beat(0.52, 0.66) -
            0.15 * beat(0.68, 0.77) -
            0.39 * beat(0.77, 0.91) -
            0.46 * beat(0.81, 1)
          : beat(0.04, 0.62) * (1 - beat(0.66, 0.992))
        person.pose(clock + j, {
          drunk: drinking ? beat(0.61, 0.74) : 0,
          glance: drinking
            ? beat(0.17, 0.3) - beat(0.43, 0.6) + 0.7 * (beat(0.77, 0.84) - beat(0.88, 1))
            : 0,
          turn: drinking
            ? 0.24 - 0.21 * beat(0.21, 0.55) + 0.14 * beat(0.8, 1)
            : 0.14 * sin(clock * 0.71 + j * 3) + (j === 0 ? 0.025 : -0.089),
          tilt: drinking ? 0.084 * sin(PI * beat(0.25, 0.58)) + 0.05 * beat(0.77, 0.93) : 0,
          bow: drinking
            ? 0.03 + 0.068 * sin(PI * beat(0.05, 0.45)) - 0.046 * sin(PI * beat(0.5, 0.81))
            : focused
              ? 0.081 * sin(PI * f)
              : 0.045 + 0.038 * sin(clock * 1.2 + j),
          lift: focused ? at * [1, 0, 0.49, 0.63][j] : 0.064 + 0.057 * sin(clock * 0.7 + j * 2.3),
        })
      })
      return [eye, aim]
    }
  }

  async function loadPaint(loader, key) {
    const tex = await loader.loadAsync('/' + key + '.webp')
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 8
    return tex
  }
  const assets = {}
  async function drama(index, loader, surfaces) {
    const scene = new T.Scene(),
      actions = [],
      time = uniform(0)
    const keys =
      index === 11
        ? ['moon', ...Array.from({ length: 10 }, (_, i) => 'silk' + i)]
        : [
            'poetskin',
            'generalface',
            'courtfaces',
            'silktailor',
            'sleevesilk',
            ...(index === 9 ? ['realhall', 'lacquer'] : ['sunset']),
          ]
    const imgs = { ...surfaces }
    await Promise.all(keys.map(async (k) => (imgs[k] = await (assets[k] ??= loadPaint(loader, k)))))
    const ctx = { scene, actions, imgs, time }
    const sky = plane(
      scene,
      plain(imgs[index === 9 ? 'realhall' : index === 10 ? 'sunset' : 'moon']),
      0,
      0,
      0,
      1,
      1,
    )
    const distant = index === 9 ? 13 : 40
    sky.scale.set(distant * 2.1, distant * 1.18, 1)
    scene.background = new T.Color(0x341b1b)
    scene.add(new T.HemisphereLight(0xf8ebe2, 0x7f7281, index === 9 ? 1.09 : 1.31))
    add(scene, new T.DirectionalLight(0xffe6ce, 2.27), 5, 4, 4)
    add(scene, new T.DirectionalLight(0xffb467, 3.2), -2, 3, -4)
    const direct = index === 9 ? banquet(ctx) : index === 10 ? terrace(ctx) : gallery(ctx)
    const sparks = new T.InstancedMesh(
      new T.PlaneGeometry(),
      plain(halo, {
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        color: 0xffcc74,
        side: T.DoubleSide,
      }),
      240,
    )
    sparks.frustumCulled = false
    scene.add(sparks)
    const obj = new T.Object3D()
    function draw(cam, seconds, t, sx, sy, optics) {
      time.value = t
      const mobile = cam.aspect < 1.12
      const [eye, aim] = direct(cam, seconds, t, mobile)
      cam.position.copy(eye)
      cam.lookAt(aim)
      // The portrait layout puts the verse below the subject. Shift the
      // framing without rotating the writing surface or the hanging silk.
      if (mobile && index !== 11) {
        const offset = index === 9 && seconds >= cues[72].start ? 0.09 : 0.128
        cam.setViewOffset(cam.aspect * 1000, 1000, 0, offset * 1000, cam.aspect * 1000, 1000)
      } else if (cam.view?.enabled) cam.clearViewOffset()
      if (index === 9 && seconds >= cues[72].start && !mobile) cam.rotateY(0.15)
      cam.rotateOnWorldAxis(cam.up, -sx)
      cam.rotateX(sy)
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
      const forward = cam.getWorldDirection(V())
      const turn = Math.atan2(-forward.x, -forward.z) + sx * 0.27
      sky.rotation.y = turn
      sky.position
        .set(0, index === 9 ? -0.91 : 1.3, -distant)
        .applyAxisAngle(cam.up, turn)
        .add(eye)
      if (index === 9) sky.position.y = 1.64
      if (index === 11) sky.material.color.setScalar(0.44)
      optics.illuminate(0.63, 0.63, 0.089)
      for (const animate of actions) animate(t)
      for (let j = 0; j < sparks.count; j++) {
        obj.position.set(
          sin(j * 27) * 4.8 + 0.61 * sin(t * 0.42 + j),
          0.97 + 1.72 * cos(51 * j + t * 0.25),
          3.4 * sin(j * 29.34),
        )
        obj.scale.setScalar(0.017 + 0.011 * sin(t * 1.9 + j * 19))
        obj.quaternion.copy(cam.quaternion)
        obj.updateMatrix()
        sparks.setMatrixAt(j, obj.matrix)
      }
      sparks.instanceMatrix.needsUpdate = true
    }
    return { index, world: scene, draw }
  }

  function terrace(ctx) {
    const { scene, imgs, actions, time } = ctx
    const water = new T.MeshBasicNodeMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    })
    const p = positionWorld.xz
    const wave = texture(imgs.cloud, p.mul(vec2(0.033, 0.31)).add(time.mul(0.048))).r
    const glare = smoothstep(0, 13, positionWorld.x.abs().add(wave.mul(3))).oneMinus()
    water.colorNode = mix(vec3(0.09, 0.058, 0.083), vec3(1.7, 0.64, 0.18), wave.pow(2.3).mul(glare))
    water.opacityNode = smoothstep(55, 138, positionWorld.z.abs()).oneMinus().mul(0.7)
    plane(scene, water, 0, -3.42, -76, 320, 155).rotation.x = -PI / 2
    const poet = actor(scene, imgs, 0, 0x409c9c, true, 'rest')
    block(scene, wood, 0, -0.12, 1, 16, 0.24, 4)
    for (const y of [0.13, 0.74, 0.86])
      block(scene, y === 0.74 ? brass : lacquer, 0, y, -0.65, 16, 0.079, 0.094)
    for (let i = -14; i <= 14; i++) {
      const x = i * 0.49
      block(scene, lacquer, x, 0.423, -0.65, 0.071, 0.846, 0.07)
      ball(scene, brass, x, 0.93, -0.65, 0.05, 0.06, 0.05)
      for (const d of [-1, 1])
        rod(scene, brass, V(x, 0.18, -0.65), V(x + d * 0.244, 0.731, -0.65), 0.012)
    }
    for (const s of [-1, 1]) {
      rod(scene, lacquer, V(s * 2.65, 0, -0.31), V(s * 2.65, 5, -0.31), 0.196)
      for (const y of [0.16, 0.31, 1.85, 2.12])
        rod(scene, brass, V(s * 2.65, y, -0.31), V(s * 2.65, y + 0.031, -0.31), 0.203)
    }
    contact(scene, 0, 0.003, 0, 1.6, 1)
    for (let j = 0; j < 20; j++) {
      const leaf = ball(scene, j % 2 ? brass : lacquer, 0, 0, 0, 0.043, 0.004, 0.019)
      actions.push((t) => {
        leaf.position.set(
          ((t * 0.49 + j * 2.313) % 9) - 4.5,
          2.6 - ((j * 1.31 + t * 0.37) % 3),
          -1.94 + 1.42 * sin(j * 43),
        )
        leaf.rotation.set(t + j, 2 * t + j, t * 3)
      })
    }
    return (cam, t, clock, mobile) => {
      const { i, progress } = passage(t)
      const f = i === 25 ? progress(25, 26) : i === 50 ? progress(50, 51) : progress(39, 41)
      const away = i === 25 || i === 40
      const a = i === 40 ? -0.54 - 1.92 * progress(40, 41) : away ? -0.65 - 1.73 * f : -0.91 + 0.71 * f
      poet.root.rotation.y = a
      poet.pose(clock, {
        turn: away ? -0.37 : -0.19 + f * 0.37,
        bow: 0.022,
        tilt: i === 39 ? 0.061 + 0.32 * f : 0.08 - 0.27 * f,
      })
      cam.fov = mobile ? 55 : 38
      const d = i === 25 ? 3.36 : 1.68 + 0.84 * f
      return [
        V(-0.54 + 0.98 * f, 1.3 + 0.21 * sin(f * PI), d),
        V(mobile ? 0 : -0.23 * d, away ? 1.24 : 1.41, 0),
      ]
    }
  }
  const labels = [
    '徐孺',
    '陈蕃',
    '滕王李元婴',
    '冯唐',
    '李广',
    '贾谊',
    '梁鸿',
    '孟尝',
    '阮籍',
    '终军',
    '班超',
    '宗悫',
    '杨得意',
    '司马相如',
    '钟子期',
    '陶渊明',
    '曹植',
    '谢灵运',
    '潘岳',
    '陆机',
    '伯牙',
    '孔子',
    '孔鲤',
    '王福畤',
    '谢玄',
    '孟母',
    '梁孝王',
    '王羲之',
    '石崇',
    '吴隐之',
  ]
  function gallery({ scene, imgs }) {
    const panels = labels.map((name, k) => {
      const root = group(scene)
      const roll = group(root)
      const mat = plain(imgs['silk' + Math.floor(k / 3)])
      const panel = plane(roll, mat, 0, 0, 0, 1.52, 2.6)
      const geo = panel.geometry.attributes.uv
      for (let j = 0; j < geo.count; j++) geo.setX(j, ((k % 3) + 0.035 + 0.93 * geo.getX(j)) / 3)
      block(roll, wood, 0, 0, -0.026, 1.62, 2.76, 0.041)
      for (const s of [-1, 1]) {
        block(roll, brass, 0.78 * s, 0, 0.003, 0.016, 2.76, 0.02)
        rod(roll, wood, V(-0.919, 1.358 * s, 0), V(0.919, 1.358 * s, 0), 0.053)
        for (const d of [-1, 1])
          rod(roll, brass, V(d * 0.845, 1.358 * s, 0), V(d * 0.938, 1.358 * s, 0), 0.058)
        line(roll, brass, 0.005, [0.591 * s, 1.36, 0], [0.35 * s, 1.688, 0], [0, 2.18, 0])
      }
      const tag = document.createElement('canvas')
      tag.width = 176
      tag.height = 680
      const c = tag.getContext('2d')
      c.fillStyle = '#6f2117'
      c.fillRect(0, 0, 176, 680)
      c.strokeStyle = '#e8bd7a'
      c.lineWidth = 4
      c.strokeRect(10, 10, 156, 660)
      c.fillStyle = '#fff2c8'
      c.font = '108px KaiTi,serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      ;[...name].forEach((ch, i) => c.fillText(ch, 88, 340 + 117 * (i - (name.length - 1) / 2)))
      const tex = new T.CanvasTexture(tag)
      tex.colorSpace = T.SRGBColorSpace
      plane(roll, plain(tex), 0.654, 0.812, 0.018, 0.198, 0.767)
      root.visible = false
      return { root, roll }
    })
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = s * (2.72 + i * 0.54)
        rod(scene, wood, V(x, -3, -2), V(x, 3, -2), 0.08)
        for (const h of [-1.62, 1.62]) ball(scene, gold, x, h, -2, 0.095, 0.046, 0.095)
      }
    }
    return (cam, t, clock, mobile) => {
      const { i, f } = passage(t)
      const ids = (stories[i] ?? stories[5])[0]
      for (const p of panels) p.root.visible = false
      const amount = T.MathUtils.smoothstep(f, 0, 0.17)
      const pair = ids.length > 1
      ids.forEach((id, k) => {
        const { root, roll } = panels[id]
        root.visible = true
        root.position.set(pair ? (k - 0.5) * 1.705 : 0, 0.02 * sin(clock + k), pair ? -0.14 : 0)
        root.rotation.y = (pair ? (0.5 - k) * 0.36 : 0) + 0.06 * sin(clock * 0.83)
        root.rotation.z = 0.013 * sin(clock * 1.21 + k)
        roll.rotation.y = (1 - amount) * (k ? 1.61 : -1.61)
      })
      cam.fov = mobile ? 54 : 42
      const d = mobile ? Math.max(4.61, (pair ? 3.71 : 1.94) / cam.aspect) : 4.74 - 0.45 * f
      return [
        V(-0.73 + 1.47 * f, mobile ? -0.17 * d : 0.29 - 0.49 * f, d),
        V(mobile ? 0 : -1.064, mobile ? -0.17 * d : 0.014, 0),
      ]
    }
  }

  return { drama }
})()
