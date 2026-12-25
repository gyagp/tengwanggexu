Scroll.sound = (() => {
  'use strict'
  // Plucked pentatonic strings. Each upper partial decays faster than the last.
  const phrases = [
    [0, 7, 12, 14, 16, 14, 12, 7],
    [-5, 2, 7, 12, 9, 7, 4, 2],
    [4, 9, 14, 16, 19, 16, 14, 9],
    [2, 7, 9, 12, 14, 9, 7, 4],
    [-3, 4, 9, 12, 16, 19, 21, 16],
    [0, 7, 12, 16, 14, 12, 9, 7],
    [-5, 2, 7, 9, 14, 12, 9, 7],
    [-12, 0, 7, 12, 14, 12, 7, 0],
  ]
  let ac,
    out,
    strings,
    when,
    step = 0,
    chapter = 0
  function pluck(at, note, loud) {
    const hz = 146.83 * 2 ** (note / 12)
    const pan = ac.createStereoPanner()
    pan.pan.value = 0.32 * Math.sin(step)
    pan.connect(strings)
    for (let i = 1; i <= 7; i++) {
      const tone = ac.createOscillator(),
        gain = ac.createGain()
      const freq = hz * i * Math.sqrt(1 + 0.00019 * i * i)
      tone.frequency.setValueAtTime(freq * 1.007, at)
      tone.frequency.exponentialRampToValueAtTime(freq, at + 0.17)
      const decay = 5 / Math.pow(i, 0.8)
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(loud / i ** 1.42, at + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.00005, at + decay)
      tone.connect(gain).connect(pan)
      tone.start(at)
      tone.stop(at + decay + 0.1)
    }
  }
  function prepare() {
    ac = new AudioContext()
    out = ac.createGain()
    out.gain.value = 0
    out.connect(ac.destination)
    strings = ac.createGain()
    strings.connect(out)
    const hall = ac.createConvolver(),
      ir = ac.createBuffer(2, ac.sampleRate * 4, ac.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const b = ir.getChannelData(ch)
      for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * (1 - i / b.length) ** 3.7
    }
    hall.buffer = ir
    strings.connect(hall).connect(out)
    when = ac.currentTime + 0.02
    setInterval(() => {
      if (ac.state !== 'running' || !sound.enabled) return
      when = Math.max(ac.currentTime, when)
      while (when < ac.currentTime + 0.32) {
        const pos = step % 8
        const phrase = phrases[chapter]
        pluck(when, phrase[pos], pos === 0 ? 0.17 : 0.105)
        if (!pos) pluck(when + 0.075, phrase[0] - 12, 0.09)
        if (pos === 4 && step % 16 === 4) pluck(when + 0.23, phrase[3] + 12, 0.048)
        when += [1.52, 0.73, 0.54, 1.08, 1.64, 0.71, 1.07, 2.05][pos]
        step++
      }
    }, 90)
  }
  let narrating = false
  function level() {
    if (ac) out.gain.setTargetAtTime(sound.enabled ? (narrating ? 0.21 : 0.55) : 0, ac.currentTime, 0.19)
  }
  const sound = {
    enabled: false,
    set(on) {
      if (!ac) prepare()
      if (on) ac.resume()
      this.enabled = on
      level()
    },
    narrating(on) {
      if (narrating === on) return
      narrating = on
      level()
    },
    chapter(i) {
      chapter = i
      step = 0
      if (ac) when = ac.currentTime + 0.45
    },
  }

  return { sound }
})()
