Scroll.motion = (() => {
  'use strict'
  const T = THREE
  const { wildDuck, bird, sampan, maple, halo, glow } = Scroll.life
  const { masonry } = Scroll.buildings
  const { positionLocal, texture, sin: wave, uv, vec3, vec2, smoothstep } = THREE.TSL
  const { sin, cos, PI } = Math
  const tau = 2 * PI
  function place(parent, mesh, x, y, z, size = 1) {
    parent.add(mesh)
    mesh.position.set(x, y, z)
    mesh.scale.setScalar(size)
    return mesh
  }
  function fabric(t, curtain, pattern) {
    const mat = new T.MeshBasicNodeMaterial({
      side: T.DoubleSide,
      transparent: curtain,
      opacity: curtain ? 0.83 : 1,
    })
    const u = uv().x,
      v = uv().y,
      f = v.oneMinus(),
      p = positionLocal
    const flutter = wave(u.mul(27).add(t.mul(2)).add(v.mul(5))).mul(0.34)
    const wind = wave(t.mul(1.38).add(u.mul(3)).add(v.mul(2)))
    const lift = wave(v.mul(PI))
    const folds = wave(
      u
        .mul(curtain ? 36 : 6)
        .add(v.mul(1.6))
        .add(t.mul(0.86)),
    )
    mat.positionNode = curtain
      ? p.add(
          vec3(
            wind.mul(f).mul(1.34),
            wind.add(1).mul(f).mul(0.31),
            folds.mul(0.17).add(flutter.mul(f)).add(f.mul(wind).mul(0.92)),
          ),
        )
      : p.add(
          vec3(
            0,
            0,
            lift
              .mul(wave(u.mul(PI)))
              .mul(0.96)
              .add(wind.mul(0.14)),
          ),
        )
    mat.colorNode = curtain
      ? texture(pattern, uv().mul(vec2(0.73, 2.6)))
          .rgb.mul(vec3(2.9, 1.67, 1.08))
          .mul(folds.mul(0.47).add(flutter.mul(0.28)).add(0.82))
          .add(f.pow(5).mul(vec3(0.13, 0.034, 0.008)))
      : vec3(0.96, 0.59, 0.29)
          .mul(lift.mul(0.44).add(0.44))
          .mul(smoothstep(0, 0.075, v.mul(8).fract()).mul(0.68).add(0.32))
          .mul(
            texture(pattern, uv().mul(vec2(1.3, 1.2)))
              .r.mul(0.45)
              .add(0.76),
          )
    return mat
  }
  function fleet(ctx, count, withSails = false) {
    const { scene, index, rand, update, time } = ctx
    const sail = fabric(time, false, ctx.clouds)
    for (let i = 0; i < count; i++) {
      const { group, lamp, surfaceTime } = sampan()
      const main = i === 0,
        city = index === 1
      const size = main ? 5.7 : 2.8 + rand() * 2.4
      place(scene, group, 0, 0.018, 0, size)
      const side = i % 2 ? 1 : -1
      const x = city ? side * (12 + rand() * 12) : side * (7 + rand() * 26)
      const z = city ? (i < 5 ? 84 - i * 15 : -24 - (i - 5) * 17) : 47 - i * 11 + rand() * 3
      const yaw = side * (0.28 + rand() * 0.76)
      group.rotation.y = yaw
      if (withSails && i % 3 !== 2) {
        const rig = masonry()
        rig.beam([-0.21, 0, 0], [-0.21, 1.85, 0], 0.034, 0x2a1a12)
        const edge = (u, v) => [
          -0.21 + (u - 0.5) * (0.97 - 0.36 * v) - 0.093 * v,
          0.5 + 1.2 * v + 0.21 * v * (u - 0.5),
          0.01 + 0.205 * sin(PI * u) * sin(PI * v),
        ]
        for (let j = 0; j <= 8; j++)
          for (let i = 0; i < 10; i++)
            rig.beam(edge(i / 10, j / 8), edge((i + 1) / 10, j / 8), j % 8 ? 0.009 : 0.022, 0x513423)
        for (let i = 0; i < 9; i++) rig.beam(edge(1, i / 8), [0.76, 0.12, 0.14], 0.0032, 0x412218)
        rig.beam([-0.21, 1.79, 0], [0.89, 0.21, 0], 0.007, 0x553320)
        rig.beam([-0.21, 1.79, 0], [-0.92, 0.21, 0], 0.007, 0x553320)
        group.add(rig.finish())
        const canvas = new T.PlaneGeometry(0.96, 1.2, 22, 28)
        const { position, uv: st } = canvas.attributes
        for (let j = 0; j < position.count; j++) {
          const [x, y] = edge(st.getX(j), st.getY(j))
          position.setXYZ(j, x, y, 0)
        }
        const cloth = place(group, new T.Mesh(canvas, sail), 0, 0, 0.01)
        cloth.scale.z = 0.211
      }
      update.push((t, u) => {
        surfaceTime.value = t
        lamp.material.opacity = 0.8 + 0.18 * sin(t * 4 + i)
        group.rotation.z = 0.033 * sin(t * 1.74 + i)
        group.rotation.x = 0.052 * cos(t * 1.24 + i)
        group.position.y = 0.042 + 0.039 * sin(t * 2 + i)
        group.position.x = x + cos(yaw) * (u - 0.5) * 11
        group.position.z = z - sin(yaw) * (u - 0.5) * 11
        if (index === 0 || index === 7 || index === 8) {
          group.position.x =
            index === 0
              ? 4 + 10 * sin(t * 0.119 - 0.86)
              : index === 7
                ? 15 - 30 * u
                : 30 * sin(1.87 - u * 2.1)
          group.position.z =
            index === 0 ? 1 + 4 * cos(t * 0.119) : index === 7 ? -6 - 24 * u : 30 * cos(1.87 - u * 2.1)
          group.rotation.y =
            index === 0 ? -0.28 + 0.48 * sin(0.119 * t) : index === 7 ? 2.66 : PI + 1.87 - u * 2.1
        }
      })
    }
  }
  function flock(ctx, n) {
    const { scene, index, update, rand } = ctx
    const dark = new T.MeshBasicMaterial({ color: index === 4 ? 0x301522 : 0x243039, side: T.DoubleSide })
    for (let i = 0; i < n; i++) {
      const { root, flap } = index === 4 ? wildDuck() : bird(dark)
      const hero = index === 4,
        k = rand(),
        s = i % 2 ? 1 : -1
      place(scene, root, 0, 0, 0, hero ? 1.32 : 0.58 + k * 0.4)
      update.push((t, u, cam) => {
        const p = (u * (index === 1 ? 3 : 1) + 0.02 * i) % 1
        if (hero) {
          const a = u * PI
          root.position.set(
            -9 + 22 * u + 4 * sin(tau * u),
            3.3 - 2.1 * sin(a) + 5 * u ** 4,
            cam.position.z - 16 + 11.9 * sin(a) - 5 * u,
          )
          root.rotation.set(0.45 * sin(a * 3), 1.17 + 0.62 * sin(u * 7), 0.12 * cos(u * 6))
        } else {
          const depth = 17 + i * 1.68 + 7 * cos(p * tau)
          root.position.set(
            cam.position.x + (p - 0.5) * depth * 2.7,
            cam.position.y + 3 + s * i * 0.3 + 2.24 * sin(t * 0.43 + i * 0.45),
            cam.position.z - depth,
          )
          root.rotation.set(0.21 * sin(t + k * 6), 0.81 + 0.37 * sin(t * 0.4 + k), 0.15 * cos(t * 0.5 + i))
        }
        flap((hero ? 1 : 1.96) * t + k * 9)
      })
    }
  }
  function lanterns(ctx, n, sky = false) {
    const { scene, update, rand } = ctx
    const shape = sky
      ? new T.CylinderGeometry(0.34, 0.225, 0.72, 8, 3, true)
      : new T.SphereGeometry(0.46, 18, 12).scale(1, 1.28, 1)
    const p = shape.attributes.position
    const colors = []
    for (let j = 0; j < p.count; j++) {
      const y = p.getY(j),
        rib = 0.68 + 0.32 * cos(j * PI)
      const shade = new T.Color(sky ? 0xff6416 : 0xda1704)
        .lerp(new T.Color(0xffcb4b), sky ? 0.4 - y : Math.max(0, 0.56 - 1.25 * Math.abs(y)))
        .multiplyScalar(sky ? 1.6 : rib * 1.31)
      colors.push(...shade.toArray())
    }
    shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    const silk = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
    const tassel = masonry()
    for (const h of [-0.58, 0.58])
      tassel.beam([0, h - 0.065, 0], [0, h + 0.065, 0], 0.42, 0x8b451d, 0, true)
    tassel.beam([0, 0.58, 0], [0, 1.6, 0], 0.021, 0x321a17)
    tassel.beam([0, -0.54, 0], [0, -1.24, 0], 0.089, 0xff5514)
    const base = tassel.finish()
    for (let i = 0; i < n; i++) {
      const k = rand(),
        r = rand()
      const obj = place(scene, new T.Group(), 0, 0, 0, sky ? 0.65 + rand() * 0.85 : 1.18)
      const lamp = place(obj, new T.Mesh(shape, silk), 0, sky ? 0 : -1.56, 0)
      if (!sky) lamp.add(base.clone())
      const light = glow(lamp, 0xff5a0d, sky ? 2.65 : 3.8, 0, 0, 0.35)
      if (sky) obj.position.set((k - 0.5) * 96, 0, 36 - 152 * r)
      else obj.position.set((i % 2 ? 1 : -1) * 3.68, 7.3, 49 - 8 * Math.floor(i / 2))
      update.push((t, u) => {
        obj.rotation.z = 0.19 * sin(t * 1.85 + i * 2.31)
        light.material.opacity = 0.59 + 0.14 * sin(5 * t + i)
        if (sky) {
          obj.position.y = 0.38 + ((r * 31 + t * 0.88 + i * 4.2) % 36)
          obj.position.x = (k - 0.5) * 96 + sin(i + t * 0.44) * 1.5
          obj.rotation.y = t * 0.27 + i
        }
      })
    }
  }
  function particles(ctx, count, leaf = false) {
    const { scene, rand, index, update } = ctx
    const stars = index === 6
    const mat = new T.MeshBasicMaterial(
      leaf
        ? { side: T.DoubleSide }
        : { map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending },
    )
    const batch = new T.InstancedMesh(leaf ? maple() : new T.PlaneGeometry(), mat, count)
    batch.frustumCulled = false
    scene.add(batch)
    const tmp = new T.Object3D()
    const data = Array.from({ length: count }, (_, i) => {
      batch.setColorAt(
        i,
        new T.Color(
          leaf
            ? [0xde5215, 0xffb42a, 0xad2414][i % 3]
            : stars
              ? [0x99eaff, 0xffe6a3, 0xffffff][i % 3]
              : 0xffb149,
        ),
      )
      return [rand(), rand(), rand(), rand()]
    })
    update.push((t, u, cam) => {
      data.forEach(([x, y, z, r], i) => {
        const depth = stars ? 138 : 46
        const d = (z * depth + cam.position.z + t * (stars ? 1.22 : 0.52) + depth * 5) % depth
        const a = 1 - Math.max(0, (d / depth - 0.8) * 5)
        tmp.position.set(
          cam.position.x + (x - 0.5) * (stars ? 122 : 49) + sin(i + t * 0.7) * 1.55,
          cam.position.y +
            (stars ? (y - 0.5) * 76 : (((y + t * (leaf ? -0.088 : 0.034) + 200) % 1) - 0.5) * 26),
          cam.position.z - d,
        )
        const scale = leaf ? 0.045 + r * 0.15 : stars ? 0.12 + r * 0.44 : 0.07 + r * 0.21
        tmp.scale.setScalar(scale * a * (leaf ? 1 : 1 + 0.59 * sin(i + t * 2)))
        tmp.rotation.set(leaf ? t * 1.7 + i : 0, leaf ? t + i : 0, t * 0.77 + i)
        tmp.updateMatrix()
        batch.setMatrixAt(i, tmp.matrix)
      })
      batch.instanceMatrix.needsUpdate = true
    })
  }

  return { tau, place, fabric, fleet, flock, lanterns, particles }
})()
