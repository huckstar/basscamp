import { type Note, type Phrase, type Song, tuning } from './course'

export const fingerNames = ['Open', 'Index', 'Middle', 'Ring', 'Pinky'] as const
export type Finger = 0 | 1 | 2 | 3 | 4
export type Stroke = 'i' | 'm' | NonNullable<Note['technique']>
export type HandCue = {
  note: Note
  finger: Finger
  stroke: Stroke
  shift: boolean
}

type Placement = {
  position: number
  finger: Finger
  cost: number
  previous?: Placement
}

// Near the nut the frets are farther apart. Use the compact 1–2–4 shape
// there and one finger per fret farther up the neck.
function placements(fret: number): Placement[] {
  const options: Placement[] = []
  for (let offset = 0; offset <= 3 && offset < fret; offset++) {
    const position = fret - offset
    if (position <= 3 && offset === 3) continue
    const finger = position <= 3 && offset === 2 ? 4 : ((offset + 1) as Finger)
    options.push({ position, finger, cost: Infinity })
  }
  return options
}

function connection(note: Note, prev?: Note) {
  if (!prev || note.string !== prev.string) return
  if (note.technique === 'slide' && note.fret && prev.fret && note.fret !== prev.fret)
    return 'slide'
  if (note.technique === 'hammer' && note.fret > prev.fret) return 'hammer'
  if (note.technique === 'pull' && note.fret < prev.fret) return 'pull'
}

// Find an economical path through the *whole* riff, including notes either
// side of a practice split. At most four candidates survive at each note.
// Open strings leave the fretting hand free to prepare its next position.
function fingerings(notes: Note[]) {
  let choices: Placement[] = []
  for (const [index, note] of notes.entries()) {
    if (!note.fret) continue
    const options = placements(note.fret)
    const link = connection(note, notes[index - 1])
    for (const option of options) {
      const reach = (option.finger - 1) * 0.12
      if (!choices.length) option.cost = reach
      for (const prev of choices) {
        const distance = Math.abs(option.position - prev.position)
        const shift = distance ? 3 + distance * 0.25 : 0
        // Slide on one fingertip. For a hammer or pull, keep both frets
        // under the same hand unless the source note is open.
        const penalty =
          link === 'slide'
            ? option.finger === prev.finger
              ? 0
              : 100
            : link && notes[index - 1].fret && distance
              ? 100
              : 0
        const cost = prev.cost + shift + penalty + reach
        if (cost < option.cost) {
          option.cost = cost
          option.previous = prev
        }
      }
    }
    choices = options
  }
  let best: Placement | undefined = choices.sort((a, b) => a.cost - b.cost)[0]
  const path: (Placement | undefined)[] = []
  for (let i = notes.length - 1; i >= 0 && best; i--) {
    if (!notes[i].fret) continue
    path[i] = best
    best = best.previous
  }
  return path
}

// Only an ordinary pluck advances the i–m pair. A cropped phrase may
// start on the landing of a technique. Give that first note its own attack.
export function planFingers(notes: Note[], phrase?: Phrase, cycle = 0): HandCue[] {
  const path = fingerings(notes)
  const part = phrase?.notes ?? notes
  const offset = phrase ? notes.findIndex((n) => n.tick >= phrase.start) : 0
  let plucks = 0
  let lastPosition: number | undefined
  const cues: HandCue[] = part.map((note, index) => {
    const placement = path[index + offset]
    const shift = !!placement && lastPosition !== undefined && placement.position !== lastPosition
    if (placement) lastPosition = placement.position
    const stroke: Stroke =
      note.technique === 'slap' || note.technique === 'pop'
        ? note.technique
        : (connection(note, part[index - 1]) ?? (plucks % 2 ? 'm' : 'i'))
    if (stroke === 'i' || stroke === 'm') plucks++
    return { note, finger: placement?.finger ?? 0, stroke, shift }
  })
  // After an odd number of actual plucks, the next pass starts on m.
  if (cycle % 2 && plucks % 2) {
    for (const cue of cues) {
      if (cue.stroke === 'i') cue.stroke = 'm'
      else if (cue.stroke === 'm') cue.stroke = 'i'
    }
  }
  return cues
}

export function handAt(cues: HandCue[], tick: number, ticks: number) {
  const index = cues.findLastIndex((cue) => cue.note.tick <= tick)
  if (index === -1) return { index: 0, rest: tick >= 0 }
  const note = cues[index].note
  const end = note.tick + note.length
  const gap = (cues[index + 1]?.note.tick ?? ticks) - end
  // Tiny articulation gaps between consecutive notes would flicker.
  return { index, rest: tick >= end && gap >= 1.5 }
}

export const drills = {
  quarters: {
    title: 'Quarters',
    spacing: 4,
    rests: [],
    tip: 'Say “1, 2, 3, 4”. Play one note on each click. Alternate index (i) and middle (m).',
  },
  eighths: {
    title: 'Eighths',
    spacing: 2,
    rests: [],
    tip: 'Count “1 & 2 & 3 & 4 &”. Play index on each click and middle halfway to the next click.',
  },
  sixteenths: {
    title: '16ths',
    spacing: 1,
    rests: [],
    tip: 'Say “1 e & a” for each beat. Play four even notes per click with i, m, i, m.',
  },
  rests: {
    title: 'Rests',
    spacing: 2,
    rests: [4, 10],
    tip: 'Count every “&”. Touch the string to stop it on a dash. Save your next plucking finger until you hear the next note.',
  },
} satisfies Record<string, { title: string; spacing: number; rests: number[]; tip: string }>
export type Drill = keyof typeof drills
export type Shape = 'compact' | 'wide'

export function rhythmDrill(key: Drill): Phrase {
  const { spacing, rests }: { spacing: number; rests: number[] } = drills[key]
  const notes: Note[] = []
  for (let tick = 0; tick < 16; tick += spacing) {
    if (!rests.includes(tick))
      notes.push({ tick, length: spacing * 0.85, string: 3, fret: 0, midi: tuning[3] })
  }
  return { start: 0, ticks: 16, notes }
}

export function shapeDrill(shape: Shape): Phrase {
  const frets = shape === 'compact' ? [1, 2, 3] : [5, 6, 7, 8]
  const notes = frets.map((fret, index) => ({
    tick: index * 4,
    length: 3.6,
    string: 2,
    fret,
    midi: tuning[2] + fret,
  }))
  return { start: 0, ticks: notes.length * 4, notes }
}

export function slowTempo(song: Song) {
  return Math.max(36, Math.min(64, Math.round(song.bpm * 0.6)))
}

export const strokes: Record<Stroke, { mark: string; name: string; move: string }> = {
  i: { mark: 'i', name: 'Index', move: 'Pluck' },
  m: { mark: 'm', name: 'Middle', move: 'Pluck' },
  hammer: { mark: 'H', name: 'No pluck', move: 'Hammer-on' },
  pull: { mark: 'P', name: 'No pluck', move: 'Pull-off' },
  slide: { mark: 'S', name: 'No pluck', move: 'Slide' },
  slap: { mark: 'T', name: 'Thumb', move: 'Slap' },
  pop: { mark: 'i', name: 'Index', move: 'Pop' },
}

export function strokeKey(cues: HandCue[]) {
  const used = new Set(cues.map((c) => c.stroke))
  const key = []
  if (used.has('i') || used.has('pop'))
    key.push(used.has('pop') && !used.has('i') ? 'i = index pop' : 'i = index')
  if (used.has('m')) key.push('m = middle')
  if (used.has('slap')) key.push('T = thumb slap')
  for (const stroke of ['hammer', 'pull', 'slide'] as const) {
    if (used.has(stroke))
      key.push(strokes[stroke].mark + ' = ' + strokes[stroke].move.toLowerCase())
  }
  return key.join(' · ')
}
