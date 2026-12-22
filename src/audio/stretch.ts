import { sampleRate, type Channels } from './isolate'
import type { Recording } from './tracks'

export type AudioPair = { bass: Channels; band: Channels; seconds: number }
// WSOLA. The two stems use exactly the same grain positions. This preserves
// stereo, and changing levels mid-song cannot put either stem out of time.
// Only a short rolling buffer is stretched, even on an eight-minute track.
const step = 1764,
  cross = 1104,
  radius = 680
const fade = Float32Array.from({ length: cross }, (_, i) => 0.5 - 0.5 * Math.cos((Math.PI * i) / cross))

export class Stretch {
  private cursor = 0
  private last = -1
  private first: number
  private stop: number
  private stemCount: number
  private size: number
  private guide: Float32Array
  private secondary: Float32Array
  private bodies: Channels
  private bass: Channels
  private mixed: boolean
  constructor(
    source: Recording,
    from: number,
    to: number,
    readonly speed: number,
  ) {
    this.first = Math.floor(from * sampleRate)
    this.stop = Math.min(source.body[0].length, Math.round(to * sampleRate))
    this.mixed = source.type === 'mix'
    this.size = Math.max(1, Math.round((this.stop - this.first) / speed))
    this.stemCount = Math.max(source.body.length, source.bass.length)
    this.bodies = source.body
    this.bass = source.bass
    this.guide = source.body[0]
    this.secondary = source.bass[0]
  }
  get finished() {
    return this.cursor >= this.size
  }

  // Search near the expected position for similar waveforms. A weak
  // distance penalty keeps edits local even during silence or held tones.
  private align(target: number) {
    const ref = this.last + step,
      a = this.guide,
      b = this.secondary
    const lo = Math.max(this.first, target - radius)
    const hi = Math.min(this.stop - step - cross, target + radius)
    if (this.last < 0 || hi <= lo || ref + cross > this.stop) return target
    let best = -Infinity,
      winner = target
    const test = (index: number, stride: number) => {
      let xy = 0,
        power = 0
      for (let k = 0; k < cross; k += stride) {
        const x1 = a[ref + k],
          y1 = a[index + k],
          x2 = b[ref + k],
          y2 = b[index + k]
        xy += x1 * y1 + x2 * y2
        power += x1 * x1 + y1 * y1 + x2 * x2 + y2 * y2
      }
      const error = (index - target) / radius
      const match = (2 * xy) / (power + 0.000001) - 0.055 * error * error
      if (match > best) {
        best = match
        winner = index
      }
    }
    for (let i = lo; i <= hi; i += 8) test(i, 12)
    const rough = winner
    best = -Infinity
    for (let i = Math.max(lo, rough - 8); i <= Math.min(hi, rough + 8); i++) test(i, 3)
    return winner
  }
  pull(): AudioPair {
    const size = Math.min(this.size - this.cursor, step * 16)
    const bass = Array.from({ length: this.stemCount }, () => new Float32Array(size))
    const band = bass.map(() => new Float32Array(size))
    const seconds = size / sampleRate
    for (let offset = 0; offset < size; offset += step) {
      const target = this.first + Math.round((this.cursor + offset) * this.speed)
      const at = this.speed === 1 ? target : this.align(target)
      const len = Math.min(step, size - offset)
      const last = this.last
      const mix = this.speed === 1 || last < 0 ? 0 : Math.min(cross, len, this.stop - (last + step))
      for (let j = 0; j < this.stemCount; j++) {
        const original = this.bodies[j] ?? this.bodies[0],
          stem = this.bass[j] ?? this.bass[0]
        const isolated = bass[j],
          rest = band[j]
        for (let i = 0; i < len; i++) {
          let pos = at + i
          // Extend the last grain by reflection without playing the next section.
          if (pos >= this.stop)
            pos = this.stop - 1 - ((pos - this.stop) % Math.max(1, this.stop - this.first))
          let v = original[pos],
            s = stem[pos]
          if (i < mix) {
            const t = fade[i],
              prev = last + step + i
            v = t * v + (1 - t) * original[prev]
            s = t * s + (1 - t) * stem[prev]
          }
          const envelope = Math.min(
            1,
            (this.cursor + offset + i + 1) / 132,
            (this.size - this.cursor - offset - i) / 176,
          )
          isolated[i + offset] = envelope * s
          rest[i + offset] = envelope * (this.mixed ? v - s : v)
        }
      }
      this.last = at
    }
    this.cursor += size
    return { band, bass, seconds }
  }
}
