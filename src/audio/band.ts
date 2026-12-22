import * as engine from '../music/engine'
import type { Bar, Chapter } from '../chapters/score'
import { bandChart, fadeFor } from './bandChart'
import { playHit, playTone } from './instruments'

// Schedule each instrument against the same score and range as the tab.
// A seek inside a sustained chord resumes the sample after its pick attack.
export function scheduleBar(
  chapter: Chapter,
  bar: Bar,
  from: number,
  to: number,
  when: number,
  rate: number,
  regionEnd = to,
) {
  const { song } = chapter
  const { meter, kit } = bar
  const unit = 15 / bar.bpm
  const seconds = unit / rate
  const raw = Math.max(0, (from - bar.time) / unit)
  const offset = raw < 0.0001 ? 0 : raw
  const end = Math.min((to - bar.time) / unit, meter * 4)
  const zero = when - offset * seconds
  const level = fadeFor(chapter, bar)
  const notes = bar.notes
    .filter((n) => n.tick < end - 0.0001)
    .map((n) => ({ ...n, length: Math.min(n.length, end - n.tick) }))
  engine.queue(
    { ...song, kit, meter },
    { notes, ticks: end, start: 0 },
    zero,
    seconds,
    offset,
    false,
    level,
  )

  const { hits, tones } = bandChart(chapter).bars[bar.index]
  for (const hit of hits) {
    if (hit.at < offset - 0.0001 || hit.at >= end - 0.0001) continue
    const start = zero + hit.at * seconds
    playHit(hit, start, (regionEnd - from) / rate - (start - when), level, bar.index)
  }
  for (const tone of tones) {
    const start = Math.max(offset, tone.at)
    const stop = Math.min(end, tone.at + tone.length)
    if (start >= stop - 0.0001) continue
    playTone(
      tone,
      zero + start * seconds,
      (stop - start) * seconds,
      (start - tone.at) * seconds,
      level,
    )
  }
}
