// Fitted MakeHuman head. All distances in Three.js are metres.
Scroll.portrait = (() => {
  'use strict'
  const T = THREE
  const { sin, cos, PI, exp, abs } = Math
  const { smoothstep, lerp, clamp } = T.MathUtils
  const data = Scroll.anatomy
  const unpack = (key) => Uint8Array.from(atob(data[key]), (c) => c.charCodeAt(0)).buffer
  const base = Float32Array.from(new Int16Array(unpack('position')), (x) => x * 0.00001)
  const triangles = new T.BufferAttribute(new Uint16Array(unpack('index')), 1)
  const lids = new Int16Array(unpack('lids'))
  const bell = (x, y) => exp(-x * x - y * y)

  // Radial iris fibres are sampled on a sphere under a clear corneal coat.
  // The globes rotate independently of both the skin and the eyelids.
  function eyeSurface() {
    const n = 384
    const pixels = new Uint8Array(n * n * 4)
    for (let i = 0; i < n * n; i++) {
      const x = ((i % n) + 0.5) / n - 0.5,
        y = (Math.floor(i / n) + 0.5) / n - 0.5
      const a = Math.atan2(y, x),
        r = Math.hypot(x, y) * 30
      const fiber =
        sin(89 * a + 3 * r) + 0.54 * cos(174 * a + r) + 0.57 * sin(309 * a + sin(a * 13) * 2 + r)
      const pigment =
        (0.78 + 0.12 * fiber + 0.12 * cos(r * 3 + sin(a * 16))) *
        smoothstep(r, 2.3, 2.7) *
        (1 - smoothstep(r, 4.6, 5.6))
      const sclera = smoothstep(r, 5.85, 6.47)
      const wet = 1 - 0.42 * smoothstep(r, 6, 14) - 0.24 * smoothstep(y, -0.05, 0.16)
      pixels.set(
        [
          lerp(16 + pigment * 43, 155, sclera) * wet,
          lerp(11 + pigment * 28, 135, sclera) * wet,
          lerp(11 + pigment * 18, 121, sclera) * wet,
          255,
        ],
        4 * i,
      )
    }
    const map = new T.DataTexture(pixels, n, n)
    map.colorSpace = T.SRGBColorSpace
    map.generateMipmaps = true
    map.magFilter = T.LinearFilter
    map.minFilter = T.LinearMipmapLinearFilter
    map.needsUpdate = true
    const sphere = new T.SphereGeometry(0.015, 56, 40)
    const { position, uv } = sphere.attributes
    for (let k = 0; k < position.count; k++) {
      const x = position.getX(k),
        y = position.getY(k)
      uv.setXY(k, 0.5 + x / 0.03, 0.5 + y / 0.03)
    }
    // Window light reflected on the wet corneal surface moves with the camera.
    const { normalWorld, positionWorld, cameraPosition, vec3 } = T.TSL
    const surface = new T.MeshPhysicalNodeMaterial({
      map,
      roughness: 0.47,
      clearcoat: 0.3,
      clearcoatRoughness: 0.16,
    })
    const reflection = positionWorld.sub(cameraPosition).normalize().reflect(normalWorld)
    const pane = reflection.dot(vec3(0.22, 0.15, 0.965).normalize()).max(0)
    const lamp = reflection.dot(vec3(-0.32, 0.09, 0.94).normalize()).max(0)
    surface.emissiveNode = vec3(0.78, 0.85, 1)
      .mul(pane.pow(124))
      .add(vec3(1, 0.59, 0.24).mul(lamp.pow(180).mul(0.28)))
    return [sphere, surface]
  }
  const globe = eyeSurface()

  function create(parent, atlas, index) {
    const { mid, scale, eyes, mouth, bottom, widths } = Scroll.portraits[index]
    // Match the jaw and cheek at separate heights. Keep the eye sockets
    // and the centre seam of the lips fixed relative to their controls.
    const span = (y) =>
      widths[Math.round(((y - bottom) * (widths.length - 1)) / (0.101 - bottom))] * 0.00001
    const jawWidth = span(-0.09) / 0.049
    const cheekWidth = span(-0.038) / 0.069
    const root = new T.Group()
    parent.add(root)
    root.position.set(0, 0.617, 0.032)
    const eyeballs = eyes.map(([x, y]) => {
      const eye = new T.Mesh(...globe)
      root.add(eye)
      eye.position.set(x, y, 0.0684)
      return eye
    })
    const g = new T.BufferGeometry()
    const pos = new T.BufferAttribute(base.slice(), 3)
    const uv = new T.BufferAttribute(new Float32Array(pos.count * 2), 2)
    const color = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
    const mouthLoop = [],
      forehead = []
    const lashEdges = [[], []]
    const uvx = (x) => (index % 2) * 0.5 + (mid[0] + x / scale) / atlas.image.width
    const uvy = (y) => 1 - (mid[1] - y / scale) / atlas.image.height
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k),
        y = pos.getY(k),
        z = pos.getZ(k)
      const s = x < 0 ? -1 : 1
      const eye = eyes[x < 0 ? 0 : 1]
      const dx = abs(x) - 0.0325
      const crease = -0.00155 + (0.00165 * dx) / 0.014
      const upper = crease + 0.00542 * Math.pow(Math.max(0, 1 - (dx / 0.014) ** 2), 0.74)
      if (abs(dx) < 0.0138 && abs(y - upper) < 0.00026 && z > 0.06) lashEdges[x < 0 ? 0 : 1].push(k)
      const socket = bell(dx / 0.021, y / 0.014) * smoothstep(z, 0.045, 0.068)
      const jaw = bell(x / 0.057, (y + 0.108) / 0.043)
      const [, my, mz] = mouth[0]
      const lip = bell(x / 0.026, (y + 0.076) / 0.016) * smoothstep(z, 0.065, 0.078)
      const chinShift = (bottom + 0.122) * jaw
      const Y = y + eye[1] * socket + lip * (my + 0.076) + chinShift * smoothstep(-y, 0.084, 0.123)
      const Z = z + (mz - 0.089) * lip
      const contour = lerp(cheekWidth, jawWidth, smoothstep(-y, 0.043, 0.101))
      const X = x * lerp(1, contour, smoothstep(abs(x), 0.018, 0.048) * smoothstep(-y, 0.014, 0.054))
      pos.setXYZ(k, X, Y, Z)
      const front = smoothstep(z, 0.005, 0.057)
      const ear = smoothstep(abs(x), 0.071, 0.08) * (1 - smoothstep(z, 0.009, 0.036))
      // Project the front in portrait space, fading to skin from the
      // lower cheek along the jaw and around the tragus.
      const temple = smoothstep(abs(x), 0.055, 0.078)
      let u = X * (1 - 0.11 * temple)
      let v = Y
      if (z < 0.044) {
        const transition = 1 - smoothstep(z, 0.004, 0.044)
        u = lerp(u, s * (0.048 + 0.1 * (abs(x) - 0.068)), transition)
        v = lerp(v, clamp(Y, -0.077, -0.024), transition)
      }
      u = lerp(u, s * 0.051, ear)
      v = lerp(v, -0.043 + 0.33 * Y, ear)
      // Sample just beyond the original lashes. Keep the painted iris
      // outside the visible skin, including during a full blink.
      if (abs(dx) < 0.022 && abs(y) < 0.024 && z > 0.05) {
        const side = dx / 0.014
        const seam = -0.00155 + 0.00165 * side
        const influence =
          (1 - smoothstep(abs(dx), 0.009, 0.019)) * (1 - smoothstep(abs(y), 0.005, 0.019))
        v += influence * (y > seam ? 0.00104 : -0.0016)
      }
      uv.setXY(k, uvx(u), uvy(v))
      const lidShadow = 0.81 * bell(dx / 0.016, (y - upper) / 0.0048) * smoothstep(z, 0.054, 0.068)
      const hairline = smoothstep(abs(x), 0.065, 0.076) * smoothstep(y, 0.005, 0.028)
      const shade =
        (0.49 + 0.57 * front + 0.35 * ear) *
        (1 - 0.44 * smoothstep(y, 0.017, 0.064)) *
        (1 - 0.38 * smoothstep(-y, 0.102, 0.132)) *
        (1 - lidShadow) *
        (1 - 0.94 * hairline)
      color.setXYZ(k, shade, shade * (1 - 0.14 * ear), shade * (1 - 0.21 * ear))
      if (z < 0.044) continue
      const [cornerX, cornerY] = mouth[x < 0 ? 1 : 2]
      const w = bell((x - cornerX) / 0.017, (Y - cornerY) / 0.014)
      if (w > 0.003 || lip > 0.003) mouthLoop.push([k, X, Y, w, lip])
      if (y > 0.012 && y < 0.041) forehead.push([k, Y, bell(dx / 0.023, (y - 0.022) / 0.01)])
    }
    g.setIndex(triangles)
    g.setAttribute('position', pos)
    g.setAttribute('uv', uv)
    g.setAttribute('color', color)
    g.computeVertexNormals()
    const surface = new T.MeshStandardMaterial({
      color: 0xfff7f3,
      map: atlas,
      vertexColors: true,
      roughness: 0.68,
    })
    root.add(new T.Mesh(g, surface))
    const lashes = lashEdges.map((edge) => {
      edge.sort((a, b) => pos.getX(a) - pos.getX(b))
      const line = new T.PlaneGeometry(1, 1, edge.length - 1, 1)
      const strip = new T.Mesh(line, new T.MeshBasicMaterial({ color: 0x271414, side: T.DoubleSide }))
      root.add(strip)
      return () => {
        const p = line.attributes.position
        edge.forEach((k, j) => {
          const w = 0.00087 * Math.sin((PI * j) / (edge.length - 1))
          const x = pos.getX(k),
            y = pos.getY(k),
            z = pos.getZ(k)
          p.setXYZ(j, x, y + w * 0.58, z + 0.00055)
          p.setXYZ(j + edge.length, x, y - w * 0.62, z + 0.0016)
        })
        p.needsUpdate = true
      }
    })
    // The cup follows the nearest point on the actual upper lip.
    let anchor = 0,
      nearest = Infinity
    for (const [k, x, y] of mouthLoop) {
      const d =
        (x - mouth[0][0]) ** 2 + (y - mouth[0][1]) ** 2 + (0.5 * (pos.getZ(k) - mouth[0][2])) ** 2
      if (d < nearest) {
        nearest = d
        anchor = k
      }
    }
    root.userData.lips = new T.Vector3().fromBufferAttribute(pos, anchor)
    const rest = pos.array.slice()
    root.userData.expression = (t, tilt, joy, sip, focus = 0, glance = 0) => {
      const phase = 1.45 * t + 0.8 * sin(0.51 * t) + index * 1.31
      const blink = Math.min(1, 1.12 * Math.max(0, cos(phase)) ** 132)
      const close = clamp(0.07 + blink + Math.max(tilt, 0) * 0.62 + sip * 0.46 + 0.21 * glance, 0, 1)
      const yaw = 0.064 * Math.tanh(5 * sin(0.72 * t + index)) * (1 - focus) - 0.14 * glance
      const pitch =
        -0.057 + 0.013 * sin(t * 1.6) + 0.34 * tilt + 0.23 * glance + 0.09 * focus - 0.06 * sip
      for (const eye of eyeballs) {
        const side = Math.sign(eye.position.x)
        eye.rotation.set(pitch, yaw + side * (0.036 - 0.046 * focus), 0, 'YXZ')
      }
      for (let i = 0; i < lids.length; i += 3) {
        const k = lids[i]
        pos.setY(k, rest[3 * k + 1] + lids[i + 1] * 0.00001 * close)
        pos.setZ(k, rest[3 * k + 2] + lids[i + 2] * 0.00001 * close)
      }
      for (const update of lashes) update()
      const brow = 0.0011 * sin(0.84 * t + index) - 0.0008 * close + 0.0007 * joy
      for (const [k, y, w] of forehead) pos.setY(k, y + brow * w)
      for (const [k, x, y, w, purse] of mouthLoop) {
        pos.setX(k, x + Math.sign(x) * w * (joy * 0.0015 - sip * 0.0011))
        pos.setY(k, y + w * joy * 0.0022)
        pos.setZ(k, rest[3 * k + 2] + purse * sip * 0.0011)
      }
      root.userData.lips.fromBufferAttribute(pos, anchor)
      pos.needsUpdate = true
    }
    return root
  }
  return { create }
})()
