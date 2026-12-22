/**
 * A personal playing offset includes both the audio hardware and the
 * player's own timing. Treat the result as an opt-in estimate. Require a
 * reliable cluster and ignore outliers, sympathetic noise and double hits.
 */
export const calibrationBeats = 6
export const beatPeriod = 0.8
export const leadBeats = 4
type Estimate = { delay: number; count: number; spread: number }
const median = (values: number[]) => {
  const ordered = [...values].sort((a, b) => a - b)
  const mid = Math.floor(ordered.length / 2)
  return ordered.length % 2 ? ordered[mid] : (ordered[mid - 1] + ordered[mid]) / 2
}

export class OffsetCheck {
  readonly offsets: Array<number | null> = Array(calibrationBeats).fill(null)
  constructor(readonly zero: number) {}
  add(when: number, midi: number) {
    if (midi !== 28) return false
    const index = Math.round((when - this.zero) / beatPeriod)
    if (index < 0 || index >= calibrationBeats || this.offsets[index] !== null) return false
    const delta = Math.round(1000 * (when - (this.zero + index * beatPeriod)))
    if (delta < -155 || delta > 390) return false
    this.offsets[index] = delta
    return true
  }
  estimate(): Estimate | null {
    const times = this.offsets.filter((v): v is number => v !== null)
    if (times.length < 4) return null
    const middle = median(times)
    const group = times.filter((delta) => Math.abs(delta - middle) <= 48)
    if (group.length < 4) return null
    const delay = Math.round(median(group) / 5) * 5
    if (delay < -100 || delay > 350) return null
    return { delay, count: group.length, spread: Math.max(...group) - Math.min(...group) }
  }
}
