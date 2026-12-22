// Injected by browser tests only. Schedule the practice tones into an isolated input.
;(() => {
  const Real = window.AudioContext
  const test = (window.musicTest = { events: [], oscs: [], errors: [] })
  window.AudioContext = class extends Real {
    constructor(...opts) {
      super(...opts)
      test.context = this
    }
  }
  const play = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (when, ...args) {
    if (this.buffer)
      test.events.push({ time: when, len: this.buffer.duration, at: this.context.currentTime })
    return play.call(this, when, ...args)
  }
  const op = OscillatorNode.prototype.start
  OscillatorNode.prototype.start = function (when, ...args) {
    test.oscs.push({ time: when, hz: this.frequency.value })
    return op.call(this, when, ...args)
  }
  if (navigator.mediaDevices)
    navigator.mediaDevices.getUserMedia = async (opts) => {
      test.micRequest = opts
      test.destination = test.context.createMediaStreamDestination()
      return test.destination.stream
    }
  window.addEventListener('error', (e) => test.errors.push(e.message))
  test.pluck = (m, when, d = 0.27, level = 0.16) => {
    const ctx = test.context,
      f = 440 * Math.pow(2, (m - 69) / 12)
    for (let i = 1; i <= 6; i++) {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = f * i
      g.gain.setValueAtTime(0.000001, when)
      g.gain.linearRampToValueAtTime(level / Math.sqrt(i), when + 0.002)
      g.gain.exponentialRampToValueAtTime((level * 0.35) / i, when + d - 0.024)
      g.gain.exponentialRampToValueAtTime(0.000001, when + d)
      o.connect(g).connect(test.destination)
      o.start(when)
      o.stop(when + d + 0.015)
    }
  }
  test.playQueen = (bps, mode = 'mic') => {
    const ctx = test.context,
      sp = 15 / bps,
      delay = 1 / 22,
      start = test.events.find((e) => Math.abs(e.len - 0.35) < 0.0001).time
    test.start = start
    for (let r = 0; r < 2; r++) {
      for (const [i, m, l] of [
        [0, 28, 1.5],
        [4, 28, 1.5],
        [8, 28, 1.65],
        [14, 28, 1.15],
        [16, 28, 1.5],
        [19, 28, 1.85],
        [22, 31, 1.5],
        [24, 28, 1.25],
        [26, 33, 2.6],
        [30, 33, 0.8],
        [31, 31, 0.9],
      ]) {
        const t = start + (i + 32 * r) * sp
        if (mode === 'mic') test.pluck(m, t + 0.005, l * sp)
        else
          setTimeout(
            () => {
              document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true }))
            },
            1000 * (t + delay - ctx.currentTime),
          )
      }
    }
  }
})()
