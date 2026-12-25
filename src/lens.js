Scroll.lens = (() => {
  'use strict'
  const T = THREE
  const { Fn, uv, texture, uniform, vec2, vec3, mix, smoothstep, dot } = THREE.TSL

  // Keep highlights in linear half float until the last pass. Each mip samples
  // the previous level, widening the halo without blurring architectural detail.
  function lens(source) {
    const steps = []
    const pixel = uniform(new T.Vector2())
    let prev = source
    for (let level = 0; level < 4; level++) {
      const rt = new T.RenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
      const mat = new T.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false })
      const input = prev
      mat.colorNode = Fn(() => {
        const d = pixel.mul(2 ** level)
        const sample = (x, y) => texture(input.texture, uv().add(d.mul(vec2(x, y)))).rgb
        let sum = sample(0, 0).mul(0.25)
        for (const s of [-1, 1]) {
          sum = sum.add(
            sample(s * 1.5, 0)
              .add(sample(0, s * 1.5))
              .mul(0.09375),
          )
          for (const j of [-1, 1]) sum = sum.add(sample(s * 1.22, j * 1.22).mul(0.09375))
        }
        if (!level) {
          const value = dot(sum, vec3(0.39, 0.5, 0.11))
          sum = sum.mul(smoothstep(0.56, 1.32, value))
        }
        return sum
      })()
      steps.push({ rt, quad: new T.QuadMesh(mat) })
      prev = rt
    }
    // Integrate the visible, occluded highlight along each sun ray in a
    // quarter-resolution buffer. The sun is projected by the actual camera.
    const sun = uniform(new T.Vector2(0.5, 0.5)),
      amount = uniform(0)
    const shafts = new T.RenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
    const shaftsMat = new T.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false })
    shaftsMat.colorNode = Fn(() => {
      const delta = sun.sub(uv())
      const d = delta.length()
      let sum = vec3(0)
      const field = texture(steps[1].rt.texture)
      for (let i = 0; i < 18; i++) {
        const tapped = field.sample(uv().add(delta.mul(i * 0.046))).rgb
        sum = sum.add(tapped.mul(0.055 * (1 - 0.026 * i)))
      }
      return sum
        .mul(amount.mul(0.44))
        .mul(smoothstep(0.06, 0.77, d).oneMinus())
        .mul(vec3(1, 0.83, 0.57))
    })()
    const scatter = new T.QuadMesh(shaftsMat)
    const mat = new T.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false })
    mat.colorNode = Fn(() => {
      const p = uv()
      const base = texture(source.texture, p).rgb
      // Enhance detail in perceptual luminance. Bound the gain on strong
      // edges to keep white outlines off dark tiles and glints off the water.
      const weights = vec3(0.2126, 0.7152, 0.0722)
      const luma = (c) => dot(c, weights).max(0.0001).sqrt()
      const y = luma(base)
      const at = (x, z) => luma(texture(source.texture, p.add(pixel.mul(vec2(x, z)))).rgb)
      const fine = at(-1, 0).add(at(1, 0)).add(at(0, -1)).add(at(0, 1)).mul(0.25)
      const wide = at(-2.5, -2.5).add(at(2.5, -2.5)).add(at(-2.5, 2.5)).add(at(2.5, 2.5)).mul(0.25)
      const detail = y.sub(fine).mul(0.48).add(y.sub(wide).mul(0.19))
      const gain = detail.clamp(-0.042, 0.042).div(y.add(0.08)).clamp(-0.16, 0.14)
      const sharp = base.mul(gain.add(1).pow(2))
      let bloom = vec3(0)
      steps.forEach(({ rt }, i) => {
        const d = pixel.mul(2 ** i * 1.6)
        const m = texture(rt.texture, p.add(d)).rgb.add(texture(rt.texture, p.sub(d)).rgb)
        const n = vec2(d.x, d.y.negate())
        bloom = bloom.add(
          m
            .add(texture(rt.texture, p.add(n)).rgb)
            .add(texture(rt.texture, p.sub(n)).rgb)
            .mul([0.009, 0.012, 0.014, 0.013][i]),
        )
      })
      const light = sharp.add(bloom.mul(vec3(1, 0.92, 0.8))).add(texture(shafts.texture, p).rgb)
      const lum = dot(base, weights)
      const shadow = smoothstep(0, 0.29, lum).oneMinus()
      const edge = p.sub(0.5).length()
      const vignette = smoothstep(0.28, 0.74, edge).mul(0.22).oneMinus()
      const contrast = smoothstep(0.03, 0.56, lum).mul(0.13).add(0.94)
      const color = light
        .mul(mix(vec3(1.04, 1.02, 0.97), vec3(0.86, 1, 1.09), shadow))
        .mul(vignette)
        .mul(contrast)
      const compressed = color.sub(0.69).max(0)
      return color
        .min(0.69)
        .add(compressed.div(compressed.mul(2.9).add(1)))
        .add(vec3(0.00046, 0.00085, 0.0012))
    })()
    const output = new T.QuadMesh(mat)
    return {
      resize(w, h) {
        pixel.value.set(1 / w, 1 / h)
        shafts.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2))
        steps.forEach(({ rt }, i) => rt.setSize(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1))))
      },
      illuminate(x, y, k) {
        sun.value.set(x, y)
        amount.value = k
      },
      render(renderer) {
        for (const step of steps) {
          renderer.setRenderTarget(step.rt)
          step.quad.render(renderer)
        }
        renderer.setRenderTarget(shafts)
        scatter.render(renderer)
        renderer.setRenderTarget(null)
        output.render(renderer)
      },
    }
  }

  return { lens }
})()
