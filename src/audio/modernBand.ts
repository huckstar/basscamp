import type { Bar, Chapter } from '../chapters/score'
import type { Voice } from './parts'

type Band = {
  chord: (at: number) => { top: number; third: number; triad: (range: number) => number[] }
  add: (
    voice: Voice,
    at: number,
    duration: number,
    pitch: number | number[],
    strength?: number,
    bend?: number,
  ) => void
  chordHit: (voice: Voice, at: number, duration: number, strength?: number, floor?: number) => void
  chops: (slots: number[], strength?: number, gate?: number, floor?: number) => void
  scratch: (...slots: number[]) => void
  keys: (at: number, duration: number, strength?: number) => void
  power: (at: number, duration: number, strength?: number) => void
  horns: (at: number, duration: number, strength?: number) => void
}

// Instrumental responses for the new chapters. Each part is separately routed
// so removing the reference bass leaves all of the other musicians audible.
export function modernBand(c: Chapter, bar: Bar, band: Band) {
  const { chord, add, chordHit, chops, scratch, keys, power, horns } = band
  const section = c.sections[bar.section]
  const name = section.name,
    i = bar.index - section.first,
    phase = i % 4
  const odd = !!(i % 2),
    last = i === section.count - 1
  const hook = bar.texture === 'hook',
    lift = bar.texture === 'lift',
    solo = bar.texture === 'solo'
  const space = bar.texture === 'space',
    pulse = bar.texture === 'pulse',
    fade = bar.texture === 'fade'
  const open = hook || lift || solo
  const split = bar.chord.includes(' ')
  // Voicings respond to the harmony at the attack, even halfway through a bar.
  function pad(voice: 'strings' | 'organ' | 'tines' | 'piano', strength: number, range = 54) {
    chordHit(voice, 0, split ? 7.85 : 15.7, strength, range)
    if (split) chordHit(voice, 8, 7.7, strength, range)
  }
  function melody(voice: Voice, pitches: [number, number, number][], strength = 0.9) {
    for (const [at, degree, gate] of pitches) {
      const h = chord(at)
      const intervals = [0, h.third, 7, 12, 12 + h.third]
      add(voice, at, gate, h.top + intervals[degree], strength * (at % 4 === 0 ? 1 : 0.89))
    }
  }
  function arpeggio(voice: Voice, pattern: number[], strength: number) {
    pattern.forEach((degree, n) => {
      const at = (n * 16) / pattern.length
      add(
        voice,
        at,
        Math.min(3.65, 15 / pattern.length),
        chord(at).triad(56)[degree],
        strength * (n % 2 ? 0.85 : 1),
      )
    })
  }
  const rock = c.song.kit === 'driving' || c.song.kit === 'rock'
  if (bar.texture === 'stop' && last && bar.index === c.bars.length - 1) {
    if (rock) power(0, 3.6)
    else {
      chordHit('clean', 0, 3, 1)
      keys(0, 3.45)
    }
    if (c.song.id === 'husband') horns(0, 3.55)
    return
  }
  switch (c.song.id) {
    case 'apt':
      if (name === 'Count and chant') {
        scratch(4, 12)
        if (odd) power(14, 1.6, 0.7)
        break
      }
      if (space) {
        if (name === 'Half-time bridge') {
          power(0, 6.8, 0.84)
          power(8, 4.4, 0.76)
          pad('organ', 0.55)
        } else {
          scratch(2, 6, 10, 14)
          if (phase === 3) chordHit('clean', 0, 1.1, 1.15)
        }
      } else if (lift) {
        pad('organ', 0.56)
        for (const at of i < 4 ? [0, 8] : last ? [0, 4, 8] : [0, 4, 6, 8, 12, 14])
          power(at, i < 4 ? 5.8 : 1.25, 0.84)
      } else if (hook || bar.texture === 'stop') {
        for (const at of [0, 2, 4, 6, 8, 12, 14])
          power(at, at === 8 ? 3.15 : 1.29, at % 4 ? 0.62 : 0.99)
        chops([2, 6, 10, 14], 0.76, 0.62)
        if (phase === 3)
          melody(
            'lead',
            [
              [8, 2, 2.6],
              [12, 1, 1.5],
              [14, 0, 1.7],
            ],
            0.81,
          )
      } else {
        chops(odd ? [0, 4, 10, 12] : [0, 4, 8, 12], 0.97, 0.7, 55)
        scratch(2, 6, 14)
        if (phase === 3) power(8, 5, 0.69)
      }
      break
    case 'dracula':
      pad('tines', space ? 0.86 : 0.63)
      if (space) {
        arpeggio('piano', odd ? [2, 1, 2, 0] : [0, 1, 0, 2], 0.82)
        if (i > 3) pad('strings', 0.58, 62)
      } else {
        chops(open ? [2, 6, 10, 14] : [6, 14], open ? 0.88 : 0.67, 1.05)
        if (open || fade) pad('strings', hook ? 0.72 : 0.54, 61)
        if (hook)
          melody(
            'clav',
            odd
              ? [
                  [2, 2, 1.25],
                  [6, 1, 1.7],
                  [10, 0, 3.6],
                ]
              : [
                  [0, 0, 2.9],
                  [6, 2, 1.5],
                  [8, 3, 4.9],
                ],
            0.79,
          )
        else if (phase === 3 || last)
          melody(
            'clean',
            [
              [10, 2, 1.6],
              [12, 1, 1.45],
              [14, 0, 1.6],
            ],
            0.78,
          )
      }
      break
    case 'chihiro':
      pad('tines', space ? 0.95 : 0.7, 52)
      if (space || open || fade) pad('strings', space ? 0.78 : 0.58, 61)
      if (lift || solo)
        arpeggio(
          'clav',
          odd ? [2, 1, 0, 1, 2, 0, 1, 0] : [0, 1, 2, 1, 0, 2, 1, 2],
          0.62 + i * 0.012,
        )
      if (!space && (!pulse || i >= 2)) {
        if (solo || hook) chops([2, 6, 10, 14], 0.63, 1.05)
        else
          melody(
            'clean',
            odd
              ? [
                  [6, 2, 2.5],
                  [10, 1, 3.7],
                ]
              : [
                  [2, 1, 2.5],
                  [10, 2, 3.6],
                ],
            0.68,
          )
      }
      if ((hook || solo) && phase === 3)
        melody(
          'piano',
          [
            [0, 3, 4.6],
            [6, 2, 2.6],
            [10, 1, 4.9],
          ],
          0.78,
        )
      break
    case 'espresso':
      if (bar.index < 2) {
        chops([0, 3, 6, 8, 11, 14], 1.12, 1)
        scratch(2, 5, 10, 13)
        break
      }
      chops(odd ? [2, 5, 7, 10, 14] : [0, 3, 6, 10, 13, 15], open ? 0.97 : 0.81, 0.58)
      scratch(...(odd ? [1, 4, 9, 12] : [2, 5, 9, 12]))
      keys(0, split ? 6.5 : 4, 0.72)
      keys(8, 5.4, 0.76)
      if (hook || fade) pad('strings', 0.56, 60)
      if (solo)
        melody(
          'lead',
          odd
            ? [
                [0, 3, 4.8],
                [6, 2, 1.6],
                [8, 1, 2.7],
                [12, 0, 3.55],
              ]
            : [
                [2, 1, 1.35],
                [4, 2, 2.4],
                [7, 1, 0.9],
                [10, 2, 1.5],
                [12, 3, 2.7],
              ],
          0.99,
        )
      if (lift && !last) chordHit('piano', 7, 1.75, 0.75, 60)
      if (hook && phase === 3)
        melody(
          'clav',
          [
            [6, 2, 1.3],
            [8, 3, 1.3],
            [11, 2, 1.2],
            [14, 0, 1.5],
          ],
          0.75,
        )
      break
    case 'i-just-might':
      if (!space) {
        chops(odd ? [1, 6, 9, 12, 14] : [2, 5, 10, 13], 0.95, 0.64)
        scratch(...(odd ? [3, 8, 15] : [1, 4, 9, 12]))
      } else chops([6, 14], 0.69, 1.9)
      if (space || lift) pad('organ', 0.67)
      else {
        keys(0, 3.3, 0.83)
        keys(8, split ? 3.7 : 2.6, 0.81)
      }
      if (solo || pulse) {
        if (odd) {
          horns(0, 3)
          horns(6, 1.4)
          horns(8, 4, 0.9)
        } else {
          horns(0, 1.9)
          horns(3, 1.4, 0.84)
          horns(10, 1.4)
          horns(12, 3.4)
        }
      } else if (hook) {
        horns(odd ? 6 : 0, odd ? 1.35 : 2.5, 0.86)
        if (phase === 3 || split) horns(8, 3, 0.93)
        if (last) horns(14, 1.25)
      } else if (last || phase === 3)
        melody(
          'piano',
          [
            [8, 0, 1.6],
            [10, 1, 1.4],
            [12, 2, 3.2],
          ],
          0.9,
        )
      break
    case 'husband':
      if (!pulse) {
        chops(space ? [0, 4, 8] : [2, 6, 10, 14], space ? 0.96 : 0.72, space ? 1.25 : 0.69)
        if (lift) pad('strings', 0.67, 59)
        if (!space && !lift) scratch(5, 13)
      }
      if (solo || hook || pulse) {
        if (phase === 3 && name !== 'Horn feature') {
          for (const at of [0, 4, 8]) horns(at, 1.25, 1.04)
        } else if (odd) {
          horns(0, 2)
          horns(6, 1.35, 0.87)
          horns(10, 2.1)
          horns(14, 1.6)
        } else {
          horns(0, 2.5)
          horns(6, 1.4)
          horns(8, 1.65)
          horns(10, 1.35)
        }
        if (solo)
          melody(
            'sax',
            odd
              ? [
                  [2, 2, 3],
                  [8, 3, 1.65],
                  [12, 2, 1.5],
                ]
              : [
                  [3, 1, 1.45],
                  [5, 2, 1],
                  [12, 3, 3],
                ],
            0.97,
          )
      } else if (space && last) {
        for (const at of [0, 4, 8]) horns(at, 1.19)
      } else if (last || phase === 3) {
        horns(10, 1.5, 0.82)
        horns(12, 2.9, 0.92)
      }
      if (!pulse && !(space && last)) {
        chordHit('piano', 0, lift ? 6.2 : 2.7, 0.85, 51)
        chordHit('piano', 8, lift ? 6.5 : 2.8, 0.7, 55)
      }
      break
    case 'maneskin':
      if (pulse) {
        if (i > 1) scratch(4, 12)
        break
      }
      if (space) {
        if (odd) {
          power(0, 1.5)
          power(4, 1.5)
          power(8, 1.5)
        } else scratch(2, 6, 10, 14)
        break
      }
      if (hook || solo || bar.texture === 'stop') {
        for (const at of [0, 4, 6, 8, 12, 14])
          power(at, at % 8 === 0 ? 3.1 : 1.5, solo ? 0.73 : 0.96)
        if (solo)
          melody(
            'lead',
            odd
              ? [
                  [0, 3, 5.7],
                  [6, 2, 1.6],
                  [8, 1, 4.7],
                  [14, 2, 1.7],
                ]
              : [
                  [0, 0, 2.8],
                  [4, 1, 1.3],
                  [6, 2, 1.3],
                  [8, 3, 6.3],
                ],
            1.02,
          )
        else if (phase === 3) chordHit('clean', 10, 4.5, 0.76)
      } else if (lift) {
        for (const at of odd ? [0, 4, 8] : [0, 6, 8, 14]) power(at, odd ? 1.35 : 3.3)
        if (phase === 2)
          melody(
            'lead',
            [
              [4, 2, 2.6],
              [8, 3, 6.5],
            ],
            0.77,
          )
      } else {
        scratch(2, 6, 10, 14)
        power(0, 2.8, 0.78)
        power(8, odd ? 3.4 : 1.4, 0.82)
      }
      break
    case 'the-less-i-know':
      if (name === 'Bass hook' && i < 2) {
        if (odd) chops([12, 14], 0.68)
        break
      }
      pad('tines', hook ? 0.76 : 0.62)
      if (!space) {
        if (hook) chops([2, 6, 10, 14], 0.81, 1.8, 59)
        else chops(odd ? [2, 6, 12] : [0, 6, 10, 14], 0.78, 1)
      }
      if (solo) {
        melody(
          'lead',
          odd
            ? [
                [0, 3, 5.8],
                [6, 2, 1.5],
                [8, 1, 3.4],
                [12, 2, 3.8],
              ]
            : [
                [2, 0, 2.5],
                [5, 1, 1.2],
                [8, 2, 2.8],
                [12, 3, 3.7],
              ],
          0.85,
        )
        if (phase === 3) chordHit('piano', 10, 5, 0.88)
      } else if (lift || hook || fade) {
        pad('strings', 0.64, 61)
        if (odd)
          melody(
            'clean',
            [
              [0, 2, 4.4],
              [6, 1, 1.25],
              [8, 2, 5.7],
            ],
            0.75,
          )
      } else if (!space && odd)
        melody(
          'clav',
          [
            [4, 1, 1.7],
            [6, 2, 1.4],
            [10, 1, 3.1],
          ],
          0.66,
        )
      break
    case 'dont-start-now':
      if (name === 'Piano entrance') {
        for (const at of [0, 3, 6, 10, 12]) chordHit('piano', at, at % 4 ? 1.1 : 2.4, 1, 55)
        break
      }
      if (space) {
        keys(0, 5.9, 0.89)
        keys(8, 5.9, 0.79)
        chops([6, 14], 0.77)
        break
      }
      chops(odd ? [2, 5, 10, 14] : [2, 6, 10, 13, 15], 0.87, 0.65, 58)
      scratch(1, 4, 9, 12)
      if (hook || lift || solo || fade) {
        pad('strings', solo ? 0.87 : 0.62, 60)
        if (!lift || i < 6) {
          chordHit('piano', 0, 2.9, 0.91)
          chordHit('piano', 8, 3, 0.77)
        }
        if (solo || phase === 3)
          melody(
            'strings',
            odd
              ? [
                  [0, 2, 5.5],
                  [6, 1, 1.55],
                  [8, 0, 6.5],
                ]
              : [
                  [0, 1, 3.9],
                  [4, 2, 3.9],
                  [8, 3, 7],
                ],
            0.79,
          )
      } else {
        keys(0, 4.2, 0.79)
        keys(8, 3.55, 0.77)
        if (odd) chordHit('clav', 14, 1.4, 0.68)
      }
      break
    case 'dark-necessities':
      if (name === 'Piano and bass' || space || fade) {
        arpeggio('piano', odd ? [0, 2, 1, 2, 0, 1, 2, 1] : [0, 1, 2, 1, 0, 2, 1, 2], 0.98)
        if (space || i > 3) pad('strings', 0.6, 59)
        if (fade || space) chops([6, 14], 0.69, 1.8)
        break
      }
      if (hook || solo || lift) {
        chordHit('piano', 0, 6.7, 0.88, 50)
        chordHit('piano', 8, 6.5, 0.83, 55)
        if (!solo) {
          power(0, 6.4, 0.73)
          power(8, 5.4, 0.69)
        } else {
          if (odd) {
            add('lead', 0, 6.1, chord(0).top + 7, 1, 2)
            melody('lead', [
              [6, 1, 1.4],
              [8, 0, 5.1],
              [14, 1, 1.65],
            ])
          } else
            melody('lead', [
              [0, 0, 3.2],
              [4, 2, 2.65],
              [7, 3, 3.9],
              [12, 2, 3.1],
            ])
        }
        chops([2, 6, 10, 14], 0.78, 1.2)
      } else {
        chops(odd ? [4, 9, 12] : [2, 6, 12, 15], 0.89, 0.65)
        scratch(1, 5, 10, 13)
        if (!pulse && phase === 2) chordHit('piano', 8, 6.9, 0.74)
      }
      break
    case 'them-changes':
      if (name === 'Drum loop') break
      pad('tines', space ? 0.95 : 0.7, 51)
      if (!space) {
        chops(odd ? [3, 7, 10, 13] : [4, 7, 12], 0.82, 0.85, 59)
        scratch(1, 9)
      }
      if (solo)
        melody(
          'lead',
          odd
            ? [
                [0, 1, 3.1],
                [4, 2, 1.45],
                [6, 1, 1.35],
                [8, 0, 3.75],
                [12, 2, 3.4],
              ]
            : [
                [2, 2, 2.7],
                [6, 3, 4.8],
                [12, 1, 2.9],
              ],
          0.83,
        )
      if (hook || fade) {
        pad('strings', 0.6, 59)
        if (odd) horns(10, 3.4, 0.78)
      } else if (space) arpeggio('piano', odd ? [2, 1, 0, 1] : [0, 1, 2, 1], 0.78)
      else if (phase === 3) chordHit('clav', 11, 2.9, 0.72, 60)
      break
    case 'dean-town':
      if (bar.index < 4) break
      if (!pulse || i >= 4) {
        chops(odd ? [1, 4, 7, 10, 14] : [2, 5, 9, 12, 15], open ? 0.81 : 0.72, 0.55, 60)
        scratch(...(odd ? [3, 9, 12] : [0, 7, 11]))
      }
      if (solo) {
        pad('organ', 0.52)
        melody(
          'clav',
          odd
            ? [
                [0, 2, 1.4],
                [2, 3, 1.4],
                [4, 2, 1.7],
                [7, 1, 0.9],
                [8, 0, 2.8],
                [12, 1, 1.7],
                [14, 2, 1.5],
              ]
            : [
                [1, 0, 1.45],
                [3, 1, 1.3],
                [6, 2, 1.38],
                [8, 3, 2.5],
                [11, 2, 1.46],
                [14, 1, 1.75],
              ],
          0.9,
        )
      } else {
        keys(0, odd ? 3.5 : 6.6, 0.73)
        keys(odd ? 7 : 10, odd ? 4.6 : 3.4, 0.68)
        if (lift || hook) {
          chordHit('clav', odd ? 10 : 6, 1.4, 0.66, 56)
          if (phase === 3) chordHit('clean', 12, 2.75, 0.96, 55)
        }
      }
      break
    default:
      throw new Error('Missing band chart for ' + c.song.id)
  }
}
