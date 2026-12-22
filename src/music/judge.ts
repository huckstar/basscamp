import type { Input } from '../progress'
import type { Note, Phrase } from './course'

export type Judgement = { kind: 'perfect' | 'good' | 'wrong' | 'miss'; delta: number; detected?: number }
export type Target = { time: number; index: number; round: number; note: Note; grade?: Judgement }
export type Result = {
  input: Input
  speed: number
  score: number
  pitchErrors: number
  misses: number
  bestCombo: number
  perfect: number
  good: number
  extras: number
  tendency: number
  targets: Target[]
  amount: number
}
export const passes = 2
export class Judge {
  readonly targets: Target[] = []
  readonly window: number
  readonly perfectWindow: number
  readonly input: Input
  private combo = 0
  private bestCombo = 0
  private extras = 0
  private last = -10
  constructor(
    readonly phrase: Phrase,
    readonly seconds: number,
    input: Input,
  ) {
    this.input = input
    this.window = Math.min(0.215, Math.max(0.135, seconds * 1.13))
    this.perfectWindow = this.window * 0.48
    for (let round = 0; round < passes; round++) {
      phrase.notes.forEach((note, index) => {
        this.targets.push({ time: (note.tick + round * phrase.ticks) * seconds, note, index, round })
      })
    }
  }
  tick(time: number) {
    // Leave enough time for the mic detector to obtain two complete periods.
    const cutoff = time - this.window - (this.input === 'mic' ? 0.13 : 0)
    for (const t of this.targets) {
      if (t.time >= cutoff) break
      if (!t.grade) {
        this.combo = 0
        t.grade = { kind: 'miss', delta: 0 }
      }
    }
  }
  hit(time: number, midi?: number): Target | null {
    if (time < this.targets[0].time - this.window || time > this.targets.at(-1)!.time + this.window)
      return null
    // Match the closest onset, including already-filled slots. A double tap
    // on one target must not earn credit for its neighbour.
    if (time - this.last < 0.049) return null
    this.last = time
    let near = this.targets[0]
    for (const t of this.targets) {
      if (Math.abs(t.time - time) < Math.abs(near.time - time)) near = t
    }
    const delta = time - near.time
    if (near.grade || Math.abs(delta) > this.window) {
      this.extras++
      this.combo = 0
      return null
    }
    const wrong = this.input === 'mic' && midi !== near.note.midi
    const kind = wrong ? 'wrong' : Math.abs(delta) <= this.perfectWindow ? 'perfect' : 'good'
    near.grade = { kind, delta, detected: midi }
    if (!wrong) {
      this.combo++
      this.bestCombo = Math.max(this.bestCombo, this.combo)
    } else this.combo = 0
    return near
  }
  snapshot(round: number) {
    const grades: Record<number, Judgement> = {}
    let hits = 0
    for (const t of this.targets) {
      if (t.grade) {
        if (round === t.round) grades[t.index] = t.grade
        if (t.grade.kind === 'perfect' || t.grade.kind === 'good') hits++
      }
    }
    return { grades, hits, total: this.targets.length, combo: this.combo }
  }
  finish(speed: number): Result {
    this.tick(Infinity)
    const { input, bestCombo, targets, extras } = this
    const n = (kind: Judgement['kind']) => targets.filter((t) => t.grade?.kind === kind).length
    const perfect = n('perfect'),
      good = n('good')
    // Extra taps reduce the score without turning a single surplus pluck
    // into a failed take. The denominator discourages tapping at random.
    const score = Math.round((100 * (perfect + good * 0.78)) / (targets.length + extras * 0.55))
    const tendency = targets.reduce(
      (sum, t) => sum + (t.grade?.kind === 'perfect' || t.grade?.kind === 'good' ? t.grade.delta : 0),
      0,
    )
    return {
      input,
      speed,
      score,
      bestCombo,
      perfect,
      good,
      extras,
      pitchErrors: n('wrong'),
      misses: n('miss'),
      tendency: Math.round((1000 * tendency) / Math.max(1, perfect + good)),
      targets,
      amount: 0,
    }
  }
}
