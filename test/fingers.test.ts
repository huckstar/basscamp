import { describe, it, expect } from 'vitest'
import { chapters } from '../src/chapters/arrangements'
import { sectionClip } from '../src/chapters/score'
import { type Note, segmentOf, songs, tuning } from '../src/music/course'
import { handAt, planFingers, rhythmDrill, shapeDrill, strokeKey } from '../src/music/fingers'

const study = (id: string) => planFingers(songs.find((s) => s.id === id)!.notes)
const shape = (id: string) => study(id).map((c) => c.finger)

describe('hand positions', () => {
  it('follows the written examples and keeps the hand still through crossings', () => {
    expect(shape('army')).toEqual([3, 3, 1, 3, 1, 4, 3])
    expect(shape('feelgood')).toEqual([2, 1, 4, 2, 4, 4, 2, 4, 2])
    expect(shape('money').slice(0, 2)).toEqual([1, 4])
    expect(shape('sunshine').slice(0, 7)).toEqual([3, 3, 1, 3, 3, 2, 1])
    expect(shape('dust')).toEqual([0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1])
    expect(shape('dean-town')).toEqual(Array(16).fill(1))
    expect(study('apt').some((c) => c.shift)).toBe(false)
  })

  it('teaches one finger per fret and the smaller span near the nut', () => {
    for (const key of ['compact', 'wide'] as const) {
      const { notes } = shapeDrill(key)
      expect(notes.map((n) => n.fret)).toEqual(key === 'wide' ? [5, 6, 7, 8] : [1, 2, 3])
      expect(notes.every((n) => n.string === 2 && n.midi === tuning[2] + n.fret)).toBe(true)
      expect(planFingers(notes).map((c) => c.finger)).toEqual(
        key === 'wide' ? [1, 2, 3, 4] : [1, 2, 4],
      )
    }
  })

  it('shows the preparation and landing of a slide without changing fingers', () => {
    const cues = study('together')
    expect(cues[2].shift).toBe(true)
    expect(cues[3]).toMatchObject({ finger: cues[2].finger, stroke: 'slide' })
    expect(cues[4]).toMatchObject({ finger: 1, stroke: 'm' })
    expect(cues[5].finger).toBe(3)
  })
})

describe('strokes and counting', () => {
  it('continues through the loop boundary, counting strokes rather than notes', () => {
    const loop = (id: string, cycle: number) =>
      planFingers(songs.find((s) => s.id === id)!.notes, undefined, cycle).map((c) => c.stroke)
    expect(loop('dust', 0).at(-1)).toBe('i')
    expect(loop('dust', 1)[0]).toBe('m')
    expect(loop('dust', 2)[0]).toBe('i')
    expect(loop('together', 1)).toEqual(['m', 'i', 'm', 'slide', 'i', 'm'])
    expect(loop('stop', 1)).toEqual(loop('stop', 0))
    expect(loop('money', 1)).toEqual(loop('money', 0))
  })
  it('alternates only actual fingerstyle attacks, including across a silence', () => {
    const phrase = rhythmDrill('rests')
    const cues = planFingers(phrase.notes)
    expect(cues.map((c) => [c.note.tick, c.stroke])).toEqual([
      [0, 'i'],
      [2, 'm'],
      [6, 'i'],
      [8, 'm'],
      [12, 'i'],
      [14, 'm'],
    ])
    expect(handAt(cues, 1.95, 16)).toEqual({ index: 0, rest: false })
    expect(handAt(cues, 4, 16).rest).toBe(true)
    expect(handAt(cues, 5.999, 16).rest).toBe(true)
    expect(handAt(cues, 6, 16)).toEqual({ index: 2, rest: false })
    expect(handAt(cues, 10.001, 16).rest).toBe(true)
    expect(handAt(cues.slice(1), 0, 16)).toEqual({ index: 0, rest: true })
  })
  it('maps each subdivision to an even count on the open E string', () => {
    for (const [key, total] of [
      ['quarters', 4],
      ['eighths', 8],
      ['sixteenths', 16],
    ] as const) {
      const pattern = rhythmDrill(key)
      const cues = planFingers(pattern.notes)
      expect(pattern.ticks).toEqual(16)
      expect(cues).toHaveLength(total)
      cues.forEach((c, i) => {
        expect(c.finger).toBe(0)
        expect(c.stroke).toBe(i % 2 ? 'm' : 'i')
        expect(c.note).toMatchObject({ tick: (i * 16) / total, string: 3, fret: 0, midi: 28 })
      })
    }
  })
  it('skips another attack on a hammer, pull or slide and distinguishes slap and pop', () => {
    const notes: Note[] = [0, 2, 0, 4, 5, 5, 5, 5].map((fret, i) => ({
      tick: i * 2,
      length: 1.6,
      fret,
      midi: 28 + fret,
      string: 3,
      technique: (
        [undefined, 'hammer', 'pull', undefined, 'slide', 'slap', 'pop', undefined] as const
      )[i],
    }))
    const cues = planFingers(notes)
    expect(cues.map((c) => c.stroke)).toEqual([
      'i',
      'hammer',
      'pull',
      'm',
      'slide',
      'slap',
      'pop',
      'i',
    ])
    expect(strokeKey(cues)).toContain('H = hammer-on')
    expect(strokeKey(study('stop'))).toBe('i = index pop · T = thumb slap')
    expect(
      study('funky')
        .slice(-4)
        .map((c) => [c.finger, c.stroke]),
    ).toEqual([
      [1, 'i'],
      [3, 'hammer'],
      [1, 'm'],
      [3, 'hammer'],
    ])
    expect(
      study('comeon')
        .slice(9, 12)
        .map((c) => c.finger),
    ).toEqual([1, 2, 1])
  })
  it('plucks the first attack if a section starts after the source of a slide', () => {
    const song = songs.find((s) => s.id === 'together')!
    const clip = segmentOf({ ...song, split: song.notes[3].tick }, 2)
    const cues = planFingers(song.notes, clip)
    expect(cues[0]).toMatchObject({ stroke: 'i', finger: shape('together')[3], shift: false })
    expect(cues[0].note.tick).toBe(0)
    expect(cues[1].stroke).toBe('m')
    expect(song.notes[3].technique).toBe('slide')
  })
})

it('covers every day and split without changing a note, losing a finger or carrying a phantom attack', () => {
  for (const chapter of chapters) {
    for (const day of chapter.days) {
      const { song } = sectionClip(chapter, day.index)
      const original = structuredClone(song.notes)
      const whole = planFingers(song.notes)
      for (const part of [0, 1, 2] as const) {
        const phrase = segmentOf(song, part)
        const cues = planFingers(song.notes, phrase)
        expect(cues.map((c) => c.note)).toEqual(phrase.notes)
        const fretting = whole.filter(
          (c) => c.note.tick >= phrase.start && c.note.tick < phrase.start + phrase.ticks,
        )
        expect(cues.map((c) => c.finger)).toEqual(fretting.map((c) => c.finger))
        let plucks = 0
        for (const [i, cue] of cues.entries()) {
          const { stroke, note, finger } = cue
          if (note.fret === 0 ? finger !== 0 : finger < 1 || finger > 4)
            throw Error('Bad fingering in ' + song.id)
          if (stroke === 'i' || stroke === 'm') {
            if (stroke !== (plucks++ % 2 ? 'm' : 'i')) throw Error('Bad pluck in ' + song.id)
          } else if (stroke !== 'slap' && stroke !== 'pop') {
            const previous = cues[i - 1]
            expect(previous.note.string).toBe(note.string)
            if (stroke === 'slide') expect(finger).toBe(previous.finger)
            if (stroke === 'hammer') expect(finger).toBeGreaterThan(previous.finger)
            if (stroke === 'pull') expect(finger).toBeLessThan(previous.finger)
          }
        }
      }
      expect(song.notes).toEqual(original)
    }
  }
})
