Scroll.manuscript = (() => {
  'use strict'
  const T = THREE
  const { V, add, material, rod, brass } = Scroll.actors
  const { original, poem } = Scroll.text
  // Signature paths are traversed by both the brush tip and the ink layer.
  // Coordinates are in the paper's frame, from the writer's side of the desk.
  const signature = [
    [
      [12, 20],
      [44, 17],
      [84, 12],
    ],
    [
      [18, 49],
      [43, 45],
      [77, 41],
    ],
    [
      [49, 19],
      [47, 48],
      [45, 81],
    ],
    [
      [5, 86],
      [49, 80],
      [93, 78],
    ],
    [
      [7, 17],
      [29, 14],
      [47, 11],
    ],
    [
      [26, 4],
      [25, 29],
    ],
    [
      [6, 32],
      [3, 44],
    ],
    [
      [7, 32],
      [47, 27],
      [42, 39],
    ],
    [
      [10, 47],
      [36, 41],
      [22, 58],
    ],
    [
      [21, 57],
      [28, 69],
      [27, 84],
      [22, 93],
      [14, 86],
    ],
    [
      [2, 73],
      [47, 57],
    ],
    [
      [50, 36],
      [91, 26],
      [82, 72],
      [75, 86],
      [65, 78],
    ],
    [
      [69, 5],
      [64, 40],
      [56, 65],
      [38, 91],
    ],
  ]
  function manuscript(parent) {
    const paper = document.createElement('canvas')
    paper.width = 1536
    paper.height = 960
    const ctx = paper.getContext('2d')
    const tex = new T.CanvasTexture(paper)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 8
    const size = 0.68,
      depth = 0.425
    const leaf = add(
      parent,
      new T.Mesh(new T.PlaneGeometry(size, depth), material(0xffffff, { map: tex })),
      0,
      0.433,
      0.454,
    )
    leaf.rotation.set(-Math.PI / 2, 0, Math.PI)
    for (const s of [-1, 1]) {
      const x = s * 0.34
      rod(parent, material(0xd7b179), V(x, 0.447, 0.22), V(x, 0.447, 0.688), 0.019)
      for (const end of [0.21, 0.698])
        rod(parent, brass, V(x, 0.447, end - 0.012), V(x, 0.447, end + 0.012), 0.015)
    }
    const base = document.createElement('canvas')
    base.width = paper.width
    base.height = paper.height
    const ink = base.getContext('2d')
    const grad = ink.createLinearGradient(0, 0, 1536, 0)
    grad.addColorStop(0, '#a67337')
    grad.addColorStop(0.09, '#f8dfaa')
    grad.addColorStop(0.88, '#ffe8bd')
    grad.addColorStop(1, '#b47f40')
    ink.fillStyle = grad
    ink.fillRect(0, 0, 1536, 960)
    ink.strokeStyle = '#a9804b'
    ink.lineWidth = 3
    ink.strokeRect(67, 54, 1402, 852)
    function column(str, x, y, px) {
      ink.font = px + 'px STKaiti,KaiTi,serif'
      ink.textAlign = 'center'
      ink.textBaseline = 'middle'
      ink.fillStyle = '#271b11'
      for (const [n, c] of [...str].entries()) ink.fillText(c, x, y + n * px * 1.08)
    }
    column('滕王閣序', 1375, 195, 132)
    const content = (original.at(-1) + poem.join('')).replace(/[，？！。；]/g, '')
    for (let k = 0; k < 12; k++) column(content.slice(k * 11, k * 11 + 11), 1222 - 74 * k, 116, 64)
    ink.fillStyle = '#9d341f'
    ink.fillRect(195, 704, 91, 98)
    ink.fillStyle = '#f6ddaf'
    ink.font = '40px KaiTi'
    ink.fillText('子', 241, 730)
    ink.fillText('安', 241, 773)
    const pt = (j, [x, y]) => [156 + x * 1.57, 235 + (j < 4 ? 0 : 180) + y * 1.57]
    let last = -1,
      lastTip
    return (progress) => {
      const f = Math.min(signature.length, Math.max(0, progress * signature.length))
      if (f === last) return lastTip.clone()
      const stroke = Math.min(signature.length - 1, Math.floor(f))
      const part = f - stroke
      ctx.drawImage(base, 0, 0)
      ctx.strokeStyle = '#221813'
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      let point
      for (let j = 0; j <= stroke; j++) {
        const points = signature[j]
        const amount = (points.length - 1) * (j === stroke ? Math.min(1, part / 0.76) : 1)
        ctx.beginPath()
        point = pt(j, points[0])
        ctx.moveTo(...point)
        for (let k = 1; k < points.length && k - 1 < amount; k++) {
          const end = pt(j, points[k])
          point = point.map((a, b) => a + (end[b] - a) * Math.min(1, amount - k + 1))
          ctx.lineTo(...point)
        }
        ctx.lineWidth = 9 + 3 * Math.sin(j * 2)
        ctx.stroke()
      }
      tex.needsUpdate = true
      last = f
      const up = Math.max(0, (part - 0.76) / 0.24)
      if (up && stroke + 1 < signature.length) {
        const next = pt(stroke + 1, signature[stroke + 1][0])
        point = point.map((v, k) => v + (next[k] - v) * up)
      }
      lastTip = V(
        (0.5 - point[0] / 1536) * size,
        0.434 + 0.021 * Math.sin(Math.PI * up) + 0.081 * T.MathUtils.smoothstep(progress, 0.995, 1),
        0.454 + (0.5 - point[1] / 960) * depth,
      )
      return lastTip.clone()
    }
  }

  return { manuscript }
})()
