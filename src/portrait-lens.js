Scroll.portraitLens = (() => {
  'use strict'
  const T = THREE
  const { Fn, uv, texture, smoothstep, mix, vec2, vec3, uniform } = THREE.TSL

  // Keep a sharp full-size exposure. The auxiliary pass gathers highlights
  // behind the focal plane, rejecting taps on the actor's silhouette.
  function portraitLens(camera) {
    const frame = new T.RenderTarget(1, 1, {
      type: T.HalfFloatType,
      depthTexture: new T.DepthTexture(1, 1),
    })
    const soft = new T.RenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
    const focus = uniform(1),
      delta = uniform(new T.Vector2()),
      pixel = uniform(new T.Vector2())
    const plane = (fn) => {
      const m = new T.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false })
      m.colorNode = Fn(fn)()
      return new T.QuadMesh(m)
    }
    const distance = (p) => {
      const d = texture(frame.depthTexture, p).r
      return d
        .mul(camera.near - camera.far)
        .add(camera.far)
        .reciprocal()
        .mul(camera.near * camera.far)
    }
    const gather = plane(() => {
      const p = uv()
      let rgb = texture(frame.texture, p).rgb,
        weight = 1
      for (let i = 1; i <= 24; i++) {
        const r = 0.0105 * Math.sqrt(i / 24)
        const q = p.add(delta.mul(vec2(r * Math.cos(i * 2.4), r * Math.sin(i * 2.4))))
        const k = smoothstep(0.23, 0.77, distance(q).sub(focus))
        const col = texture(frame.texture, q).rgb
        const w = k.mul(col.g.mul(0.55).add(1))
        rgb = rgb.add(col.mul(w))
        weight = w.add(weight)
      }
      return rgb.div(weight)
    })
    const composite = plane(() => {
      const p = uv()
      const center = distance(p)
      const z = center.sub(focus)
      const coc = smoothstep(0.21, 1.25, z)
      const bg = texture(soft.texture, p).rgb.mul(vec3(0.62, 0.65, 0.69))
      // Paired depth samples cancel on flat, sloping surfaces. Limit the
      // range to a few centimetres to shade recesses without dark halos.
      let sum = center.mul(0)
      for (let i = 0; i < 6; i++) {
        const r = i % 2 ? 0.011 : 0.0038
        const d = delta.mul(vec2(r * Math.cos((i * Math.PI) / 6), r * Math.sin((i * Math.PI) / 6)))
        const slope = (q) => {
          const h = center.sub(distance(q))
          return h
            .div(h.abs().add(center.mul(r * 0.58)))
            .mul(smoothstep(0.019, 0.059, h.abs()).oneMinus())
        }
        sum = sum.add(
          slope(p.add(d))
            .add(slope(p.sub(d)))
            .sub(0.09)
            .max(0),
        )
      }
      const exposure = sum.mul(0.094).min(0.35).oneMinus()
      const sharp = texture(frame.texture, p.add(pixel))
        .rgb.add(texture(frame.texture, p.sub(pixel)).rgb)
        .add(texture(frame.texture, p.add(pixel.mul(vec2(-1, 1)))).rgb)
        .add(texture(frame.texture, p.add(pixel.mul(vec2(1, -1)))).rgb)
      return mix(sharp.mul(0.25).mul(exposure), bg, coc)
    })
    return (renderer, scene, rt, depth) => {
      // Resolve subpixel hair and embroidery before the final sharpening pass.
      const scale = T.MathUtils.clamp(Math.sqrt(4200000 / (rt.width * rt.height)), 1, 2)
      frame.setSize(Math.round(rt.width * scale), Math.round(rt.height * scale))
      soft.setSize(Math.ceil(rt.width / 3), Math.ceil(rt.height / 3))
      focus.value = depth
      pixel.value.set(0.24 / rt.width, 0.24 / rt.height).multiplyScalar(Math.min(1, (scale - 1) * 3))
      delta.value.set(rt.height / rt.width, 1)
      renderer.setRenderTarget(frame)
      renderer.render(scene, camera)
      renderer.setRenderTarget(soft)
      gather.render(renderer)
      renderer.setRenderTarget(rt)
      composite.render(renderer)
    }
  }

  return { portraitLens }
})()
