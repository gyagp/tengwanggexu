Scroll.life = (() => {
  'use strict'
  const T = THREE
  const { vec3, sin: wave, uniform, uv, smoothstep } = THREE.TSL
  const { mergeGeometries } = BufferGeometryUtils

  const { sin, cos, PI } = Math

  const material = (color, extra) => new T.MeshBasicMaterial({ color, side: T.DoubleSide, ...extra })
  const basic = (parent, geometry, mat, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(geometry, mat)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }

  function radial() {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const ctx = canvas.getContext('2d')
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [r, a] of [
      [0, 1],
      [0.1, 0.93],
      [0.22, 0.43],
      [0.5, 0.13],
      [1, 0],
    ])
      gradient.addColorStop(r, 'rgba(255,255,255,' + a + ')')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 128, 128)
    return new T.CanvasTexture(canvas)
  }
  const halo = radial()
  function glow(parent, color, size, x, y, z, opacity = 0.8) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        color,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity,
      }),
    )
    sprite.scale.setScalar(size)
    sprite.position.set(x, y, z)
    parent.add(sprite)
    return sprite
  }

  // Parametric strips for planks, rails, the round bamboo shelter and its ribs.
  function sampan() {
    const group = new T.Group()
    const pieces = []
    function part(g, c) {
      const count = g.attributes.position.count
      const colors = new Float32Array(count * 3)
      const color = new T.Color(c)
      for (let i = 0; i < count; i++) color.toArray(colors, i * 3)
      g.setAttribute('color', new T.BufferAttribute(colors, 3))
      g.deleteAttribute('normal')
      g.deleteAttribute('uv')
      pieces.push(g.index ? g.toNonIndexed() : g)
    }
    function strip(n, point, color) {
      const coords = []
      for (let i = 0; i < n; i++) {
        for (const [a, b] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 0],
          [1, 1],
          [0, 1],
        ])
          coords.push(...point((i + a) / n, b))
      }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
      part(g, color)
    }
    function pole(a, b, r, c) {
      const v = new T.Vector3(...a),
        u = new T.Vector3(...b).sub(v)
      const g = new T.CylinderGeometry(r, r * 0.88, u.length(), 6)
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), u.normalize()))
      part(g.translate(...a.map((n, i) => (n + b[i]) / 2)), c)
    }
    for (const s of [-1, 1]) {
      for (let k = 0; k < 5; k++) {
        strip(
          28,
          (t, j) => {
            const f = (k + j) * 0.2,
              x = t * 2 - 1
            return [
              x * (0.86 + 0.14 * f),
              0.105 * f + (0.15 + 0.035 * x) * x ** 4,
              s * (0.1 + 0.08 * f) * cos(x * 1.5),
            ]
          },
          [0x141820, 0x1d1c1c, 0x382420, 0x1f1715, 0x835032][k],
        )
      }
      strip(
        28,
        (t, j) => [
          t * 2 - 1,
          0.105 + (0.115 + 0.07 * t) * (t * 2 - 1) ** 4,
          j * s * 0.18 * cos((t * 2 - 1) * 1.5),
        ],
        0x533326,
      )
    }
    for (let i = 0; i < 15; i++) {
      strip(
        18,
        (t, j) => [-0.54 + 0.055 * (i + j), 0.103 + sin(t * PI) * 0.27, cos(t * PI) * 0.18],
        i % 4 === 0 ? 0x261e1b : 0x503424,
      )
    }
    for (let i = 0; i < 18; i++) {
      const t = (i + 0.5) / 18
      pole(
        [-0.54, 0.103 + sin(t * PI) * 0.271, cos(t * PI) * 0.181],
        [0.285, 0.103 + sin(t * PI) * 0.271, cos(t * PI) * 0.181],
        0.004,
        i < 8 ? 0x301f1b : 0xa36b41,
      )
    }
    pole([-0.54, 0.105, 0], [-0.54, 0.113, 0], 0.179, 0x1b1514)
    part(new T.SphereGeometry(1, 18, 12).scale(0.002, 0.26, 0.17).translate(-0.54, 0.105, 0), 0x241916)
    pole([-0.73, 0.1, 0], [-0.81, 0.62, 0], 0.012, 0x2c201d)
    pole([-0.84, 0.6, 0], [-0.54, 0.54, 0], 0.009, 0x3c241b)
    pole([-0.62, 0.56, 0], [-0.62, 0.48, 0], 0.005, 0x241616)
    part(new T.SphereGeometry(0.054).scale(1, 1.21, 1).translate(-0.62, 0.42, 0), 0xffcb61)
    pole([-0.62, 0.34, 0], [-0.62, 0.36, 0], 0.026, 0x5e2913)
    // A seated boatman in a conical reed hat, steering with a long scull.
    part(new T.CylinderGeometry(0.048, 0.09, 0.18, 10).translate(0.53, 0.2, 0), 0x201b19)
    part(new T.SphereGeometry(0.047).translate(0.53, 0.322, 0), 0x281e17)
    part(new T.ConeGeometry(0.105, 0.064, 15).translate(0.53, 0.372, 0), 0x573623)
    pole([0.53, 0.26, 0], [0.66, 0.21, 0.09], 0.021, 0x271e1b)
    pole([0.3, 0.38, -0.01], [1.16, -0.014, 0.32], 0.01, 0x382516)
    const hull = mergeGeometries(pieces)
    basic(group, hull, material(0xffffff, { vertexColors: true }))
    const surfaceTime = uniform(0)
    const lamp = glow(group, 0xff790f, 0.76, -0.62, 0.42, 0.08)
    const reflectionLight = glow(group, 0xff7811, 0.1, -0.62, -0.135, 0.1)
    reflectionLight.scale.y = 0.54
    // Two tapered arms of the bow wave and a length of turbulent wake.
    for (const side of [-1, 1]) {
      const wake = new T.MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      })
      const x = uv().x,
        y = uv().y
      const ripple = wave(x.mul(93).add(surfaceTime.mul(3))).mul(0.038)
      const line = y.sub(0.12).sub(x.mul(0.81)).add(ripple)
      const strength = smoothstep(0, 0.085, line.abs()).oneMinus()
      const foam = wave(line.mul(62)).mul(0.5).add(0.5).pow(7)
      wake.colorNode = vec3(0.83, 0.65, 0.37)
      wake.opacityNode = strength.add(foam.mul(0.37)).mul(x.oneMinus()).mul(0.58)
      const plane = basic(group, new T.PlaneGeometry(3.25, 0.63), wake, -0.84, 0.003, side * 0.32)
      plane.rotation.x = (-side * PI) / 2
      plane.rotation.z = PI
    }
    return { group, lamp, surfaceTime }
  }

  function bird(mat) {
    const root = new T.Group()
    basic(root, new T.SphereGeometry(1, 10, 6).scale(0.37, 0.079, 0.086), mat)
    basic(root, new T.SphereGeometry(1, 8, 5).scale(0.124, 0.066, 0.061), mat, 0.327, 0.054)
    basic(root, new T.ConeGeometry(0.031, 0.195, 6).rotateZ(-PI / 2), mat, 0.482, 0.05)
    basic(root, new T.ConeGeometry(0.105, 0.38, 6).rotateZ(-PI / 2).scale(1, 0.41, 1), mat, -0.322, 0.038)
    const wings = []
    for (const s of [-1, 1]) {
      const shoulder = new T.Group(),
        joint = new T.Group()
      root.add(shoulder)
      shoulder.add(joint)
      joint.position.z = s * 0.46
      function wing(group, vertices) {
        const g = new T.BufferGeometry()
        g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
        g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4])
        basic(group, g, mat)
      }
      wing(shoulder, [-0.17, 0, 0, 0.157, 0, 0, 0.2, 0, s * 0.46, 0.025, 0, s * 0.49, -0.11, 0, s * 0.46])
      wing(joint, [
        -0.11,
        0,
        0,
        0.2,
        0,
        0,
        0.02,
        0.03,
        s * 0.38,
        -0.228,
        0.02,
        s * 0.64,
        -0.198,
        0,
        s * 0.28,
      ])
      wings.push({ s, shoulder, joint })
    }
    return {
      root,
      flap(t) {
        const a = t * 4.7
        const effort = 0.23 + 0.77 * (0.5 + 0.5 * sin(t * 1.33))
        wings.forEach(({ s, shoulder, joint }) => {
          shoulder.rotation.x = -s * (0.25 + 0.76 * sin(a) * effort)
          joint.rotation.x = s * (0.38 + 0.56 * cos(a) * effort)
        })
      },
    }
  }
  function maple() {
    const shape = new T.Shape()
    shape.moveTo(0, -0.25)
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.92,
        r = 1 - 0.13 * Math.abs(i)
      for (const [angle, d] of [
        [-0.45, 0.31],
        [-0.34, 0.61],
        [-0.19, 0.52],
        [0, 1],
        [0.16, 0.54],
        [0.3, 0.59],
        [0.42, 0.29],
      ]) {
        shape.lineTo(sin(a + angle) * r * d, cos(a + angle) * r * d)
      }
    }
    shape.lineTo(0.027, -0.9)
    shape.lineTo(-0.029, -0.89)
    shape.closePath()
    const g = new T.ShapeGeometry(shape)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.31 * Math.abs(p.getX(i)) + 0.1 * sin(p.getY(i) * 6))
    return g
  }

  // Layered coverts and separate primaries overlap at the wrist. Their tips
  // trail the downstroke; the wrist folds the fan during recovery.
  function wildDuck() {
    const root = new T.Group(),
      wings = []
    const tint = (c) => material(c)
    const ellipse = (parent, c, x, y, z, l, h, w) => {
      const geo = new T.SphereGeometry(1, 22, 14).scale(l, h, w)
      return basic(parent, geo, tint(c), x, y, z)
    }
    const back = ellipse(root, 0x362634, -0.018, 0, 0, 0.354, 0.112, 0.117)
    ellipse(root, 0x6b4130, 0.082, -0.016, 0, 0.232, 0.103, 0.117)
    ellipse(root, 0x181625, 0.2, 0.038, 0, 0.151, 0.081, 0.082).rotation.z = 0.285
    ellipse(root, 0xead4a0, 0.264, 0.054, 0, 0.027, 0.074, 0.077).rotation.z = 0.29
    ellipse(root, 0x112726, 0.345, 0.084, 0, 0.109, 0.082, 0.078)
    ellipse(root, 0xa3612d, 0.487, 0.066, 0, 0.108, 0.024, 0.049)
    for (const side of [-1, 1]) {
      ellipse(root, 0x0e0804, 0.377, 0.106, side * 0.069, 0.018, 0.017, 0.007)
      ellipse(root, 0xffdd94, 0.382, 0.109, side * 0.076, 0.005, 0.005, 0.003)
    }
    for (let i = -4; i <= 4; i++) {
      const feather = ellipse(root, 0x1e1a25, -0.322, 0.032, i * 0.019, 0.172, 0.013, 0.038)
      feather.rotation.set(0.016 * i, 0.068 * i, -0.22)
    }
    for (const s of [-1, 1]) {
      const shoulder = new T.Group(),
        wrist = new T.Group(),
        tips = new T.Group()
      root.add(shoulder)
      shoulder.add(wrist)
      wrist.add(tips)
      shoulder.position.set(0.03, 0.03, s * 0.045)
      wrist.position.set(0.018, -0.016, s * 0.44)
      tips.position.set(0, 0.01, s * 0.16)
      const layers = []
      function vane(parent, x, y, z, l, width, angle, c) {
        const geom = new T.SphereGeometry(1, 9, 6).scale(width, 0.012, l)
        const p = geom.attributes.position
        for (let i = 0; i < p.count; i++) {
          const k = p.getZ(i) / l
          p.setXYZ(i, p.getX(i) * (1 - 0.27 * s * k), p.getY(i) - k * k * 0.021, p.getZ(i))
        }
        geom.rotateY(-s * angle).translate(x, y, s * z)
        const data = []
        for (let i = 0; i < p.count; i++) {
          const local = new T.Color(c)
          local.lerp(
            new T.Color(0xe6a465),
            Math.max(0, 1 - Math.abs(p.getX(i) - x - width * 0.8) * 90) * 0.33,
          )
          data.push(...local.toArray())
        }
        geom.setAttribute('color', new T.Float32BufferAttribute(data, 3))
        layers.push(geom)
      }
      function layer(parent) {
        basic(parent, mergeGeometries(layers), material(0xffffff, { vertexColors: true }))
        layers.length = 0
      }
      ellipse(shoulder, 0x332730, 0.012, 0.012, s * 0.23, 0.119, 0.038, 0.272)
      for (let j = 0; j < 13; j++) {
        const f = j / 12
        vane(shoulder, -0.15 + 0.076 * f, -0.023, f * 0.41, 0.161, 0.031, 1.19, 0xaa8665)
        vane(shoulder, -0.081 + 0.063 * f, -0.009, f * 0.41, 0.165, 0.039, 1.24, 0x24384c)
        vane(shoulder, 0.008 + 0.052 * f, 0.009, f * 0.41, 0.15, 0.049, 1.36, 0x50383a)
      }
      layer(shoulder)
      for (let i = 0; i < 10; i++) {
        const f = i / 9,
          l = 0.15 + 0.215 * Math.sin(0.25 + f * 1.96),
          a = 1.31 - 1.16 * f
        vane(
          tips,
          0.015 - l * sin(a) * 0.78,
          0.0015 * i,
          -0.051 + l * cos(a) * 0.76,
          l,
          0.044 + 0.003 * i,
          a,
          i % 2 ? 0x252130 : 0x352935,
        )
      }
      layer(tips)
      ellipse(wrist, 0x453435, -0.014, 0.014, s * 0.071, 0.134, 0.031, 0.181)
      wings.push({ s, shoulder, wrist, tips })
    }
    return {
      root,
      flap(t) {
        const a = t * 8.1,
          b = 0.13 + 0.87 * Math.pow(0.5 + 0.5 * sin(t * 1.15), 1.3)
        for (const { s, shoulder, wrist, tips } of wings) {
          shoulder.rotation.x = -s * (0.21 + b * 0.87 * sin(a))
          wrist.rotation.x = s * (0.24 + 0.57 * b * cos(a - 0.24))
          wrist.rotation.y = -s * (0.16 + b * 0.24 * (1 + cos(a)))
          tips.rotation.x = s * 0.23 * b * sin(a + 0.54)
        }
      },
    }
  }

  return { bird, sampan, maple, glow, halo, wildDuck }
})()
