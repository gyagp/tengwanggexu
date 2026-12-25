Scroll.world = (() => {
  'use strict'
  const { portraitLens } = Scroll.portraitLens
  const T = THREE
  const { Fn, mix, uv, vec2, vec3, vec4, uniform, texture, smoothstep, length } = THREE.TSL
  const { stageView } = Scroll.stage
  const { resources } = Scroll.garden
  const { lens } = Scroll.lens
  const loader = new T.TextureLoader()
  loader.manager = new T.LoadingManager().setURLModifier(name => Scroll.textures[name])
  const time = uniform(0)
  let clouds
  const paintings = []
  const ease = (x) => x * x * (3 - 2 * x)

  async function createRenderer(compatibility) {
    // WebGPURenderer installs an automatic WebGL fallback. Bind the public
    // WebGPU backend directly so a failed adapter request stays visible.
    const options = {
      powerPreference: 'high-performance',
      alpha: false,
      // Geometry gets MSAA in the master target. The canvas only draws a full-screen quad.
      antialias: false,
    }
    const backend = compatibility ? new T.WebGLBackend(options) : new T.WebGPUBackend(options)
    const renderer = new T.Renderer(backend, options)
    renderer.library = new T.StandardNodeLibrary()
    await renderer.init()
    if (!compatibility && !renderer.backend.isWebGPUBackend) throw new Error('WebGPU 初始化失败')
    return renderer
  }

  async function createWorld(stage, compatibility = false) {
    let renderer = await createRenderer(compatibility)
    const api = () => (renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2')
    stage.dataset.api = api()
    const camera = new T.PerspectiveCamera(52, 1, 0.08, 1200)
    const [noise, surfaces] = await Promise.all([loader.loadAsync('/cloud.png'), resources(loader)])
    clouds = noise
    clouds.wrapS = clouds.wrapT = T.RepeatWrapping
    const targets = [0, 1].map(() => new T.RenderTarget(1, 1, { type: T.HalfFloatType }))
    const master = new T.RenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 })
    const optics = lens(master)
    const portrait = portraitLens(camera)
    const phase = uniform(0)
    const post = new T.MeshBasicNodeMaterial()
    post.colorNode = Fn(() => {
      const p = uv()
      const a = texture(targets[0].texture, p).rgb
      const b = texture(targets[1].texture, p).rgb
      // Let an irregular front of illuminated mist open the next view.
      const fog = texture(clouds, p.mul(vec2(1.25, 0.85)).add(time.mul(0.027))).r
      const field = length(p.sub(vec2(0.59, 0.47)))
        .mul(0.59)
        .add(fog.mul(0.31))
      const edge = phase.mul(1.48).sub(0.32).sub(field)
      const k = smoothstep(-0.3, 0.3, edge)
      const veil = smoothstep(0, 0.24, edge.abs()).oneMinus().mul(fog).mul(0.16)
      return vec4(mix(mix(a, b, k), vec3(0.94, 0.8, 0.57), veil), 1)
    })()
    const quad = new T.QuadMesh(post)
    let active,
      incoming,
      blend = 0,
      age = 0,
      elapsed = 0,
      sx = 0,
      sy = 0
    const aim = new T.Vector2()
    let drag,
      zoom = 1,
      magnification = 1
    function resetView() {
      aim.set(0, 0)
      zoom = 1
    }
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = stage
      camera.aspect = w / h
      const pixelBudget = compatibility ? 5100000 : 3840 * 2160
      const ratio = Math.min(devicePixelRatio, compatibility ? 1.65 : 3, Math.sqrt(pixelBudget / (w * h)))
      renderer.setPixelRatio(ratio)
      renderer.setSize(w, h, false)
      targets.forEach((rt) => rt.setSize(Math.floor(w * ratio), Math.floor(h * ratio)))
      master.setSize(Math.floor(w * ratio), Math.floor(h * ratio))
      optics.resize(master.width, master.height)
    }
    resize()
    window.addEventListener('resize', resize)
    stage.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0 || drag) return
      stage.setPointerCapture(e.pointerId)
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
      stage.classList.add('grabbing')
    })
    stage.addEventListener('pointermove', (e) => {
      if (drag?.id !== e.pointerId) return
      const speed = 1.25 / (stage.clientHeight * zoom)
      aim.x = T.MathUtils.clamp(aim.x + (drag.x - e.clientX) * speed, -0.57, 0.57)
      aim.y = T.MathUtils.clamp(aim.y + (e.clientY - drag.y) * speed, -0.31, 0.31)
      drag.x = e.clientX
      drag.y = e.clientY
    })
    stage.addEventListener('lostpointercapture', (e) => {
      if (drag?.id === e.pointerId) {
        drag = null
        stage.classList.remove('grabbing')
      }
    })
    stage.addEventListener('dblclick', resetView)
    stage.addEventListener(
      'wheel',
      (e) => {
        if (e.ctrlKey) return
        e.preventDefault()
        zoom = T.MathUtils.clamp(zoom * Math.exp(-e.deltaY * (e.deltaMode ? 0.043 : 0.0015)), 1, 2.35)
      },
      { passive: false },
    )
    const load = (i) => (paintings[i] ??= stageView(i, loader, clouds, surfaces))
    active = await load(0)
    async function preload() {
      for (const i of [9, 1, 11, 2, 8, 3, 10, 4, 5, 6, 7]) await load(i)
    }
    preload().catch(console.warn)
    stage.appendChild(renderer.domElement)
    function draw(view, seconds, rt) {
      camera.zoom = magnification
      view.draw(camera, seconds, elapsed, sx, sy, optics)
      if (view.index === 9 && camera.focus < 3) return portrait(renderer, view.world, rt, camera.focus)
      renderer.setRenderTarget(rt)
      renderer.render(view.world, camera)
    }
    let lastPosition
    const world = {
      load,
      resetView,
      async switchRenderer(useWebGL) {
        if (useWebGL === compatibility) return
        // Keep the current canvas, camera and timeline until the new backend
        // has successfully drawn the same frame.
        const next = await createRenderer(useWebGL)
        const previous = renderer
        renderer = next
        compatibility = useWebGL
        try {
          resize()
          world.tick(0, lastPosition)
        } catch (err) {
          renderer = previous
          compatibility = !useWebGL
          resize()
          await next.dispose()
          throw err
        }
        previous.domElement.replaceWith(next.domElement)
        stage.dataset.api = api()
        await previous.dispose()
      },
      transition(view, immediate = false) {
        if (immediate) active = view
        incoming = immediate ? null : view
        blend = 0
      },
      tick(dt, position) {
        lastPosition = position
        const follow = 1 - Math.exp(-dt * (drag ? 20 : 8))
        sx += (aim.x - sx) * follow
        sy += (aim.y - sy) * follow
        magnification += (zoom - magnification) * follow
        elapsed += dt
        // Seek the camera with the voice while keeping ambient motion continuous.
        if (!incoming && active.index === position?.id) age = position.seconds
        else if (active.index < 9) age += dt
        time.value = elapsed
        if (incoming) {
          blend += dt
          const length = incoming.index >= 9 || active.index >= 9 ? 0.77 : 1.72
          phase.value = ease(Math.min(1, blend / length))
          draw(active, age, targets[0])
          const nextAge = incoming.index === position?.id ? position.seconds : blend
          draw(incoming, nextAge, targets[1])
          renderer.setRenderTarget(master)
          quad.render(renderer)
          if (blend >= length) {
            active = incoming
            age = nextAge
            incoming = null
          }
        } else draw(active, age, master)
        optics.render(renderer)
      },
    }
    return world
  }

  return { createWorld }
})()
