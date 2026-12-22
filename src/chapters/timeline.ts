import { atTime, barPhrase, fingering, splitPoint, type Chapter, type Clip } from './score'
import type { Recording } from '../audio/tracks'
import type { Note, Phrase } from '../music/course'
import type { Detected } from '../audio/isolate'

export type Scope = 'song' | 'day' | 'range' | number
export type Region = { from: number; to: number }
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export function makeCues(chapter: Chapter, duration = chapter.duration) {
  return [...chapter.sections.map((s) => s.start * (duration / chapter.duration)), duration]
}
export function isValidCues(chapter: Chapter, cues: number[], duration: number) {
  return (
    cues.length === chapter.sections.length + 1 &&
    cues[0] === 0 &&
    Math.abs(cues.at(-1)! - duration) < 0.01 &&
    cues.every((x, i) => Number.isFinite(x) && (!i || x > cues[i - 1]))
  )
}
export function cueAt(cues: number[], seconds: number) {
  return Math.min(
    cues.length - 2,
    atTime(cues, seconds, (x) => x),
  )
}
export function regionFor(c: Chapter, cues: number[], day: number, scope: Scope, custom: Region): Region {
  if (scope === 'range') return custom
  if (scope === 'song') return { from: 0, to: cues.at(-1)! }
  const a = scope === 'day' ? c.days[day].first : scope,
    b = scope === 'day' ? c.days[day].last : scope
  return { from: cues[a], to: cues[b + 1] }
}
export function toScore(c: Chapter, cues: number[], position: number) {
  const i = cueAt(cues, position)
  const sec = c.sections[i]
  return sec.start + ((position - cues[i]) / (cues[i + 1] - cues[i])) * (sec.end - sec.start)
}
export function toTrack(c: Chapter, cues: number[], time: number) {
  const i = atTime(c.sections, time, (s) => s.start),
    section = c.sections[i]
  return cues[i] + ((time - section.start) / (section.end - section.start)) * (cues[i + 1] - cues[i])
}
export function barAt(c: Chapter, seconds: number) {
  return atTime(c.bars, seconds, (b) => b.time)
}

export function followBar(c: Chapter, cues: number[], position: number) {
  const time = toScore(c, cues, position),
    i = barAt(c, time),
    b = c.bars[i],
    s = c.sections[b.section]
  const index = s.first + Math.floor((i - s.first) / 2) * 2
  const count = b.meter > 4 ? 1 : Math.min(2, s.first + s.count - index)
  const first = count === 1 ? i : index
  return {
    first,
    count,
    bar: b,
    barNo: i + 1,
    from: toTrack(c, cues, c.bars[first].time),
    to: toTrack(c, cues, c.bars[first + count]?.time ?? c.duration),
  }
}
export type Follow = ReturnType<typeof followBar>
export function practiceWave(c: Chapter) {
  const samples: number[] = []
  for (const b of c.bars) {
    const start = Math.round(b.time * 16),
      end = Math.round((b.time + b.duration) * 16)
    for (let i = start; i < end; i++) {
      const t = ((i - start) / (end - start)) * b.meter * 4
      const power = b.notes.reduce(
        (v, n) =>
          n.tick <= t && n.tick + n.length >= t
            ? Math.max(v, 0.38 + 0.44 * Math.exp(-(t - n.tick) * 2))
            : v,
        0.05,
      )
      const drums = Math.exp(-(t % 4) * 1.5)
      const a = power + 0.27 * drums + 0.13 * Math.abs(Math.sin(41 * i + 5))
      samples.push(
        Math.min(0.99, a) *
          (b.texture === 'space'
            ? 0.69
            : b.texture === 'fade'
              ? 1 - (0.8 * (b.index - c.sections[b.section].first)) / c.sections[b.section].count
              : 1),
      )
    }
  }
  return Float32Array.from(samples)
}

function fromDetections(notes: Detected[], from: number, to: number, ticks: number) {
  const result: Note[] = []
  let pos = 3
  const rate = ticks / (to - from)
  let start = atTime(notes, from, (n) => n.time)
  for (let i = start; i < notes.length && notes[i].time < to - 0.001; i++) {
    const n = notes[i]
    if (n.time < from - 0.004) continue
    const m = n.midi < 28 ? n.midi + 12 : n.midi > 55 ? n.midi - 12 : n.midi
    const finger = fingering(m, pos)
    if (finger.fret > 0) pos = finger.fret
    const tick = clamp((n.time - from) * rate, 0, ticks - 0.001)
    const length = Math.min(ticks - tick, Math.max(0.1, (n.end - n.time) * rate))
    const last = result.at(-1)
    if (last && tick - last.tick < 0.25) continue
    if (last) last.length = Math.min(last.length, tick - last.tick)
    result.push({ ...finger, tick, length })
  }
  return result
}

// The recorded bass gets its own time-proportional note lane. Tempo and
// section cues are approximate until the player aligns their edition.
export function followPhrase(c: Chapter, follow: Follow, track?: Recording, clipTempo = 0): Phrase {
  const phrase = clipTempo
    ? {
        notes: [],
        ticks: Math.max(1, Math.round(((follow.to - follow.from) * clipTempo) / 15)),
        start: 0,
      }
    : barPhrase(c, follow.first, follow.count)
  if (!track) return phrase
  return { ...phrase, notes: fromDetections(track.notes, follow.from, follow.to, phrase.ticks) }
}
export function detectedClip(c: Chapter, day: number, f: Follow, phrase: Phrase): Clip | null {
  // Quantize only a private copy for the optional slow practice exercise.
  // Avoid inventing missing attacks or influencing full-song playback.
  const notes: Note[] = []
  for (const n of phrase.notes) {
    const tick = clamp(Math.round(n.tick), 0, phrase.ticks - 1)
    if (tick === notes.at(-1)?.tick) continue
    const last = notes.at(-1)
    if (last) last.length = Math.min(last.length, tick - last.tick)
    notes.push({ ...n, tick, length: Math.min(phrase.ticks - tick, Math.max(0.3, n.length)) })
  }
  if (!notes.length) return null
  const bpm = clamp(Math.round((15 * phrase.ticks) / (f.to - f.from)), 45, 210)
  const song = {
    ...c.song,
    section: 'Detected notes',
    parts: ['First part', 'Second part'] as [string, string],
    skill: 'Check the bass by ear',
    meter: f.bar.meter,
    kit: f.bar.kit,
    bpm,
    ticks: phrase.ticks,
    notes,
    split: splitPoint(notes, phrase.ticks),
    tip: 'These pitches are estimated. Compare against Bass solo before drilling them.',
    listenFor:
      'This is a practice draft from your bass audio. The timing is rounded to sixteenths and out-of-range notes are moved by an octave.',
    instructions: [
      'Use Bass solo to check for drum hits mistaken for notes.',
      'Try the suggested positions or play the same pitches in a more comfortable place.',
      'Keep the notes you trust. Go back to Play along to hear the original timing.',
    ] as [string, string, string],
  }
  return { song, detected: true, label: 'Detected notes', key: c.song.id + '-draft-' + day }
}

// A short clip should retain the chapter tempo. Scaling a four-minute song
// map down to a ten-second excerpt would make the tab and click unusable.
export function clipWindow(c: Chapter, position: number, length: number, bpm: number): Follow {
  const bar = { ...c.bars[0], meter: 4, kit: 'funk' as const, bpm }
  const duration = (bar.meter * 60) / bpm
  const group = bar.meter === 4 ? 2 : 1
  const i = Math.max(0, Math.floor(Math.min(length - 0.001, position) / duration))
  const first = group * Math.floor(i / group)
  return {
    first,
    count: group,
    bar,
    barNo: i + 1,
    from: first * duration,
    to: Math.min(length, (first + group) * duration),
  }
}
export function currentWindow(c: Chapter, cues: number[], position: number, clipTempo: number) {
  return clipTempo ? clipWindow(c, position, cues.at(-1)!, clipTempo) : followBar(c, cues, position)
}
export type StudyBlock = {
  window: Follow
  phrase: Phrase
  label: string
  section: number
  anchor: number
}
export function studyBlocks(c: Chapter, cues: number[], track?: Recording, clipTempo = 0) {
  const blocks: StudyBlock[] = []
  const end = cues.at(-1)!
  let t = 0
  // Empty measures stay in playback. Skip them only for the exercise that
  // waits for the player to produce a pitch.
  while (t < end - 0.0001) {
    const window = currentWindow(c, cues, t + 0.00001, clipTempo)
    if (window.to <= t) throw new Error('Non-increasing phrase times.')
    const phrase = followPhrase(c, window, track, clipTempo)
    const sec = c.sections[window.bar.section]
    const first = window.first + 1 - (clipTempo ? 0 : sec.first)
    const label =
      (clipTempo ? 'Clip' : sec.name) +
      ' · ' +
      (window.count === 1 ? 'Bar ' + first : 'Bars ' + first + '–' + (first + window.count - 1))
    if (phrase.notes.length)
      blocks.push({ window, phrase, label, section: clipTempo ? -1 : sec.index, anchor: window.first })
    t = window.to
  }
  return blocks
}

// A recording may have a cut verse or a longer intro. Keep earlier anchors
// fixed. Optionally redistribute only the still-unmarked part of the song.
export function cueLimits(cues: number[], index: number, stretch: boolean) {
  const end = cues.at(-1)!
  const gap = Math.min(0.1, end / (cues.length * 30))
  return {
    low: cues[index - 1] + gap,
    high: stretch ? end - gap * (cues.length - 1 - index) : cues[index + 1] - gap,
    gap,
  }
}
export function moveCue(cues: number[], index: number, at: number, stretch: boolean) {
  if (index <= 0 || index >= cues.length - 1 || !Number.isFinite(at)) return cues
  const { low, high, gap } = cueLimits(cues, index, stretch)
  const value = clamp(at, low, high)
  const time = cues.slice()
  time[index] = value
  if (stretch) {
    const end = time.at(-1)!
    const scale = (end - value) / (end - cues[index])
    for (let i = index + 1; i < time.length - 1; i++) {
      time[i] = clamp(
        value + (cues[i] - cues[index]) * scale,
        time[i - 1] + gap,
        end - gap * (time.length - 1 - i),
      )
    }
  }
  return time
}
