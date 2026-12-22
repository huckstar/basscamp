import { midiName, strings, tuning, type Song, type Note, type Kit } from '../music/course'
import type { Topic } from './topics'
export type Texture = 'pulse' | 'verse' | 'lift' | 'hook' | 'space' | 'solo' | 'fade' | 'stop'
export type Measure = { meter: number; kit: Kit; chord: string; notes: Note[] }
export type Bar = Measure & {
  bpm: number
  index: number
  time: number
  duration: number
  section: number
  texture: Texture
}
export type Section = {
  name: string
  day: number
  index: number
  start: number
  end: number
  first: number
  count: number
}
export type Study = {
  title: string
  topic: Topic
  action: string
  section: number
  bar: number
  bars: number
}
export type Day = Study & { index: number; first: number; last: number; start: number; end: number }
export type Chapter = { song: Song; bars: Bar[]; sections: Section[]; days: Day[]; duration: number }
export type Clip = { song: Song; key: string; label: string; detected?: boolean; blockIndex?: number }
export const secondsLabel = (t: number) =>
  Math.floor(Math.max(0, t) / 60) + ':' + String(Math.floor(Math.max(0, t)) % 60).padStart(2, '0')

export function fingering(midi: number, near = 4) {
  const exact = Math.min(55, Math.max(28, midi))
  let score = Infinity,
    str = 3
  for (let i = 3; i >= 0; i--) {
    const f = exact - tuning[i]
    if (f < 0 || f > 12) continue
    const d = f === 0 && near <= 3 ? 0.2 : Math.abs(f - near)
    if (d < score) {
      score = d
      str = i
    }
  }
  return { string: str, fret: exact - tuning[str], midi: exact }
}

function lengths(notes: Note[], ticks: number) {
  return notes.map((n, i) => {
    const gap = (notes[i + 1]?.tick ?? ticks) - n.tick
    const length = Math.min(gap, n.length || Math.min(3.1, gap * 0.78))
    if (n.tick < 0 || gap <= 0 || length <= 0 || n.string < 0 || n.fret > 12 || n.fret < 0)
      throw new Error('Invalid teaching measure at ' + n.tick)
    return { ...n, length }
  })
}

// The shorthand in arrangements.ts is tick:string+fret[:sounding ticks[:articulation]].
// A tick is a sixteenth, so 6 is the "&" after beat two. Blank measures
// are intentional rests, e.g. when the other instruments lead in.
export function scoreTools(song: Song) {
  function bar(chord: string, line: string, meter = song.meter, kit = song.kit): Measure {
    const notes: Note[] = line.trim()
      ? line
          .trim()
          .split(/\s+/)
          .map((item) => {
            const [t, place, len, fx] = item.split(':')
            const string = strings.findIndex((s) => s === place[0])
            const fret = Number(place.slice(1))
            return {
              tick: Number(t),
              midi: tuning[string] + fret,
              string,
              fret,
              length: Number(len ?? 0),
              technique: fx as Note['technique'],
            }
          })
      : []
    return { meter, kit, chord, notes: lengths(notes, meter * 4) }
  }
  function core(...chords: string[]) {
    const result: Measure[] = []
    const per = song.meter * 4
    for (let start = 0; start < song.ticks; start += per) {
      const notes = song.notes
        .filter((n) => n.tick >= start && n.tick < start + per)
        .map((n) => ({ ...n, tick: n.tick - start }))
      result.push({
        meter: song.meter,
        kit: song.kit,
        chord: chords[result.length] ?? chords[0],
        notes: lengths(notes, per),
      })
    }
    return result
  }
  function loop(n: number, ...pattern: (Measure | Measure[])[]) {
    return Array.from({ length: n }, () => pattern.flat()).flat()
  }
  function shift(measure: Measure, amount: number, chord: string, near = 4): Measure {
    const notes = measure.notes.map((note) => {
      let m = note.midi + amount
      while (m < 28) m += 12
      while (m > 55) m -= 12
      return { ...note, ...fingering(m, near) }
    })
    return { ...measure, chord, notes }
  }
  function change(measure: Measure, chord: string) {
    return { ...measure, chord }
  }
  const sections: Section[] = [],
    bars: Bar[] = [],
    studies: Study[] = []
  let time = 0
  function add(
    day: number,
    name: string,
    texture: Texture,
    sequence: (Measure | Measure[])[],
    bpm = song.bpm,
  ) {
    const first = bars.length,
      start = time
    for (const measure of sequence.flat()) {
      const duration = (measure.meter * 60) / bpm
      bars.push({
        ...measure,
        section: sections.length,
        index: bars.length,
        texture,
        bpm,
        time,
        duration,
      })
      time += duration
    }
    sections.push({
      index: sections.length,
      day: day - 1,
      name,
      first,
      count: bars.length - first,
      start,
      end: time,
    })
  }
  function teach(title: string, topic: Topic, action: string, section: number, bar = 0, bars = 1) {
    studies.push({ title, topic, action, section, bar, bars })
  }
  function finish(): Chapter {
    if (studies.length !== 7) throw new Error('Expected seven days for ' + song.title)
    const days = studies.map((study, index): Day => {
      const list = index === 6 ? sections : sections.filter((s) => s.day === index)
      const first = list[0],
        last = list.at(-1)!
      const target = sections[study.section]
      if (!list.includes(target) || study.bar + study.bars > target.count)
        throw new Error('Invalid daily exercise in ' + song.title + ' day ' + (index + 1))
      return { ...study, index, first: first.index, last: last.index, start: first.start, end: last.end }
    })
    return { song, sections, bars, days, duration: time }
  }
  return { bar, core, loop, shift, change, add, teach, finish }
}

export function barPhrase(c: Chapter, start: number, count: number) {
  const parts = c.bars.slice(start, start + count)
  const first = parts[0]
  let ticks = 0
  const notes: Note[] = []
  for (const bar of parts) {
    if (bar.meter !== first.meter || bar.bpm !== first.bpm) break
    for (const n of bar.notes) notes.push({ ...n, tick: n.tick + ticks })
    ticks += bar.meter * 4
  }
  return { notes, ticks, start: 0 }
}

export function splitPoint(notes: Note[], ticks: number) {
  if (notes.length < 2) return ticks
  const min = notes[0].tick,
    max = notes.at(-1)!.tick
  const points = Array.from({ length: Math.floor((ticks - 1) / 4) }, (_, i) => (i + 1) * 4)
  const options = points.filter((p) => p > min && p <= max)
  return options.length
    ? options.sort((a, b) => Math.abs(a - ticks / 2) - Math.abs(b - ticks / 2))[0]
    : notes[Math.floor(notes.length / 2)].tick
}
export function sectionClip(c: Chapter, day: number, start?: number, bars?: number): Clip {
  const study = c.days[day]
  const section = c.sections[study.section]
  if (day === 0 && start === undefined) return { song: c.song, key: c.song.id, label: c.song.section }
  const index = start ?? section.first + study.bar
  const here = c.sections[c.bars[index].section]
  const first = c.bars[index]
  const focus = start === undefined ? study : c.days[here.day]
  const { notes, ticks } = barPhrase(c, index, bars ?? study.bars)
  if (!notes.length) return { song: c.song, key: c.song.id, label: c.song.section }
  const lead = notes[0],
    last = notes.at(-1)!
  const location = (n: Note) =>
    `${midiName(n.midi)} on ${strings[n.string]} ${n.fret === 0 ? 'open' : 'fret ' + n.fret}`
  const split = splitPoint(notes, ticks)
  const clip: Song = {
    ...c.song,
    notes,
    split,
    ticks,
    kit: first.kit,
    bpm: first.bpm,
    meter: first.meter,
    skill: focus.title,
    section: here.name,
    parts: ['First part', 'Second part'],
    instructions: [
      `Start with ${location(lead)}. Count ${first.meter} quarter-note beats in every bar of this phrase.`,
      focus.action,
      `Finish with ${location(last)}. Keep the count going and return to the opening note without pausing.`,
    ],
    tip: focus.action,
    listenFor: `Find ${here.name.toLowerCase()} in the recording. Listen for the move from ${midiName(lead.midi)} to ${midiName(last.midi)}. The study gives you a simplified way to play it.`,
  }
  return { song: clip, key: dayKey(c, day), label: here.name }
}
export const dayKey = (c: Chapter, day: number) =>
  day === 0 ? c.song.id : c.song.id + '-day' + (day + 1)

export function atTime<T>(rows: T[], seconds: number, start: (row: T) => number) {
  let lo = 0,
    hi = rows.length
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1
    if (start(rows[mid]) <= seconds + 0.00001) lo = mid
    else hi = mid
  }
  return lo
}
