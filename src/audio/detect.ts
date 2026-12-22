import { OnsetTracker } from '../music/pitch'
import { sampleRate, type Channels, type Detected } from './isolate'

// These are suggestions for navigating an imported bass part. They are
// deliberately excluded from automatic grading against the teaching score.
export class BassCues {
  private tracker = new OnsetTracker(sampleRate)
  private pending = new Float32Array(4096)
  private previous = 0
  private consumed = 0
  private peak = 0.005
  private cues: Detected[] = []
  private recent: Detected | null = null

  add(part: Channels, absoluteOffset: number) {
    const skip = Math.max(0, this.consumed - absoluteOffset)
    const x = part[0],
      y = part[1] ?? x
    const buffer = new Float32Array(4096 + x.length - skip)
    buffer.set(this.pending)
    for (let i = skip; i < x.length; i++) {
      this.previous += 0.112 * (0.5 * (x[i] + y[i]) - this.previous)
      buffer[4096 + i - skip] = this.previous
    }
    const advance = 704
    let start = 0
    const end = buffer.length - 4096
    for (; start + advance <= end;) {
      start += advance
      const now = (this.consumed + start) / sampleRate
      const data = buffer.subarray(start, start + 4096)
      const value = this.tracker.frame(data, now, Math.max(0.0016, this.peak * 0.065))
      this.peak = Math.max(this.peak * 0.997, value.level)
      if (!value.pitch || value.pitch.confidence < 0.77 || value.level < this.peak * 0.072) continue
      const { midi } = value.pitch
      if (midi < 26 || midi > 59) continue
      const last = this.recent
      if (value.attack) {
        const time = Math.max(0, value.when)
        if (last && time - last.time < (last.midi === midi ? 0.108 : 0.072)) continue
        if (last) last.end = Math.min(last.end, time)
        this.recent = { time, end: now, midi }
        this.cues.push(this.recent)
      } else if (last && last.midi === midi && now - last.end < 0.125) last.end = now
    }
    this.pending.set(buffer.subarray(start, start + 4096))
    this.consumed += start
  }
  finish() {
    return this.cues.filter((c) => c.end - c.time > 0.047)
  }
}
