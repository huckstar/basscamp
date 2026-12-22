import * as engine from '../music/engine'
import type { Chapter } from '../chapters/score'
import { barAt, toScore, toTrack, type Region } from '../chapters/timeline'
import { parts, type Part, type PartMix } from './parts'
import { scheduleBar } from './band'
import { Stretch } from './stretch'
import { sampleRate } from './isolate'
import type { Recording } from './tracks'

export type MixPreset = 'Full mix' | 'Bass up' | 'Bass solo' | 'No bass'
export const jamPresets: Record<MixPreset, [number, number]> = {
  'Full mix': [100, 100],
  'Bass up': [150, 50],
  'Bass solo': [100, 0],
  'No bass': [0, 100],
}
export type Levels = {
  bass: number
  band: number
  volume: number
  metro: boolean
  strips?: PartMix
  solo?: Part
}
// Solo is non-destructive. A muted instrument can still be auditioned.
// Imported two-stem mixes never inherit practice-band faders or solos.
export function instrumentLevels(level: Levels, recording: boolean): PartMix | undefined {
  if (recording) return undefined
  if (!level.solo) return level.strips ?? {}
  return Object.fromEntries(parts.map((p) => [p, p === level.solo ? level.strips?.[p] || 100 : 0]))
}
export type JamOptions = {
  chapter: Chapter
  track?: Recording
  cues: number[]
  range: Region
  rate: number
  loop: boolean
  count: boolean
  levels: Levels
  clipTempo?: number
}

export function renderMix(level: Levels, recording: boolean) {
  const base = level.volume * 0.01
  const solo = !recording && !!level.solo
  return {
    bass: (solo ? 0 : level.bass) * base * (recording ? 1 : 0.67),
    kit: (solo ? 100 : level.band) * base * (recording ? 1 : 0.82),
    click: level.metro ? base * 70 : 0,
  }
}
// The shared audio clock drives sound, the score and count-in. Only bars
// within the scheduling horizon are enqueued. No drift from timer jitter.
export class JamClock {
  private zero: number
  private beat: number
  private next: number
  private nextClock: number
  private stretch?: Stretch
  private length: number
  private offset: number
  private finished = false
  readonly duration: number
  constructor(
    private options: JamOptions,
    position: number,
  ) {
    const { track, chapter, cues, range, rate, levels, count } = options
    this.offset = position
    this.length = range.to - range.from
    this.duration = this.length / rate
    const score = toScore(chapter, cues, position)
    const bar = chapter.bars[barAt(chapter, score)]
    this.beat =
      (toTrack(chapter, cues, bar.time + bar.duration) - toTrack(chapter, cues, bar.time)) /
      bar.meter /
      rate
    if (options.clipTempo || this.beat < 0.19 || this.beat > 2)
      this.beat = 60 / (options.clipTempo || bar.bpm) / rate
    engine.newTrack(renderMix(levels, !!track), instrumentLevels(levels, !!track))
    this.zero = engine.clock() + 0.071 + (count ? 4 * this.beat : 0)
    if (count) engine.countIn(this.zero, this.beat / 4, 4)
    this.nextClock = this.zero
    this.next = position
    this.schedule()
  }
  private schedule() {
    const { chapter, track, cues, range, loop, rate } = this.options
    let remaining = 32
    while (!this.finished && this.nextClock < engine.clock() + 0.58 && remaining-- > 0) {
      if (this.next >= range.to - 0.00001) {
        if (!loop) {
          this.finished = true
          break
        }
        this.next = range.from
        this.stretch = undefined
      }
      const idx = barAt(chapter, toScore(chapter, cues, this.next))
      const bar = chapter.bars[idx]
      if (track) {
        if (!this.stretch) this.stretch = new Stretch(track, this.next, range.to, rate)
        const pair = this.stretch.pull()
        engine.queueStereo(pair.bass, sampleRate, this.nextClock, 'bass')
        engine.queueStereo(pair.band, sampleRate, this.nextClock, 'kit')
        const end = this.stretch.finished ? range.to : this.next + pair.seconds * rate
        if (this.options.clipTempo) {
          const beat = 60 / this.options.clipTempo
          for (let i = Math.ceil((this.next - 0.000001) / beat); i * beat < end - 0.000001; i++) {
            engine.clickBeat(this.nextClock + (i * beat - this.next) / rate, i % 4 === 0)
          }
        } else
          for (let i = idx; i < chapter.bars.length; i++) {
            const current = chapter.bars[i]
            if (toTrack(chapter, cues, current.time) >= end - 0.000001) break
            for (let j = 0; j < current.meter; j++) {
              const t = toTrack(
                chapter,
                cues,
                current.time + (j * current.duration) / current.meter,
              )
              if (t >= this.next - 0.000001 && t < end - 0.000001)
                engine.clickBeat(this.nextClock + (t - this.next) / rate, j === 0)
            }
          }
        this.nextClock += pair.seconds
        this.next = end
      } else {
        const end = Math.min(range.to, bar.time + bar.duration)
        scheduleBar(chapter, bar, this.next, end, this.nextClock, rate, range.to)
        this.nextClock += (end - this.next) / rate
        this.next = end
      }
    }
  }
  // Convert a timestamp reported by the input detector to the same
  // musical coordinate as the backing without relying on a repaint.
  musicalTime(when: number) {
    return this.offset + (when - this.zero) * this.options.rate
  }
  position() {
    this.schedule()
    const { range, rate, loop } = this.options
    const elapsed = engine.heardTime() - this.zero
    const played = Math.max(0, elapsed) * rate
    const cursor = this.offset - range.from + played
    const cycles = Math.floor(cursor / this.length)
    const done = !loop && cursor >= this.length
    return {
      seconds: done ? range.to : range.from + (cursor % this.length),
      played,
      cycles,
      done,
      count: elapsed < 0 && this.options.count ? Math.min(4, Math.ceil(-elapsed / this.beat)) : 0,
    }
  }
}
