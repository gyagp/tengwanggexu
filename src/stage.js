Scroll.stage = (() => {
  'use strict'
  const T = THREE
  const {
    reflector,
    fog: applyFog,
    rangeFogFactor,
    positionWorld,
    positionLocal,
    cameraPosition,
    vec2,
    vec3,
    uv,
    texture,
    smoothstep,
    uniform,
    mix,
    max,
  } = THREE.TSL
  const { build } = Scroll.land
  const { drama } = Scroll.drama
  const { place } = Scroll.motion
  const { garden, shores } = Scroll.garden
  const { cos, sin, PI } = Math
  const names = ['cover', 'harbor', 'peaks', 'vista', 'sunset', 'boats', 'stars', 'moon', 'sunset']
  const fog = [0xe9b074, 0xffdcaa, 0xeed7b0, 0xe0ab78, 0xf49670, 0x28506e, 0x143a69, 0x22496a, 0xe89861]
  const paths = [
    [],
    [
      [-22, 47, 134],
      [6, 26, 107],
      [5, 9, 84],
      [-6, 4, 56],
      [-3, 1.7, 32],
      [0, 2.4, 3],
      [2, 3.1, -20],
      [-4, 10, -49],
      [-10, 24, -73],
      [-8, 36, -96],
      [9, 46, -120],
    ],
    [
      [-3, 44, 108],
      [6, 25, 76],
      [-6, 15, 44],
      [5, 22, 5],
      [-4, 37, -34],
      [4, 32, -73],
      [-5, 53, -117],
    ],
    [
      [-2.6, 2.3, 51],
      [1.84, 1.42, 39],
      [2.54, 3.25, 26],
      [-2.55, 2.38, 12],
      [0.24, 1.6, -4],
      [1.45, 2.84, -14],
      [2.76, 5, -28],
    ],
    [
      [-2, 4.14, 35],
      [0, 1.4, 17],
      [3, 0.91, -3],
      [4, 2.8, -28],
    ],
    [
      [-4, 6, 65],
      [2, 1.52, 39],
      [-1, 1.23, 17],
      [2, 3.82, -5],
      [-1, 10, -28],
      [4, 19, -55],
    ],
    [
      [-7, 21, 123],
      [8, 14, 87],
      [-6, 18, 56],
      [2, 16, 29],
      [24, 22, 15],
      [19, 33, -6],
      [0, 25, -21],
      [-15, 11, -16],
      [-19, 18, 8],
      [-7, 28, 32],
      [5, 49, 63],
    ],
    [
      [11, 9, 53],
      [3, 3.1, 29],
      [-8, 2.4, 11],
      [-18, 4, -12],
      [-22, 10, -30],
    ],
  ]
  const curves = paths.map((a) =>
    a.length ? new T.CatmullRomCurve3(a.map((p) => new T.Vector3(...p))) : null,
  )
  function cameraRig(cam, index, u, t, sx, sy) {
    if (cam.view?.enabled) cam.clearViewOffset()
    const mobile = cam.aspect < 1.12,
      wide = Math.min(1, 1.94 / cam.aspect)
    const FOV = [51, 57, 63, 66, 55, 57, 62, 54, 56]
    cam.fov = (2 * Math.atan(Math.tan((FOV[index] * PI) / 360) * wide * (mobile ? 1.16 : 1)) * 180) / PI
    const eye = cam.position
    const aim = new T.Vector3()
    if (index === 0) {
      eye.set(sin(t * 0.154) * 4.8, 3.25 + 0.72 * cos(t * 0.21), 25 + sin(t * 0.172) * 4.3)
      aim.set(eye.x * 0.61, eye.y + 6.1, eye.z - 29)
    } else if (index === 8) {
      const a = 4.56 * u - 1.2,
        r = 56 + 13 * cos(2 * PI * u) - 9 * sin(4 * PI * u)
      eye.set(sin(a) * r, 6 + 45 * u + 5 * sin(u * PI * 4), cos(a) * r)
      aim.set(-cos(a) * r * (mobile ? 0.06 : 0.22), 12 + 19 * u, sin(a) * r * (mobile ? 0.06 : 0.22))
    } else {
      const curve = curves[index]
      curve.getPointAt(u, eye)
      aim.copy(eye)
      aim.z -= 28
      switch (index) {
        case 1: {
          aim.x = eye.x * 0.38 + 5 * Math.sin(u * 10)
          aim.y = eye.y - 8.9 + 9.4 * sin(PI * u) - 3 * u
          const k = T.MathUtils.smoothstep(u, 0.56, 0.79)
          const target = new T.Vector3(25, 18 + u * 11, -83).sub(eye)
          target.applyAxisAngle(new T.Vector3(0, 1, 0), mobile ? 0.035 : 0.24)
          aim.lerp(target.add(eye), k)
          break
        }
        case 2:
          aim.set(1.1 * eye.x + 6 * cos(u * 11), eye.y - 4 + 5.8 * sin(u * 12), eye.z - 28)
          break
        case 3:
          aim.set(-0.2 * eye.x, 2.85 + 0.59 * sin(u * 12), eye.z - 15)
          break
        case 4:
          aim.y = eye.y + 2.4 - 0.9 * sin(PI * u)
          break
        case 5:
          aim.set(eye.x * 0.48, eye.y + 0.8 - 6 * sin(PI * (u - 0.63)), eye.z - 30)
          break
        case 6: {
          aim.set(4 - 6 * cos(6 * u), 19, 0)
          const dir = aim.clone().sub(eye)
          dir.applyAxisAngle(new T.Vector3(0, 1, 0), mobile ? 0.04 : 0.23)
          aim.copy(eye).add(dir)
          break
        }
        case 7:
          aim.y = eye.y + 5.1 + 1.5 * u
          aim.x = eye.x + 4 * sin(PI * u)
          break
      }
    }
    cam.lookAt(aim)
    // Pan around world up so dragging across a steep shot keeps the horizon level.
    cam.rotateOnWorldAxis(cam.up, -sx)
    cam.rotateX(sy)
    cam.rotateZ((index === 2 ? 0.061 : index === 6 ? 0.046 : 0.012) * sin(u * PI * 5))
    cam.updateProjectionMatrix()
  }
  function river(ctx, clouds) {
    const { scene, index, time } = ctx
    const mirror = reflector({ resolutionScale: 0.8, bounces: false })
    const material = new T.MeshBasicNodeMaterial({ fog: false })
    const body = new T.Mesh(new T.PlaneGeometry(1300, 1300), material)
    body.rotation.x = -PI / 2
    body.add(mirror.target)
    scene.add(body)
    const p = positionWorld.xz
    const range = cameraPosition.sub(positionWorld).length()
    const noise = (x, z, s) => texture(clouds, p.mul(vec2(x, z)).add(time.mul(s))).r.sub(0.5)
    const n = noise(0.11, 0.58, 0.064)
      .add(noise(0.16, 0.34, -0.078))
      .add(noise(0.027, 0.14, 0.024))
    const a = noise(0.29, 0.63, -0.073).add(noise(0.11, 0.44, 0.041))
    const amp = smoothstep(3, 120, range).oneMinus().mul(0.031).add(0.004)
    mirror.uvNode = mirror.uvNode.add(vec2(a.mul(0.39), n).mul(amp))
    const view = cameraPosition.sub(positionWorld).normalize()
    const angle = view.y.abs()
    const night = index === 5 || index === 7
    const color = night ? vec3(0.008, 0.048, 0.082) : vec3(0.021, 0.136, 0.152)
    const shine = smoothstep(0.28, 0.71, n).mul(mirror.rgb.r.pow(1.5)).mul(1.87)
    const sparkle = smoothstep(0.33, 0.61, a.add(n.mul(0.32)))
      .mul(mirror.r.pow(3))
      .mul(2.38)
    material.colorNode = mix(mirror.rgb.mul(0.92), color, angle.mul(0.54).add(0.096)).add(
      shine.add(sparkle).mul(night ? vec3(0.55, 0.85, 1) : vec3(1, 0.78, 0.52)),
    )
    if (index === 1) {
      // Blend into the painted river beyond the last quay at high angles.
      material.transparent = true
      material.opacityNode = smoothstep(204, 310, range).oneMinus()
      body.renderOrder = -10
      material.colorNode = mix(
        material.colorNode,
        uniform(new T.Color(fog[index])),
        smoothstep(162, 283, range).mul(0.24),
      )
    }
  }

  // A displaced lower cloud deck fills the gorges. Successive translucent
  // layers travel at different speeds and soften the rock intersection.
  function cloudSea({ scene, index, time, clouds }) {
    const night = index === 6
    const shade = vec3(...(night ? [0.018, 0.063, 0.138] : [0.14, 0.22, 0.28]))
    const light = vec3(...(night ? [0.32, 0.56, 0.78] : [1, 0.88, 0.67]))
    const surface = new T.PlaneGeometry(680, 680, 196, 196).rotateX(-PI / 2)
    for (let i = 0; i < 3; i++) {
      const mat = new T.MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        side: T.DoubleSide,
      })
      const p = positionLocal.xz
      const drift = time.mul(0.0035 + i * 0.0013)
      const sample = (k, offset = 0) =>
        texture(clouds, p.mul(k).add(vec2(drift.add(offset), drift.mul(0.36).add(i * 0.21)))).r
      const base = sample(0.006)
      mat.positionNode = positionLocal.add(vec3(0, base.sub(0.5).mul(5), 0))
      const f = base.mul(0.64).add(sample(0.018).mul(0.26)).add(sample(0.055).mul(0.1))
      const sun = base.sub(sample(0.006, 0.016)).mul(0.67)
      const distance = cameraPosition.sub(positionWorld).length()
      const fade = smoothstep(35, 195, distance)
      mat.colorNode = mix(
        mix(shade, light, smoothstep(0.16, 0.9, f.add(sun))),
        uniform(new T.Color(fog[index])),
        fade.mul(0.59),
      )
      const horizon = smoothstep(154, 265, distance).oneMinus()
      mat.opacityNode = i
        ? smoothstep(0.23 + i * 0.072, 0.77, f)
            .mul(0.85)
            .mul(horizon)
        : horizon
      const layer = place(scene, new T.Mesh(surface, mat), 0, 0.24 + 2.55 * i, 0)
      layer.renderOrder = i - 5
    }
  }
  function vapor(ctx, clouds) {
    const { index, scene, time } = ctx
    const mat = new T.MeshBasicNodeMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      fog: false,
    })
    const p = uv(),
      k = texture(clouds, p.mul(vec2(1.7, 0.53)).add(vec2(time.mul(0.023), 0))).r
    const q = texture(clouds, p.add(vec2(time.mul(-0.011), 0))).r
    const weight = smoothstep(0.17, 0.5, p.x.sub(0.5).abs())
      .oneMinus()
      .mul(smoothstep(0.08, 0.5, p.y.sub(0.5).abs()).oneMinus())
    // Keep moving mist below the skyline and out of the camera's foreground.
    const distance = cameraPosition.sub(positionWorld).length()
    mat.opacityNode = weight
      .mul(smoothstep(0.74, 1.52, k.add(q)))
      .mul(smoothstep(18, 64, distance))
      .mul(index === 2 ? 0.28 : 0.11)
    mat.colorNode = uniform(new T.Color(fog[index]))
    const plane = new T.PlaneGeometry(1, 1)
    const count = index === 2 ? 17 : 7
    for (let i = 0; i < count; i++) {
      const mesh = place(
        scene,
        new T.Mesh(plane, mat),
        cos(3 * i) * 27,
        index === 2 ? 7 + ((i * 7) % 35) : 2.4 + 3 * sin(i),
        61 - i * (index === 2 ? 14 : 31),
      )
      mesh.scale.set(105 + 24 * sin(i), index === 2 ? 21 : 6, 1)
      ctx.update.push((t) => (mesh.position.x = 28 * cos(i * 3) + 13 * sin(t * 0.127 + i)))
    }
  }
  async function stageView(index, loader, clouds, surfaces) {
    if (index >= 9) return drama(index, loader, { ...surfaces, cloud: clouds })
    const scene = new T.Scene(),
      time = uniform(0),
      update = []
    let seed = 34 + index
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const ctx = { scene, index, time, update, rand, clouds, surfaces }
    ctx.garden = garden(ctx)
    const art = await loader.loadAsync('/' + names[index] + '.webp')
    art.colorSpace = T.SRGBColorSpace
    art.anisotropy = 8
    const skyMat = new T.MeshBasicNodeMaterial({ fog: false, side: T.DoubleSide })
    // Extend the sky past the camera path for ultrawide and steeply banked views.
    const coord = uv().sub(0.5).mul(3).add(0.5)
    const sheen = texture(clouds, coord.mul(vec2(2, 1.3)).add(vec2(time.mul(0.012), 0))).r
    const margin = coord.sub(0.5).abs()
    const reach = max(margin.x, margin.y)
    const edge = smoothstep(0.5, 0.83, reach)
    // Compress just the outer margin when a pan exposes the edge of the sky.
    const softMargin = margin.sub(0.4).max(0)
    const skyUV = coord
      .sub(0.5)
      .sign()
      .mul(margin.min(0.4).add(softMargin.mul(-10).exp().oneMinus().mul(0.1)))
      .add(0.5)
    skyMat.colorNode = mix(
      texture(art, skyUV).rgb.mul(sheen.mul(0.145).add(0.93)),
      uniform(new T.Color(fog[index])),
      edge,
    )
    if (index === 1)
      skyMat.colorNode = mix(
        skyMat.colorNode,
        uniform(new T.Color(fog[index])),
        smoothstep(0, 62, positionWorld.y).oneMinus().mul(0.28),
      )
    const sky = new T.Mesh(new T.PlaneGeometry(3, 3), skyMat)
    scene.add(sky)
    // Leave the subject clear. A little more haze over the water hides
    // distant shoreline seams without washing out the tops of the roofs.
    const [near, far] = [
      [47, 265],
      [62, 288],
      [28, 185],
      [38, 160],
      [30, 175],
      [31, 178],
      [47, 215],
      [42, 208],
      [66, 244],
    ][index]
    const low = smoothstep(1, 22, positionWorld.y).oneMinus()
    const depth = rangeFogFactor(near, far)
    scene.fogNode = applyFog(uniform(new T.Color(fog[index])), depth.mul(low.mul(0.29).add(0.64)))
    if (![2, 3, 6].includes(index)) river(ctx, clouds)
    if (index === 2 || index === 6) cloudSea(ctx)
    if (![3, 4, 6].includes(index)) vapor(ctx, clouds)
    build(ctx)
    if ([0, 1, 5, 7, 8].includes(index)) shores(ctx)
    ctx.garden.finish()
    const dir = new T.Vector3()
    const solar = new T.Vector3()
    function draw(cam, seconds, t, sx, sy, optics) {
      const u = Math.max(0, Math.min(1, seconds / 20))
      time.value = t
      cameraRig(cam, index, u, t, sx, sy)
      cam.getWorldDirection(dir)
      const turn = Math.atan2(-dir.x, -dir.z) + sx * 0.36
      const height = [319, 496, 560, 500, 415, 460, 565, 337, 460][index]
      const center = [0.709, 0.66, 0.54, 0.45, 0.563, 0.51, 0.64, 0.659, 0.56][index]
      const bias =
        cam.aspect < 1.12 ? [0.244, 0.05, 0, 0.015, 0, 0, 0.1, 0.14, 0][index] : index === 0 ? 0.028 : 0
      sky.rotation.y = turn
      sky.scale.set(
        height * (index === 0 || index === 7 ? 1.99 : 1.792) * (1 + 0.64 * sx * sx),
        height * (1 + sy * sy * 1.6),
        1,
      )
      sky.position
        .set(-bias * sky.scale.x, height * (center - 0.5), -314)
        .applyAxisAngle(new T.Vector3(0, 1, 0), turn)
      sky.position.x += cam.position.x
      sky.position.y += sy * 93
      if (index === 1) sky.position.y += cam.position.y * 0.54
      sky.position.z += cam.position.z
      const [x, y, k] = [
        [0.555, 0.49, 0.3],
        [0.58, 0.388, 0.46],
        [0.565, 0.138, 0.45],
        [0.525, 0.165, 0.48],
        [0.495, 0.513, 0.32],
        [0.34, 0.295, 0.04],
        [0.515, 0.442, 0.1],
        [0.615, 0.228, 0.069],
        [0.495, 0.513, 0.36],
      ][index]
      cam.updateMatrixWorld()
      solar
        .set((x - 0.5) * sky.scale.x, (0.5 - y) * sky.scale.y, 0)
        .applyQuaternion(sky.quaternion)
        .add(sky.position)
        .project(cam)
      optics.illuminate(0.5 + 0.5 * solar.x, 0.5 + 0.5 * solar.y, k)
      for (const move of update) move(t, u, cam)
    }
    return { world: scene, index, draw }
  }

  return { stageView }
})()
