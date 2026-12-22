import { atTime } from '../chapters/score'
import type { StudyBlock, Region } from '../chapters/timeline'
export type CueNote = { time: number; midi: number; block: number }
export type TakeSummary = {
  total: number
  matched: number
  played: number
  wrong: number
  missed: number
  extra: number
  timing: number
  review: number | null
}
export function passageCues(blocks: StudyBlock[]) {
  return blocks.flatMap(({ window, phrase }, block) =>
    phrase.notes.map((note) => ({
      time: window.from + (note.tick / phrase.ticks) * (window.to - window.from),
      midi: note.midi,
      block,
    })),
  )
}
// Feedback for one play-along pass. Only individual attack times and pitches
// reach this object. No samples or take data are written to browser storage.
export class TakeMeter {
  readonly targets: CueNote[]
  readonly hit = new Map<number, { match: boolean; delta: number }>()
  private played = 0
  private extra = 0
  private good = 0
  constructor(
    guide: CueNote[],
    range: Region,
    readonly rate: number,
  ) {
    this.targets = guide.filter((n) => n.time >= range.from - 0.0001 && n.time < range.to - 0.0001)
  }
  get count() {
    return this.good
  }
  add(position: number, midi: number) {
    const list = this.targets
    if (
      !list.length ||
      position < list[0].time - 0.2 * this.rate ||
      position > list.at(-1)!.time + 0.2 * this.rate
    )
      return
    this.played++
    const i = atTime(list, position, (n) => n.time)
    const next = list[i + 1]
    const index = next && Math.abs(next.time - position) < Math.abs(list[i].time - position) ? i + 1 : i
    const delta = (position - list[index].time) / this.rate
    if (Math.abs(delta) > 0.175 || this.hit.has(index)) {
      this.extra++
      return
    }
    const match = list[index].midi === midi
    if (match) this.good++
    this.hit.set(index, { match, delta })
  }
  summary(): TakeSummary {
    const group = new Map<number, { issue: number; total: number }>()
    let ms = 0
    for (const [i, target] of this.targets.entries()) {
      const stats = group.get(target.block) ?? { issue: 0, total: 0 }
      const onset = this.hit.get(i)
      stats.total++
      if (!onset?.match) stats.issue++
      else ms += onset.delta * 1000
      group.set(target.block, stats)
    }
    // Bias the recommendation toward repeated trouble over one isolated miss.
    let review: number | null = null,
      worst = 0
    for (const [block, g] of group) {
      const score = g.issue / (g.total + 2)
      if (score > worst) {
        review = block
        worst = score
      }
    }
    return {
      matched: this.good,
      total: this.targets.length,
      played: this.played,
      wrong: this.hit.size - this.good,
      missed: this.targets.length - this.hit.size,
      extra: this.extra,
      timing: Math.round(ms / Math.max(1, this.good)),
      review,
    }
  }
}
