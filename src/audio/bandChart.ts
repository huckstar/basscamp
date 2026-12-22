import type { Bar, Chapter } from '../chapters/score'
import { channel, parts, type Part, type Tone, type Voice, type MeasureParts } from './parts'
import { drumChart } from './drumChart'
import { modernBand } from './modernBand'

const chromatic: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const above = (midi: number, floor: number) => floor + ((((midi - floor) % 12) + 12) % 12)
function harmony(symbol: string) {
  const root = chromatic[symbol[0]] + (symbol[1] === '#' ? 1 : symbol[1] === 'b' ? -1 : 0)
  const suffix = symbol.replace(/^[A-G][b#]?/, '')
  const majorSeven = suffix.startsWith('maj')
  const third = suffix.startsWith('m') && !majorSeven ? 3 : 4
  const seventh = majorSeven ? 11 : 10
  const degrees = suffix.includes('9')
    ? [third, seventh, 14]
    : suffix.includes('7')
      ? [third, 7, seventh]
      : [0, third, 7]
  const triad = (floor: number) => degrees.map((d) => above(root + d, floor)).sort((a, b) => a - b)
  const bass = above(root, 40)
  return { bass, third, triad, top: above(root, 57), power: [bass, bass + 7, bass + 12] }
}

type Line = [at: number, interval: number, length: number, bend?: number][]
// Original short responses in the local key. At each chord or meter change
// the phrases resolve against the bar being played, including split chords.
const blues: Line[] = [
  [
    [0, 7, 3.3, 2],
    [4, 10, 1.5],
    [6, 12, 4.6],
    [11, 10, 1.4],
    [13, 7, 2.8],
  ],
  [
    [1, 3, 1],
    [2, 5, 1],
    [3, 6, 1],
    [4, 7, 4.8],
    [10, 5, 2.7],
    [13, 3, 1],
    [14, 0, 1.8],
  ],
  [
    [0, 12, 1.6],
    [2, 12, 5.2],
    [8, 15, 2.8, 1],
    [11, 12, 1.3],
    [13, 10, 2.6],
  ],
  [
    [0, 7, 6, 2],
    [6, 5, 1.6],
    [8, 3, 1.6],
    [10, 0, 5.6],
  ],
  [
    [2, 7, 1.8],
    [4, 10, 2.7],
    [7, 12, 1.5],
    [9, 15, 3, 2],
    [12, 12, 3.8],
  ],
  [
    [0, 10, 1.6],
    [2, 12, 2.9],
    [5, 10, 1],
    [6, 7, 1.5],
    [8, 6, 1.6],
    [10, 5, 1.6],
    [12, 3, 3.8],
  ],
  [
    [0, 0, 1.7],
    [2, 3, 1.8],
    [4, 5, 1.6],
    [6, 7, 1.8],
    [8, 10, 1],
    [9, 12, 1],
    [10, 15, 2.7],
    [13, 12, 2.7],
  ],
  [
    [0, 10, 3.5, 2],
    [4, 7, 1.8],
    [6, 3, 1.8],
    [8, 0, 7.6],
  ],
]
const saxSeven: Line[] = [
  [
    [0, 0, 3],
    [4, 3, 2.2],
    [6.66, 5, 1.3],
    [8, 7, 5.8],
    [14.66, 10, 1.3],
    [16, 12, 6.3],
    [22.66, 10, 1.3],
    [24, 7, 3.5],
  ],
  [
    [2.66, 7, 1.3],
    [4, 10, 2.5],
    [6.66, 7, 1.3],
    [8, 5, 3.8],
    [12, 3, 6.2],
    [18.66, 5, 1.3],
    [20, 7, 3.5],
    [24, 3, 3.7],
  ],
  [
    [0, 7, 5.9],
    [6.66, 10, 1.3],
    [8, 12, 3.7],
    [12, 10, 2.3],
    [14.66, 12, 1.3],
    [16, 15, 3.4],
    [20, 12, 7.5],
  ],
  [
    [0, 10, 3],
    [4, 7, 5.6],
    [10.66, 5, 1.3],
    [12, 3, 2.5],
    [14.66, 2, 1.3],
    [16, 0, 8.8],
    [26.66, -2, 1.3],
  ],
]
const funkPiano: Line[] = [
  [
    [0, 7, 1.5],
    [3, 10, 0.8],
    [4, 12, 2.5],
    [7, 10, 0.7],
    [8, 7, 1.5],
    [11, 5, 1.7],
    [14, 2, 1.5],
  ],
  [
    [2, 2, 1.3],
    [4, 7, 1.3],
    [6, 10, 1.5],
    [9, 12, 1.6],
    [11, 7, 1.5],
    [14, 10, 1.3],
  ],
  [
    [0, 0, 2.6],
    [3, 2, 1.4],
    [5, 4, 1],
    [6, 7, 1.4],
    [9, 10, 1.6],
    [12, 12, 2.6],
  ],
  [
    [1, 12, 1.6],
    [4, 10, 1.6],
    [6, 7, 2.7],
    [10, 4, 1.6],
    [12, 2, 1.1],
    [14, 0, 1.6],
  ],
]

export function fadeFor(chapter: Chapter, bar: Bar) {
  if (bar.texture !== 'fade') return 1
  const left = chapter.bars.length - bar.index
  return Math.min(
    1,
    0.12 + (left - 1) / Math.max(1, Math.min(8, chapter.sections[bar.section].count - 1)),
  )
}

function score(c: Chapter, bar: Bar): MeasureParts {
  const { id } = c.song
  const { texture, index } = bar
  const section = c.sections[bar.section]
  const { name } = section
  const n = index - section.first
  const odd = !!(n % 2)
  const phase = n % 4
  const first = n === 0
  const last = n === section.count - 1
  const solo = texture === 'solo'
  const hook = texture === 'hook'
  const pulse = texture === 'pulse'
  const lift = texture === 'lift'
  const open = hook || lift
  const fade = texture === 'fade'
  const drop = texture === 'space'
  const ticks = bar.meter * 4
  const changes = bar.chord.split(' ').map(harmony)
  const chord = (t: number) => changes[Math.floor((t / ticks) * changes.length)]
  const tones: Tone[] = []
  const add = (
    voice: Voice,
    at: number,
    length: number,
    pitch: number | number[],
    strength = 1,
    bend = 0,
  ) => {
    const pitches = typeof pitch === 'number' ? [pitch] : pitch
    if (at < 0 || at >= ticks) throw new RangeError('Out-of-bar cue in ' + id + ' ' + name)
    tones.push({
      voice,
      at,
      length: Math.min(length, ticks - at),
      pitches,
      strength,
      bend,
      upstroke: at % 4 >= 2,
    })
  }
  const chordHit = (voice: Voice, at: number, length: number, strength = 1, floor = 54) =>
    add(voice, at, length, voice === 'drive' ? chord(at).power : chord(at).triad(floor), strength)
  const chops = (slots: number[], strength = 1, gate = 0.8, floor = 59) => {
    for (const p of slots)
      chordHit(
        'clean',
        p,
        gate + (p % 4 === 0 ? 0.18 : 0),
        strength * (p % 4 === 1 ? 0.9 : 1.17),
        floor,
      )
  }
  const scratch = (...slots: number[]) => {
    for (const p of slots) add('muted', p, 0.28, chord(p).triad(57).slice(0, 2), 0.67)
  }
  const line = (voice: Voice, notes: Line, strength = 1, root?: number) => {
    for (const [at, interval, length, bend] of notes) {
      const base = root ?? chord(at).top
      add(voice, at, length, base + interval, strength * (at % 4 === 0 ? 1 : 0.92), bend)
    }
  }
  const answer = (offset = 0, strength = 1, root?: number) =>
    line('lead', blues[(n + offset) % blues.length], strength, root)
  const horns = (at: number, length: number, strength = 1) => {
    const triad = chord(at).triad(60)
    add('sax', at, length, triad.slice(0, 2), strength * 0.84)
    add('brass', at + 0.035, length * 0.94, triad[2], strength)
  }
  const riffs = (notes: Line, strength = 1, clean = false) =>
    line(clean ? 'clean' : 'drive', notes, strength, chord(0).bass)
  const keys = (at: number, length: number, strength = 1) => chordHit('tines', at, length, strength)
  const power = (at: number, length: number, strength = 1) =>
    chordHit('drive', at, length, strength)

  switch (id) {
    case 'dust': {
      // The breakdown lesson calls for counting through drum-only bars.
      if (drop) break
      if (solo) {
        if (odd) chops([10, 14], 0.74, 0.53)
        if (last) add('clean', 11, 3, [62, 67], 0.83)
        break
      }
      if (lift) {
        for (const p of [0, 2, 5, 8, 12, 14]) chordHit('clean', p, p === 8 ? 3.1 : 1, 0.97, 56)
        power(0, 3.3, 0.7)
        power(8, 5.6, 0.77)
        keys(0, 6, 0.74)
        keys(8, 7, 0.8)
      } else {
        const short = hook && last
        const stabs = short
          ? [0, 4, 8]
          : pulse && first
            ? [2, 6, 10]
            : odd
              ? [2, 5, 7, 10, 14]
              : [2, 6, 9, 10, 14]
        chops(stabs, hook ? 1.14 : pulse ? 0.87 : 1, 0.69, 60)
        if (!short) scratch(odd ? 12 : 5, 13)
        if (!(pulse && first)) keys(0, hook ? 5.8 : 3.9, open ? 0.91 : 0.72)
        if (odd && !short) keys(8, 4.3, 0.72)
        if (!short && (phase === 3 || (hook && odd))) {
          line(
            'clean',
            phase === 3
              ? [
                  [6, 7, 1.5],
                  [8, 10, 1.35],
                  [10, 12, 2.3],
                  [14, 7, 1.6],
                ]
              : [
                  [8, 10, 2.5],
                  [11, 7, 1.4],
                  [14, 5, 1.5],
                ],
            0.92,
            64,
          )
        }
        if (hook && !short) add('drive', 0, 3.6, [52, 59], 0.63)
      }
      break
    }
    case 'army': {
      // Octave guitar outlines the adapted low guitar riff independently
      // of the bass. Quiet returns use a short, palm-muted sound.
      if (lift || (texture === 'stop' && !last)) {
        for (const p of [0, 4, 8, 10, 12, 14]) power(p, p < 8 ? 3.45 : 1.5, p < 8 ? 0.87 : 1)
      } else if (texture === 'stop') power(0, 6.2, 1.1)
      else {
        for (const note of bar.notes) {
          const pitch = note.midi + 12
          const heavy = hook || solo || (pulse && n >= 6)
          const length = drop ? Math.min(note.length, 1.7) : note.length
          add(
            drop ? 'muted' : heavy ? 'drive' : 'clean',
            note.tick,
            length,
            heavy && note.length > 1.35 ? [pitch, pitch + 7] : pitch,
            solo ? 0.7 : heavy ? 1 : 0.89,
          )
        }
        if (solo) answer(0, 1.1, 64)
        else if (hook && odd)
          line(
            'lead',
            [
              [0, 3, 2.8],
              [3, 5, 2.2, 2],
              [6, 3, 1.5],
              [8, 0, 6.8],
            ],
            0.85,
            64,
          )
        else if (!drop && !pulse && phase === 3) add('lead', 8, 5.9, 59, 0.63)
      }
      break
    }
    case 'together': {
      if (pulse) {
        line(
          'clean',
          [
            [0, 0, 1.35],
            [2, 0, 1.1],
            [4, 5, 1],
            [5, 7, 2.5],
            [8, 15, 1.5],
            [10, 12, 3.4],
          ],
          0.96,
          50,
        )
        keys(5, 5.7, 0.8)
        if (odd) keys(12, 2.5, 0.7)
      } else {
        for (const t of [0, 8]) {
          keys(t, hook ? 6.8 : 4.6, hook ? 1 : 0.82)
          chordHit('clean', t + 2, odd ? 1.35 : 2.45, 0.94, 53)
          add('muted', t + 6, 1.4, chord(t).bass + 7, 0.69)
        }
        if (name === 'Electric piano') {
          const notes = blues[n % 8].map(
            ([t, m, d]) => [t, m === 3 ? chord(t).third : m, d] as Line[number],
          )
          line('tines', notes, 1.34)
        } else if (name === 'Guitar break' || (fade && (phase === 1 || phase === 2)))
          answer(2, 1.05, 62)
        else if (hook) {
          power(0, 5, 0.68)
          power(8, 5.6, 0.75)
          chordHit('organ', 0, 7, 0.76)
          chordHit('organ', 8, 7, 0.76)
        } else if (phase === 3)
          line(
            'clean',
            [
              [8, 7, 1.5],
              [10, 5, 1],
              [11, 3, 1.5],
              [13, 0, 2.5],
            ],
            0.86,
          )
      }
      break
    }
    case 'times': {
      // Disco parts interlock. The first half of the break spotlights
      // bass and kit, then the high scratches re-enter.
      if (drop && n < 12) break
      if (drop) {
        chops(odd ? [2, 6, 14] : [6, 10], 0.8, 0.65)
        scratch(5, 13)
        break
      }
      chops(odd ? [1, 2, 6, 10, 13, 14] : [0, 3, 6, 9, 10, 14], open ? 1.04 : 0.94, 0.7)
      scratch(odd ? 4 : 5, 12)
      for (const p of odd ? [0, 7, 10] : [0, 6, 11])
        chordHit('piano', p, p === 0 ? 3.7 : 1.8, solo ? 0.62 : 0.8)
      if (solo) line('piano', funkPiano[phase], 1.38, phase < 2 ? 64 : 57)
      if (lift || hook || (fade && n < 16) || (pulse && n >= 4)) {
        chordHit('strings', 0, odd ? 6.8 : 11.5, lift ? 1 : 0.83, 65)
        if (odd)
          line(
            'strings',
            [
              [8, 7, 2.75],
              [11, 5, 1.8],
              [13, 4, 2.9],
            ],
            1.2,
          )
      }
      break
    }
    case 'funky': {
      const base = chord(0).bass
      if (pulse || hook || lift || fade) {
        riffs(
          [
            [0, 0, 2.7],
            [4, 10, 0.85],
            [5, 12, 2.2],
            [8, 0, 1.4],
            [10, 5, 0.85],
            [11, 7, 1.5],
            [13, 10, 0.85],
            [14, 12, 1.75],
          ],
          0.91,
        )
      } else {
        add('muted', 0, 1.2, base, 0.85)
        add('muted', 8, 1.3, base, 0.75)
      }
      chops(odd ? [2, 6, 9, 12, 15] : [2, 5, 7, 10, 14], solo ? 0.8 : 0.96, 0.63, 57)
      if (!pulse) keys(0, 5.5, 0.62)
      if (solo) answer(0, 1.18, 64)
      else if (open || fade) {
        for (const t of odd ? [3, 8, 14] : [0, 6, 10]) horns(t, t === 8 ? 2.8 : 1.35, 0.93)
        if (lift) keys(8, 5.9, 0.84)
      } else if (!pulse && phase === 3) horns(12, 2.3, 0.72)
      break
    }
    case 'money': {
      if (index < 2) break
      if (bar.meter === 7) {
        for (const p of [4, 10.66, 16, 22.66, 24]) {
          chordHit('clean', p, p % 4 ? 1.03 : 2.1, solo ? 0.84 : 1, 54)
        }
        if (odd || !pulse) {
          chordHit('organ', 0, 10.5, 0.82)
          chordHit('organ', 12, 10.7, 0.72)
          keys(24, 3, 0.63)
        }
        if (name === 'Sax solo') line('sax', saxSeven[phase], 1.24, 59)
        else if (odd)
          line(
            'clean',
            [
              [0, 0, 3.3],
              [4, 12, 1.8],
              [6.66, 7, 1.25],
              [8, 0, 3.2],
              [20, 0, 3.3],
              [24, 3, 3.3],
            ],
            0.94,
            chord(0).bass,
          )
        if (lift) power(0, 4.6, 0.72)
      } else {
        if (drop || fade) {
          chordHit('clean', 0, 4.8, 0.72, 51)
          chordHit('clean', 8, 3.7, 0.77, 54)
        } else {
          power(0, 5.2, 0.89)
          power(6, 1.5, 0.62)
          power(8, 4.9, 0.84)
          power(14, 1.6, 0.74)
        }
        chordHit('organ', 2, 10.6, drop ? 0.54 : 0.78)
        if (!fade || phase === 1 || phase === 3)
          answer(drop ? 2 : solo ? 4 : 0, drop ? 0.82 : 1.14, 59)
        else keys(0, 6, 0.74)
      }
      break
    }
    case 'sunshine': {
      if (open) {
        for (const p of [0, 3, 6, 8, 10, 14]) power(p, p === 0 || p === 10 ? 2.6 : 1.28)
        if (odd)
          line(
            'lead',
            [
              [4, 0, 2],
              [6, 3, 2],
              [8, 5, 3, 2],
              [12, 0, 3.6],
            ],
            0.84,
            69,
          )
      } else {
        for (const note of bar.notes) {
          const midi = note.midi + (solo ? 0 : 12)
          const root = midi < 40 ? midi + 12 : midi
          add(
            'drive',
            note.tick,
            Math.min(3.2, note.length + 0.23),
            solo || (!pulse && note.tick % 4) ? root : [root, root + 7],
            solo ? 0.68 : 0.92,
          )
        }
        if (solo) answer(name === 'Solo opening' ? 0 : 3, 1.13, 62)
        else if (phase === 3) add('lead', 10, 4, 69, 0.72, 2)
      }
      break
    }
    case 'feelgood': {
      const one = bar.notes.length === 1
      if (drop) {
        if (first) {
          chordHit('clean', 0, 1.35, 1.1)
          horns(0, 1.52)
        }
        const licks: Line[] = [
          [
            [4, 7, 1.8],
            [6, 10, 1.5],
            [8, 12, 5.5],
            [14, 10, 1.6],
          ],
          [
            [0, 7, 2],
            [2, 5, 1.5],
            [4, 3, 1.6],
            [6, 0, 3.7],
            [10, 3, 1.8],
            [12, 5, 3.2],
          ],
          [
            [0, 7, 2.8],
            [3, 10, 1],
            [4, 12, 3.6],
            [8, 10, 1.5],
            [10, 7, 1.8],
            [12, 5, 3],
          ],
          [
            [0, 3, 1.7],
            [2, 4, 1.6],
            [4, 7, 1.5],
            [6, 10, 1.5],
            [8, 12, 5.4],
            [14, 7, 1.5],
          ],
        ]
        line('sax', licks[phase], 1.36, 62)
      } else if (one) {
        horns(0, 1.67, 1.1)
        chordHit('clean', 0, 1.6)
        keys(0, 1.5)
      } else {
        chops(odd ? [2, 6, 9, 10, 14] : [2, 5, 6, 10, 13, 14], 0.98, 0.67, 58)
        if (lift) {
          keys(0, 4.5, 0.75)
          keys(8, 3, 0.86)
          horns(6, 1.7)
          horns(12, 2.7)
        } else {
          if (phase === 0 || texture === 'stop') horns(0, 1.45, 0.95)
          if (!odd || texture === 'stop') {
            horns(8, 2.7)
            horns(12, 1.32)
            horns(14, 1.32)
          } else {
            line(
              'sax',
              [
                [6, 7, 1.7],
                [8, 10, 1.5],
                [10, 7, 1.5],
                [12, 4, 2.7],
              ],
              0.88,
            )
          }
          chordHit('organ', 4, 2.7, 0.59)
        }
      }
      break
    }
    case 'super': {
      if (name === 'Drum intro') break
      const hookLine: Line = [
        [0, 0, 1.35],
        [2, 12, 0.75],
        [3, 10, 0.8],
        [4, 12, 1.38],
        [6, 15, 1.1],
        [8, 10, 0.78],
        [9, 7, 0.78],
        [10, 10, 1.3],
        [12, 10, 0.8],
        [13, 12, 1.9],
      ]
      if (hook) {
        for (const p of [0, 3, 4, 6, 8, 11, 12, 14]) chordHit('clav', p, p % 4 ? 0.72 : 1.43, 0.94)
        keys(0, 5, 0.68)
        keys(8, 5, 0.68)
      } else {
        line('clav', hookLine, 1.08, 52)
        if (odd && !drop) chordHit('clav', 14, 1.38, 0.74, 62)
      }
      if (!drop && (!pulse || n >= 4)) {
        chops(odd ? [2, 7, 10, 14] : [3, 6, 11, 14], 0.82, 0.59, 58)
        scratch(1, 9)
      }
      if (solo || lift || hook || fade) {
        const slots = phase === 3 ? [0, 3, 6, 9, 12, 14] : odd ? [0, 6, 11, 14] : [2, 4, 8, 12]
        for (const p of slots) horns(p, p % 4 ? 1.4 : 2.38, solo || lift ? 1.08 : 0.86)
        if (solo || lift)
          line(
            'sax',
            odd
              ? [
                  [3, 7, 1.34],
                  [8, 10, 2.6],
                ]
              : [
                  [0, 4, 1.62],
                  [6, 7, 1.4],
                  [10, 4, 1.58],
                ],
            0.83,
            52,
          )
      } else if (!drop && !pulse && phase === 3) horns(13, 2, 0.73)
      break
    }
    case 'stop': {
      if (texture === 'stop') {
        // The chapter ends with a vocal cue. A light, unaccompanied
        // guitar melody marks those six empty bass measures.
        line(
          'clean',
          odd
            ? [
                [0, 7, 3.4],
                [4, 5, 3],
                [8, 3, 3],
                [12, 0, 3.8],
              ]
            : [
                [0, 0, 2],
                [3, 3, 2.3],
                [6, 5, 1.8],
                [8, 7, 6.8],
              ],
          0.72,
          64,
        )
      } else if (pulse) {
        if (n < 8) {
          const pattern = [59, 64, 66, 64, 59, 64, 66, 64]
          for (const [i, pitch] of pattern.entries()) {
            add(n < 2 ? 'muted' : 'clean', i * 2, 1.54, pitch, 0.89 + n * 0.034)
            if (n >= 4 && i % 2 === 0) scratch(i * 2 + 1)
          }
          if (n >= 4) add('drive', 0, 6.8, [52, 59], 0.66)
        } else {
          const root = chord(0).bass
          riffs(
            [
              [0, 12, 1.37],
              [2, 22, 0.85],
              [3, 24, 1.34],
              [6, 12, 1.3],
              [8, 12, 1.48],
              [10, 22, 0.85],
              [11, 24, 1.59],
              [14, 12, 1.36],
            ],
            1.08,
            true,
          )
          add('drive', 0, 4.8, [root, root + 7], 0.67)
        }
      } else if (drop) {
        chops([2, 6, 10, 14], 1.15, 1.14, 55)
        chordHit('organ', 4, 2.2, 0.63)
        chordHit('organ', 12, 2.2, 0.63)
      } else if (hook) {
        for (const t of [0, 3, 6, 8, 11, 14]) power(t, t % 4 ? 1.55 : 2.75, 0.9)
        for (const t of [2, 5, 10, 13]) add('clean', t, 2.6, chord(t).triad(61).slice(1), 0.84)
      } else {
        const root = chord(0).top
        for (const t of [0, 6, 8, 14]) add('clean', t, 1.07, root, 0.95)
        for (const t of [2, 10]) add('clean', t, 1.38, root + 7, 0.94)
        scratch(1, 4, 7, 9, 12, 15)
        if (solo) answer(0, 1.15, 64)
        else if (lift || phase === 3) chops([3, 11], 0.93, 0.69)
      }
      break
    }
    case 'comeon': {
      if (drop && last) {
        for (const t of [1, 5, 8]) {
          horns(t, t === 8 ? 3.1 : 1.24, 1.07)
          chordHit('clean', t, 1.29)
          keys(t, 1.6)
        }
        break
      }
      chops(odd ? [2, 6, 10, 13] : [0, 3, 6, 9, 14], 0.9, 0.61)
      scratch(4, 12)
      for (const t of odd ? [1, 5, 8, 13] : [0, 6, 11]) keys(t, t === 0 ? 3.48 : 1.57, 0.86)
      if (pulse || lift || hook || fade || drop) {
        for (const t of pulse || lift
          ? odd
            ? [1, 5, 8]
            : [0, 3, 6, 11, 14]
          : odd
            ? [3, 6, 12]
            : [0, 6, 10, 14])
          horns(t, t === 8 ? 2.8 : 1.36, pulse || lift ? 1.07 : 0.94)
      } else if (solo) {
        line('sax', blues[(n + 3) % 8], 1.08)
        if (odd) add('brass', 12, 2.65, 70, 0.9)
      } else if (phase === 3) {
        horns(8, 1.46, 0.82)
        horns(11, 2.74, 0.81)
      }
      break
    }
    case 'hysteria': {
      if (texture === 'stop' && last) {
        power(0, 7.3, 1.16)
        chordHit('strings', 0, 7, 0.86)
        add('lead', 0, 6.9, 76, 0.96)
        break
      }
      if (drop) {
        const triad = chord(0).triad(56)
        for (const [i, k] of [0, 1, 2, 1, 0, 1, 2, 1].entries())
          add('clean', 2 * i, 3.48, triad[k], 0.87)
        chordHit('strings', 0, 14, 0.73, 62)
      } else {
        if (pulse || texture === 'verse') {
          const triad = chord(0).triad(62)
          for (const [i, t] of [0, 3, 6, 8, 11, 14].entries())
            add('muted', t, 1.35, triad[(i + n) % 3], 0.92)
          add('drive', 0, 5.5, chord(0).power.slice(0, 2), 0.61)
          if (odd) power(12, 2.76, 0.74)
        } else {
          for (const t of [0, 3, 6, 8, 10, 12, 14])
            power(t, t === 0 || t === 3 ? 2.7 : 1.5, solo ? 0.83 : 1)
        }
        if (hook || solo || texture === 'stop') chordHit('strings', 0, 14.4, solo ? 0.7 : 0.81, 62)
        if (solo) {
          const third = chord(0).third
          const lineA: Line = [
            [0, 0, 1.65],
            [2, 7, 1.7],
            [4, 12, 1.7],
            [6, 7, 1.65],
            [8, 12 + third, 3.45],
            [12, 12, 2.7],
            [15, 7, 0.95],
          ]
          const lineB: Line = [
            [0, 12, 5.4],
            [6, 7, 1.35],
            [8, 5, 3.34, 2],
            [12, third, 1.46],
            [14, 0, 1.88],
          ]
          line('lead', odd ? lineB : lineA, 1.08)
        } else if (hook || texture === 'stop') {
          line(
            'lead',
            [
              [0, 7, 4.5],
              [6, 5, 1.86],
              [8, chord(0).third, 3.54],
              [12, 0, 3.8],
            ],
            0.81,
          )
        } else if (phase === 3) add('lead', 7, 7.7, 76, 0.67)
      }
      break
    }
    default:
      modernBand(c, bar, { chord, add, chordHit, chops, scratch, keys, power, horns })
  }
  const hits = drumChart(c, bar)
  const active = new Set<Part>(tones.map((t) => channel[t.voice]))
  if (hits.length) active.add('drums')
  return { tones: tones.sort((a, b) => a.at - b.at), hits, active }
}

type Chart = { bars: MeasureParts[]; players: Part[] }
const cache = new WeakMap<Chapter, Chart>()
export function bandChart(c: Chapter) {
  let chart = cache.get(c)
  if (!chart) {
    const bars = c.bars.map((b) => score(c, b))
    chart = { bars, players: parts.filter((p) => bars.some((b) => b.active.has(p))) }
    cache.set(c, chart)
  }
  return chart
}
