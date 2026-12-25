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
      delta = uniform(new T.Vector2())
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
        const r = Math.sqrt(i / 24)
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
      const z = distance(p).sub(focus)
      const coc = smoothstep(0.21, 1.25, z)
      const bg = texture(soft.texture, p).rgb.mul(vec3(0.62, 0.65, 0.69))
      return mix(texture(frame.texture, p).rgb, bg, coc)
    })
    return (renderer, scene, rt, depth) => {
      frame.setSize(rt.width, rt.height)
      soft.setSize(Math.ceil(rt.width / 3), Math.ceil(rt.height / 3))
      focus.value = depth
      delta.value.set((0.0105 * rt.height) / rt.width, 0.0105)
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
