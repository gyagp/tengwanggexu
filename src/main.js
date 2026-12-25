(() => {
  'use strict'
  const { atTime, headings } = Scroll.score
  const { createWorld } = Scroll.world
  const { scenes } = Scroll.text
  const { sound } = Scroll.sound
  const { translations, background, annotate } = Scroll.reading
  const cues = Scroll.cues

  document.documentElement.style.setProperty('--cover', 'url(' + Scroll.textures['/cover.webp'] + ')')
  const $ = (selector) => document.querySelector(selector)
  const stage = $('#stage'),
    intro = $('#intro'),
    verse = $('#verse'),
    reader = $('#reader')
  const player = $('#recital'),
    music = $('#music'),
    control = $('#transport'),
    full = $('#full')
  const article = $('article'),
    voice = $('#voice')
  const scrub = $('#scrub')
  const duration = cues.at(-1).end + 3
  let index = 0,
    cue = -1,
    world,
    idle = 0,
    audioChosen = false,
    resumeAfterRead = false,
    resumeAfterHide = false
  let viewRequest = 0,
    scrollHold = 0,
    mode = 'paired'
  const running = () => !player.paused && !player.ended
  const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')
  player.onerror = () => {
    $('#error').hidden = false
  }
  player.src = Scroll.recital
  scrub.max = duration
  $('#total').textContent = clock(duration)
  const track = $('#track')
  for (const [label, , i] of scenes.slice(2)) {
    const mark = document.createElement('i')
    mark.style.left = (cues[i].start / duration) * 100 + '%'
    mark.dataset.label = label
    $('#marks').append(mark)
  }
  const gpuDialog = $('#gpuDialog')
  const settings = $('#renderSettings')
  const settingsButton = $('#settings')
  const status = $('#settingsStatus')
  const choices = [$('#useGpu'), $('#useGl')]
  async function initialize(compatibility = false) {
    try {
      world = await createWorld(stage, compatibility)
      if (gpuDialog.open) gpuDialog.close()
    } catch (err) {
      console.warn(err)
      stage.dataset.api = 'unavailable'
      $('#gpuHeading').textContent = compatibility ? '兼容模式启动失败' : '三维画面暂不可用'
      $('#gpuReason').textContent = compatibility
        ? '浏览器无法启动兼容模式。您仍可进入听读模式。'
        : !isSecureContext
          ? '请用 HTTPS 或 localhost 打开画卷。'
          : !navigator.gpu
            ? '请在新版 Chrome 或 Edge 中开启图形加速后重试。'
            : '请检查图形加速设置和显卡驱动后重试。'
      player.pause()
      if (!gpuDialog.open) gpuDialog.showModal()
    } finally {
      settingsButton.disabled = false
    }
  }
  let ready = initialize()
  gpuDialog.oncancel = (e) => e.preventDefault()
  async function retry(compatibility) {
    $('#compat').disabled = $('#retryGpu').disabled = $('#readingOnly').disabled = true
    ready = initialize(compatibility)
    await ready
    $('#compat').disabled = $('#retryGpu').disabled = $('#readingOnly').disabled = false
    if (index && world) changeView(atTime(player.currentTime).id)
  }
  $('#retryGpu').onclick = () => retry(false)
  $('#compat').onclick = () => retry(true)
  $('#readingOnly').onclick = () => {
    stage.dataset.api = 'static'
    gpuDialog.close()
  }
  let switching = false
  function refreshSettings() {
    choices.forEach((choice, i) => {
      choice.setAttribute('aria-pressed', stage.dataset.api === (i ? 'WebGL2' : 'WebGPU'))
      choice.disabled = switching
    })
    $('#closeSettings').disabled = switching
  }
  settingsButton.onclick = () => {
    status.textContent = world ? '' : '当前为仅听读模式'
    refreshSettings()
    settings.showModal()
  }
  settings.oncancel = (e) => {
    if (switching) e.preventDefault()
  }
  settings.onclick = (e) => {
    if (e.target === settings && !switching) settings.close()
  }
  $('#closeSettings').onclick = () => settings.close()
  async function selectRenderer(useWebGL) {
    if (switching) return
    if (stage.dataset.api === (useWebGL ? 'WebGL2' : 'WebGPU')) return settings.close()
    switching = true
    refreshSettings()
    status.textContent = '正在切换画面…'
    const resume = running()
    player.pause()
    try {
      if (world) await world.switchRenderer(useWebGL)
      else {
        world = await createWorld(stage, useWebGL)
        stage.style.backgroundImage = ''
        if (index) await changeView(atTime(player.currentTime).id, true)
      }
      settings.close()
    } catch (err) {
      console.warn(err)
      if (!world) stage.dataset.api = 'static'
      status.textContent = '所选模式暂不可用，已保留原模式。'
    } finally {
      switching = false
      refreshSettings()
      if (resume) {
        if (document.hidden) resumeAfterHide = true
        else play()
      }
    }
  }
  choices[0].onclick = () => selectRenderer(false)
  choices[1].onclick = () => selectRenderer(true)
  let shot = 0
  async function changeView(id, immediate = false) {
    if (shot !== id) sound.chapter(id % 8)
    shot = id
    const token = ++viewRequest
    await ready
    const view = await world?.load(id)
    if (token !== viewRequest) return
    if (world) world.transition(view, immediate)
    else {
      const path =
        '/' +
        [
          'cover',
          'city',
          'peaks',
          'hall',
          'sunset',
          'boats',
          'stars',
          'moon',
          'cover',
          'realhall',
          'sunset',
          'moon',
        ][id] +
        '.webp'
      const url = (p) => 'url(' + Scroll.textures[p] + ')'
      stage.style.backgroundImage = url(path) + (id === 3 ? ',' + url('/vista.webp') : '')
    }
  }
  function reveal() {
    idle = 0
    document.body.classList.remove('watching')
  }
  for (const type of ['pointermove', 'pointerdown', 'keydown', 'focusin'])
    window.addEventListener(type, reveal)
  function setSound(on) {
    sound.set(on)
    music.setAttribute('aria-pressed', on)
    music.title = on ? '关闭音乐' : '开启音乐'
    music.setAttribute('aria-label', music.title)
  }
  function setVoice(on) {
    player.muted = !on
    voice.setAttribute('aria-pressed', on)
    voice.title = on ? '关闭朗读' : '开启朗读'
    voice.setAttribute('aria-label', voice.title)
    voice.querySelector('use').setAttribute('href', on ? '#voiceOn' : '#voiceOff')
    state()
  }
  function state() {
    const playing = running()
    $('#caption').textContent = scenes[index][0]
    for (const el of [control, $('#listen')])
      el.querySelector('use').setAttribute('href', playing ? '#pause' : '#play')
    control.title = playing ? '暂停' : player.ended ? '重播' : !index ? '播放' : '继续'
    control.setAttribute('aria-label', control.title)
    $('#listen span').textContent = playing ? '暂停' : player.ended ? '重播' : cue < 0 ? '听全文' : '继续'
    sound.narrating(playing && !player.muted)
    if (!playing) reveal()
  }
  function play() {
    if (!audioChosen) {
      audioChosen = true
      setSound(true)
    }
    player.play().catch((err) => {
      if (err.name === 'AbortError') return
      console.error(err)
      $('#error').hidden = false
    })
  }
  function toggle() {
    if (running()) player.pause()
    else {
      if (!index || player.ended) sync(0)
      play()
    }
  }
  function showLine() {
    const current = cues[cue]
    $('.chapter').textContent =
      headings[cue] ?? '第' + '〇一二三四五六七八'[index] + '幕　' + scenes[index][1]
    const lines =
      cue === 0
        ? ['滕王阁序', '唐 · 王勃']
        : cue === 75
          ? ['滕王阁诗']
          : current.text.match(/[^，？！。；]+[，？！。；]?/g)
    if (cue === 58) lines.splice(0, 2, lines[0] + lines[1])
    $('.lines').innerHTML = lines
      .map(
        (s, i) =>
          '<span style="animation-delay:' +
          i * 0.44 +
          's">' +
          (cue === 0 || cue === 75 ? s : annotate(s)) +
          '</span>',
      )
      .join('<br>')
    verse.classList.remove('vanish')
    updateHighlight()
  }
  // The MP3 clock is authoritative for seeking, chapter transitions and the text.
  function sync(t, seeking = false) {
    const next = Math.max(
      0,
      cues.findLastIndex((c) => c.start <= t),
    )
    if (next !== cue) {
      cue = next
      const chapter = scenes.findLastIndex((s, i) => i > 0 && s[2] <= cue)
      if (index !== chapter) {
        index = chapter
        intro.hidden = true
        verse.hidden = false
        document.body.classList.add('inside')

        state()
      }
      showLine()
    }
    const { id } = atTime(t)
    if (shot !== id || seeking) changeView(id, seeking)
    const end = cues[cue + 1]?.start
    verse.classList.toggle('vanish', !!end && t > end - 0.24 && running())
  }
  for (const event of ['play', 'pause', 'ended', 'volumechange']) player.addEventListener(event, state)
  player.onseeked = () => {
    if (index) sync(player.currentTime)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      resumeAfterHide = running()
      player.pause()
    } else if (resumeAfterHide) {
      resumeAfterHide = false
      play()
    }
  })
  $('#enter').onclick = toggle
  $('#center').onclick = () => world?.resetView()
  control.onclick = toggle
  music.onclick = () => {
    audioChosen = true
    setSound(!sound.enabled)
  }
  voice.onclick = () => setVoice(player.muted)
  full.onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }
  if (!document.fullscreenEnabled) full.hidden = true
  document.addEventListener('fullscreenchange', () => {
    full.querySelector('use').setAttribute('href', document.fullscreenElement ? '#shrink' : '#expand')
    full.title = document.fullscreenElement ? '退出全屏' : '全屏'
    full.setAttribute('aria-label', full.title)
  })

  // Both reading modes share the same text and sentence indices as the recording.
  const { groupStarts } = Scroll.text
  const rows = []
  for (const [i, c] of cues.entries()) {
    if (i === 0) continue
    if (i === 75) {
      $('#original').insertAdjacentHTML('beforeend', '<h3>滕王阁诗</h3>')
      continue
    }
    if (groupStarts.includes(i)) $('#original').append(document.createElement('p'))
    const row = document.createElement('span')
    row.className = 'sentence'
    row.dataset.cue = i

    row.innerHTML =
      '<span class="source">' +
      annotate(c.text) +
      '</span><span class="translation">' +
      translations[i] +
      '</span>'
    rows[i] = row
    $('#original').lastChild.append(row)
  }
  $('#background').innerHTML = background
    .map(([heading, body]) => '<h3>' + heading + '</h3><p>' + body + '</p>')
    .join('')
  function updateHighlight(force = false) {
    const current = rows[cue === 0 ? 1 : cue === 75 ? 76 : cue]
    $('#original .current')?.classList.remove('current')
    current?.classList.add('current')
    if (!reader.open || mode === 'context' || !current || performance.now() < scrollHold) return
    const box = article.getBoundingClientRect(),
      line = current.getBoundingClientRect()
    if (force || line.bottom > box.bottom - 22 || line.top < box.top) {
      article.scrollBy({
        top: line.top - box.top - box.height * 0.26,
        behavior: force ? 'instant' : 'smooth',
      })
    }
  }
  for (const type of ['wheel', 'touchmove'])
    article.addEventListener(type, () => (scrollHold = performance.now() + 8000))
  function showMode(which) {
    mode = which
    reader.dataset.mode = mode
    for (const k of ['paired', 'plain', 'context']) $('#' + k).setAttribute('aria-pressed', k === mode)
    $('#original').hidden = mode === 'context'
    $('#background').hidden = mode !== 'context'
    $('#pinyin').disabled = mode === 'context'
    article.scrollTop = 0
    scrollHold = 0
    if (cue > 1) updateHighlight(true)
  }
  for (const k of ['paired', 'plain', 'context']) $('#' + k).onclick = () => showMode(k)
  $('#pinyin').onclick = () => {
    const off = document.body.classList.toggle('noPinyin')
    $('#pinyin').setAttribute('aria-pressed', !off)
  }
  $('#read').onclick = () => {
    resumeAfterRead = running()
    player.pause()
    $('#readerTrack').append(track)
    reader.showModal()
    showMode(mode)
  }
  $('#closeReader').onclick = () => reader.close()
  reader.onclose = () => {
    $('#total').before(track)
    if (resumeAfterRead) play()
    resumeAfterRead = false
    reveal()
  }
  reader.onclick = (e) => {
    if (e.target === reader) reader.close()
  }
  $('#listen').onclick = () => {
    resumeAfterRead = false
    scrollHold = 0
    if (!running()) setVoice(true)
    toggle()
    if (cue >= 0) updateHighlight()
  }
  const preview = $('#preview')
  function previewAt(e) {
    if (stage.classList.contains('grabbing')) return
    const bounds = scrub.getBoundingClientRect()
    const fraction = Math.max(
      0,
      Math.min(1, (e.clientX - bounds.left - 5.5) / Math.max(1, bounds.width - 11)),
    )
    const t = fraction * duration
    const line = cues.findLast((c) => c.start <= t)
    const label = scenes.findLast((s, i) => i > 0 && cues[s[2]].start <= t)[0]
    preview.textContent = clock(t) + '　' + label + ' · ' + line.text.split(/[，。！？；]/)[0]
    preview.hidden = false
    const margin = preview.offsetWidth / 2 + 12
    preview.style.left = Math.min(innerWidth - margin, Math.max(margin, e.clientX)) - bounds.left + 'px'
  }
  let dragBar = false,
    resumeBar = false
  scrub.addEventListener('pointermove', previewAt)
  scrub.addEventListener('pointerleave', () => {
    if (!dragBar) preview.hidden = true
  })
  scrub.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return
    previewAt(e)
    dragBar = true
    resumeBar = running() || (!index && !reader.open)
    player.pause()
  })
  function finishSeek() {
    if (!dragBar) return
    dragBar = false
    preview.hidden = true
    scrub.blur()
    if (resumeBar && !document.hidden) {
      if (!index) sync(0)
      play()
    }
  }
  for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, finishSeek)
  // This is the only control allowed to change the audio position.
  scrub.oninput = () => {
    reveal()
    scrollHold = 0
    resumeAfterRead = false
    const t = Math.min(Number(scrub.value), duration - 0.01)
    const begin = !index && !reader.open
    player.currentTime = t
    sync(t, true)
    if (begin && !dragBar) play()
    updateHighlight(true)
  }
  window.addEventListener('keydown', (e) => {
    if (gpuDialog.open || settings.open) return
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (
      e.target === scrub &&
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(
        e.key,
      ) &&
      !scrub.matches(':focus-visible')
    )
      e.preventDefault()
    if (reader.open) {
      if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
        e.preventDefault()
        if (!e.repeat) $('#listen').click()
      }
      return
    }
    if (e.code === 'Space') {
      e.preventDefault()
      if (!e.repeat) toggle()
    }
    if (e.code === 'KeyM') music.click()
    if (e.code === 'KeyV') voice.click()
    if (e.code === 'KeyF' && !full.hidden) full.click()
  })
  state()
  let last = performance.now()
  function frame(now) {
    const dt = Math.min(0.065, (now - last) / 1000)
    last = now
    requestAnimationFrame(frame)
    if (document.hidden) return
    if (running() && !reader.open && !settings.open && !dragBar && !stage.classList.contains('grabbing')) {
      idle += dt
      if (idle >= 4.5) document.body.classList.add('watching')
    }
    const t = player.currentTime
    if (index) sync(t)
    if (reader.open || !document.body.classList.contains('watching')) {
      const bar = scrub
      bar.value = t
      bar.style.setProperty('--played', (t / duration) * 100 + '%')
      bar.setAttribute('aria-valuetext', clock(t))
      if (reader.open) $('#clock').textContent = clock(t) + ' / ' + clock(duration)
      else $('#elapsed').textContent = clock(t)
    }
    world?.tick(dt, index ? atTime(t) : undefined)
  }
  requestAnimationFrame(frame)
})()
