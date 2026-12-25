Scroll.orbits = (() => {
  'use strict'
  const T = THREE
  const { halo } = Scroll.life
  const { PI, sin, cos } = Math

  // The 28 lunar mansions run round the equatorial dial, seven per quadrant.
  function dial(system, update, random) {
    const canvas = document.createElement('canvas')
    canvas.width = 4096
    canvas.height = 160
    const c = canvas.getContext('2d')
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const gold = c.createLinearGradient(0, 0, 0, 160)
    gold.addColorStop(0, '#a06932')
    gold.addColorStop(0.46, '#fff7b9')
    gold.addColorStop(1, '#ee9b44')
    c.fillStyle = gold
    for (const [i, name] of [...'角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸'].entries()) {
      const x = ((i + 0.5) * 4096) / 28
      c.font = '88px STKaiti,KaiTi,serif'
      c.fillText(name, x, 84)
      for (let j = 0; j < 13; j++) {
        const dx = x + (j - 6) * 10,
          h = j === 6 ? 17 : 7
        c.fillRect(dx, 5, 2, h)
        c.fillRect(dx, 155 - h, 2, h)
      }
    }
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    const outer = new T.Group()
    system.add(outer)
    const glyphs = new T.Mesh(
      new T.CylinderGeometry(17.65, 17.65, 4.3, 224, 1, true),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
    )
    outer.add(glyphs)
    for (const h of [-2.21, 2.21]) {
      const rim = new T.Mesh(
        new T.TorusGeometry(17.65, 0.052, 6, 256),
        new T.MeshBasicMaterial({ color: 0xf7ad53 }),
      )
      rim.rotation.x = PI / 2
      rim.position.y = h
      outer.add(rim)
    }
    outer.rotation.z = -0.32
    update.push((t) => (outer.rotation.y = t * 0.093))
    // Star streams drift along three inclined, eccentric orbits, with no
    // resets at the seam and a wider dispersion in the tails.
    const count = 7900
    const particles = new T.InstancedMesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        map: halo,
        side: T.DoubleSide,
      }),
      count,
    )
    const temp = new T.Object3D()
    for (let i = 0; i < count; i++) {
      const a = random() * PI * 2,
        k = i % 3,
        rad = 20 + k * 3 + (random() - 0.5) * 3.4
      const arc = 1 + sin(a * 3.0 + k) * 0.68
      temp.position.set(
        rad * cos(a),
        0.34 * rad * sin(a + 0.5) + 3.2 * sin(2 * a + k) + (random() - 0.5) * arc * 2.4,
        rad * sin(a),
      )
      temp.rotation.set(random() * 6, random() * 6, random() * 6)
      temp.scale.setScalar((0.07 + 0.34 * random() ** 3) * arc)
      temp.updateMatrix()
      particles.setMatrixAt(i, temp.matrix)
      particles.setColorAt(
        i,
        new T.Color(k === 0 ? 0xe8ae51 : 0xb9f3ff).multiplyScalar(0.42 + random() ** 4 * 1.9),
      )
    }
    system.add(particles)
    update.push((t) => {
      particles.rotation.y = -0.11 * t
      particles.rotation.z = 0.2 * sin(0.17 * t)
    })
  }

  return { dial }
})()
