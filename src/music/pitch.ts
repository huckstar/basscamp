export type Pitch = { frequency: number; midi: number; cents: number; confidence: number }
export type InputFrame = { pitch: Pitch | null; level: number; attack: boolean; when: number }

// Cover at least three cycles of low E at common interface sample rates.
// AnalyserNode requires a power of two between 32 and 32768.
export function analysisSize(rate: number) {
  return Math.min(32768, Math.max(2048, 2 ** Math.ceil(Math.log2(rate * 0.08))))
}

// A normalized square difference pitch detector for monophonic bass.
// The comparison window ends at the latest sample. The variable window
// keeps high notes responsive and compares multiple cycles for low notes.
export class BassDetector {
  private signal: Float32Array
  private similarity: Float32Array
  private stride: number
  private rate: number
  private lo: number
  private hi: number
  private length: number
  constructor(sampleRate: number, frameSize = 4096) {
    this.stride = Math.max(1, Math.round(sampleRate / 11025))
    this.rate = sampleRate / this.stride
    this.length = Math.floor(frameSize / this.stride)
    this.signal = new Float32Array(this.length)
    this.lo = Math.floor(this.rate / 350)
    this.hi = Math.min(Math.ceil(this.rate / 34), Math.floor(this.length * 0.48))
    this.similarity = new Float32Array(this.hi + 2)
  }
  detect(samples: Float32Array, floor = 0.002): Pitch | null {
    const { length: n, stride, signal: x, similarity: score, rate, lo, hi } = this
    let mean = 0,
      energy = 0
    const first = samples.length - n * stride
    for (let i = 0, k = first; i < n; i++, k += stride) {
      let sum = 0
      for (let j = 0; j < stride; j++) sum += samples[k + j]
      x[i] = sum / stride
      mean += x[i]
    }
    mean /= n
    const check = Math.ceil(rate * 0.017)
    for (let i = 0; i < n; i++) {
      x[i] -= mean
      if (i >= n - check) energy += x[i] * x[i]
    }
    if (energy < floor * floor * check) return null
    const minSize = Math.round(rate * 0.022)
    let best = 0
    for (let lag = lo - 1; lag <= hi + 1; lag++) {
      const len = Math.min(n - lag, Math.max(minSize, Math.floor(lag * 1.14)))
      let ab = 0,
        terms = 0
      for (let i = n - len; i < n; i++) {
        const a = x[i],
          b = x[i - lag]
        ab += a * b
        terms += a * a + b * b
      }
      const r = (2 * ab) / (terms + 1e-12)
      score[lag] = r
      best = Math.max(r, best)
    }
    // Prefer the earliest strong peak to avoid interpreting two periods as one.
    if (best < 0.7) return null
    for (let k = lo; k <= hi; k++) {
      const left = score[k - 1],
        peak = score[k],
        right = score[k + 1]
      if (peak < best * 0.934 || peak < 0.7 || peak <= left || peak < right) continue
      const adjust = (right - left) / (2 * (2 * peak - left - right) || 1)
      const hz = rate / (k + Math.max(-0.5, Math.min(0.5, adjust)))
      const exact = 69 + 12 * Math.log2(hz / 440)
      const midi = Math.round(exact)
      return { frequency: hz, midi, cents: Math.round((exact - midi) * 100), confidence: peak }
    }
    return null
  }
}

export function rms(samples: Float32Array, start: number, end: number) {
  let sum = 0
  for (let i = start; i < end; i++) sum += samples[i] * samples[i]
  return Math.sqrt(sum / (end - start))
}

// An onset is latched while the attack settles. A sustained note may be
// displayed indefinitely, but only counts again after a new attack or pitch.
export class OnsetTracker {
  private detector: BassDetector
  private period: number
  private silence = true
  private quietSince = -1
  private started = -10
  private lastAttack = -10
  private candidate = -1
  private stable = 0
  private previous = -1
  private pending = false
  private lastEnergy = 0
  constructor(rate: number, frameSize = 4096) {
    this.detector = new BassDetector(rate, frameSize)
    this.period = Math.round(0.013 * rate)
  }
  frame(samples: Float32Array, time: number, floor = 0.003): InputFrame {
    const count = samples.length
    const level = rms(samples, count - this.period, count)
    const old = rms(samples, count - 3 * this.period, count - this.period)
    const fresh = level >= floor
    if (!fresh && this.quietSince < 0) this.quietSince = time
    if (fresh) this.quietSince = -1
    if (!fresh && time - this.quietSince > 0.035) {
      this.silence = true
      this.previous = -1
      this.pending = false
    }
    const reattack =
      // A fast repeat can leave just one quiet frame. The leading edge of
      // the new pluck can already be in that frame, barely above the floor.
      (this.lastEnergy < floor * 1.26 && level > Math.max(floor * 2.66, this.lastEnergy * 2.5)) ||
      level > Math.max(old * 1.56, this.lastEnergy * 1.22, floor * 1.26)
    this.lastEnergy = level
    if (
      fresh &&
      (this.silence || reattack) &&
      time - this.started > 0.075 &&
      time - this.lastAttack > 0.031
    ) {
      this.pending = true
      this.started = time - 0.012
      this.candidate = -1
      this.stable = 0
      this.silence = false
    }
    const pitch = fresh ? this.detector.detect(samples, floor * 0.75) : null
    const midi = pitch?.midi ?? -1
    if (midi === this.candidate) this.stable++
    else {
      this.stable = 1
      this.candidate = midi
    }
    let attack = false,
      when = time
    if (pitch && this.stable >= 2 && time - this.lastAttack > 0.06) {
      const changed = this.previous !== midi && pitch.confidence >= 0.8
      if ((this.pending && time - this.started >= 0.034) || (changed && !this.pending)) {
        when = this.pending && time - this.started < 0.125 ? this.started : time - 0.05
        this.lastAttack = time
        this.previous = midi
        attack = true
        this.pending = false
      }
    }
    return { pitch, level, attack, when }
  }
}
