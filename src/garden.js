Scroll.garden = (() => {
  'use strict'
  const T = THREE
  const { texture, positionLocal, uv, vec3, sin: wave, instanceIndex, float } = THREE.TSL
  const { bindAtlas, masonry } = Scroll.buildings
  const { glow } = Scroll.life

  const { cos, sin, PI } = Math
  const mats = {}
  async function resources(loader) {
    await Promise.all(
      ['architecture', 'maple', 'pine', 'juniper', 'crag', 'brocade', 'quay'].map(async (name) => {
        const tex = await loader.loadAsync('/' + name + '.webp')
        tex.colorSpace = T.SRGBColorSpace
        tex.anisotropy = 8
        if (['crag', 'brocade', 'quay'].includes(name)) tex.wrapT = tex.wrapS = T.MirroredRepeatWrapping
        mats[name] = tex
      }),
    )
    bindAtlas(mats.architecture)
    return mats
  }

  function garden(ctx) {
    const { scene, index, time, rand } = ctx
    const flora = { pine: [], maple: [], juniper: [] }
    const rocks = []
    function plant(type, x, y, z, h, light = 1) {
      flora[type].push({ x, y, z, h, light, spin: rand() * PI, stretch: 0.72 + rand() * 0.47 })
    }
    function stone(x, y, z, w, h, d) {
      rocks.push({ x, y, z, w, h, d })
    }
    function finish() {
      const tmp = new T.Object3D()
      for (const [name, items] of Object.entries(flora)) {
        if (!items.length) continue
        const art = mats[name]
        const mat = new T.MeshBasicNodeMaterial({ map: art, alphaTest: 0.34, side: T.DoubleSide })
        const phase = time.mul(1.22).add(float(instanceIndex).mul(1.27))
        mat.positionNode = positionLocal.add(
          vec3(
            wave(phase).mul(0.014),
            wave(phase.add(uv().x.mul(9))).mul(0.004),
            wave(phase.mul(0.68)).mul(0.012),
          ).mul(uv().y.pow(2)),
        )
        const geo = new T.PlaneGeometry(art.image.width / art.image.height, 1, 4, 4).translate(0, 0.492, 0)
        const n = name === 'juniper' ? 2 : 3
        const trees = new T.InstancedMesh(geo, mat, items.length * n)
        let count = 0
        for (const { x, y, z, h, spin, stretch, light } of items) {
          for (let i = 0; i < n; i++) {
            tmp.rotation.set(0, spin + (i * PI) / n, 0)
            tmp.position.set(x, y, z)
            tmp.scale.set(h * stretch, h * (1 - 0.028 * i), h)
            tmp.updateMatrix()
            trees.setMatrixAt(count, tmp.matrix)
            trees.setColorAt(count++, new T.Color(1, 0.9, 0.78).multiplyScalar(light * (1 - 0.1 * i)))
          }
        }
        scene.add(trees)
      }
      if (rocks.length) {
        const geo = new T.IcosahedronGeometry(1, 3)
        const p = geo.attributes.position
        const colors = []
        for (let j = 0; j < p.count; j++) {
          const x = p.getX(j),
            y = p.getY(j),
            z = p.getZ(j)
          const r = 1 + 0.21 * sin(x * 4 + y * 1.8) * cos(z * 6) + 0.09 * sin(x * 16 + z * 11 + y * 9)
          p.setXYZ(j, x * r, y * r, z * r)
          const k = 0.49 + 0.38 * y - 0.23 * x - 0.08 * z
          colors.push(k * 0.86, k, k * 1.13)
        }
        geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
        const mat = new T.MeshBasicMaterial({ map: mats.crag, vertexColors: true })
        const batch = new T.InstancedMesh(geo, mat, rocks.length)
        rocks.forEach(({ x, y, z, w, h, d }, i) => {
          tmp.position.set(x, y, z)
          tmp.rotation.set(0.09 * sin(i), i * 3.81, 0.16 * cos(i))
          tmp.scale.set(w, h, d)
          tmp.updateMatrix()
          batch.setMatrixAt(i, tmp.matrix)
        })
        scene.add(batch)
      }
    }
    return { plant, stone, finish }
  }

  // Break the waterline with planted islets, piers and a lantern-lit landing.
  function shores(ctx) {
    const {
      scene,
      index,
      rand,
      garden: { plant, stone },
    } = ctx
    const jetty = masonry()
    if (index === 1) {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 124; i++) {
          const z = 132 - 2.18 * i + rand()
          const size = 0.7 + rand() * 2.1
          if (Math.abs(z) > 6) {
            stone(s * (27.4 + rand() * 2), -0.38, z, size, 0.45 + rand() * 1.64, size)
            if (rand() > 0.51) plant('juniper', s * 29.6, 1.7, z, 0.83 + rand() * 1.2, 1.1)
            if (i % 4 === 0) plant(rand() > 0.5 ? 'maple' : 'pine', s * 30.7, 2, z, 4 + rand() * 7, 0.97)
            if (i % 6 === 0) plant('pine', s * (40 + rand() * 20), 2.1, z, 7 + rand() * 6, 0.91)
          }
        }
        for (let j = 0; j < 7; j++) {
          const z = 105 - j * 34 + (s === 1 ? 4 : -4)
          if (Math.abs(z) < 12) continue
          for (let k = 0; k < 30; k++)
            jetty.box(s * (21 + k * 0.29), 1.53, z, 0.28, 0.19, 4.6, 0x49281b, 0.7 + 0.25 * rand())
          for (let k = 0; k < 4; k++)
            for (const a of [-1, 1]) {
              const x = s * (21 + k * 2.7)
              jetty.beam([x, -0.5, z + a * 2.1], [x, 2.36, z + a * 2.1], 0.23, 0x352114, 0, true)
              for (const h of [1.89, 2, 2.1])
                jetty.beam([x, h, z + a * 2.1], [x, h + 0.055, z + a * 2.1], 0.26, 0x937442, 0, true)
            }
          const x = s * 21
          jetty.beam([x, 1.4, z], [x, 4.36, z], 0.13, 0x321914)
          jetty.beam([x, 3.39, z], [x, 4.16, z], 0.5, 0xff7924, 1.9, true)
          glow(scene, 0xff911d, 4.2, x, 3.75, z, 0.64)
        }
      }
    } else {
      const night = index === 5 || index === 7
      const groups = index === 8 ? 15 : night ? 10 : 4
      for (let i = 0; i < groups; i++) {
        const a = ((i + 0.38) * 2 * PI) / groups,
          r = index === 8 ? 19 + 10 * rand() : 0
        const x = index === 8 ? cos(a) * r : (i % 2 ? 1 : -1) * (index === 0 ? 25 : 31 + rand() * 26)
        const z = index === 8 ? sin(a) * r : index === 0 ? -14 - i * 22 : 47 - i * 17
        for (let j = 0; j < 16; j++) {
          const px = x + rand() * 9 - 4.5,
            pz = z + rand() * 10 - 5
          const h = 0.68 + rand() * 3.5
          stone(px, -0.7, pz, 1.7 + rand() * 2.25, h, 2.7 + rand() * 2)
          if (j % 2 === 0) plant('juniper', px, 0.33, pz, 1.4 + rand() * 1.6, night ? 0.17 : 0.74)
          if (j < 3) plant(j === 0 ? 'maple' : 'pine', px, 0.28, pz, 4 + rand() * 7, night ? 0.17 : 0.74)
        }
      }
    }
    if (index === 1) scene.add(jetty.finish())
  }

  return { resources, garden, shores }
})()
