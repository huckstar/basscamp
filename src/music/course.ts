import { modern } from './modern'

export const strings = ['G', 'D', 'A', 'E'] as const
export const tuning = [43, 38, 33, 28] as const
export const noteNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
export const midiName = (midi: number, octave = true) =>
  noteNames[midi % 12] + (octave ? Math.floor(midi / 12) - 1 : '')
export const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
export const pad = (n: number) => String(n).padStart(2, '0')

export type Genre =
  | 'Rock'
  | 'Funk'
  | 'Funk rock'
  | 'Pop rock'
  | 'Alt pop'
  | 'Disco pop'
  | 'Funk pop'
export type Level = 'Beginner' | 'Intermediate' | 'Advanced'
export type Kit = 'disco' | 'rock' | 'funk' | 'swing' | 'blues' | 'driving'
export type Note = {
  tick: number
  length: number
  string: number
  fret: number
  midi: number
  technique?: 'hammer' | 'slide' | 'pop' | 'slap' | 'pull'
}
type NoteDef = [
  tick: number,
  position: `${(typeof strings)[number]}${number}`,
  length?: number,
  technique?: Note['technique'],
]
export type Song = {
  id: string
  year: number
  title: string
  lines: [string, string?]
  artist: string
  genre: Genre
  level: Level
  bpm: number
  kit: Kit
  meter: number
  ticks: number
  notes: Note[]
  split: number
  section: string
  skill: string
  parts: [string, string]
  tip: string
  instructions: [string, string, string]
  listenFor: string
  video: string
  color: string
  burst: string
  theme:
    | 'crown'
    | 'stripes'
    | 'crossing'
    | 'disco'
    | 'cherry'
    | 'money'
    | 'sun'
    | 'horn'
    | 'planet'
    | 'pepper'
    | 'wave'
    | 'bolt'
    | 'tower'
    | 'fangs'
    | 'door'
    | 'cup'
    | 'jukebox'
    | 'ring'
    | 'boots'
    | 'maze'
    | 'mirror'
    | 'bulb'
    | 'heart'
    | 'city'
}
export type Definition = Omit<Song, 'title' | 'meter' | 'ticks' | 'notes' | 'split'> & {
  meter?: number
  bars?: number
  split?: number
  riff: NoteDef[]
}

// One tick is a sixteenth note. Durations specify sounding time, including
// deliberately short releases. Spaces between the events are musical rests.
function song({ meter = 4, bars = 2, split, riff, ...rest }: Definition): Song {
  const ticks = meter * bars * 4
  return {
    ...rest,
    title: rest.lines.join(' '),
    meter,
    ticks,
    split: split ?? ticks / 2,
    notes: riff.map(([tick, p, length, technique], i) => {
      const string = strings.findIndex((s) => s === p[0])
      const fret = Number(p.slice(1))
      const space = (riff[i + 1]?.[0] ?? ticks) - tick
      return {
        tick,
        string,
        fret,
        midi: tuning[string] + fret,
        length: Math.min(length ?? space * 0.82, space),
        technique,
      }
    }),
  }
}

/** Short teaching arrangements. Alternate positions and simplified ornaments
 * keep every lesson playable on a standard four-string instrument. */
export const songs: Song[] = [
  song({
    id: 'dust',
    year: 1980,
    lines: ['Another One', 'Bites the Dust'],
    artist: 'Queen',
    genre: 'Funk rock',
    level: 'Beginner',
    bpm: 110,
    kit: 'disco',
    theme: 'crown',
    color: '#ffdb58',
    burst: '#ffba2d',
    video: 'rY0WxgSXdEE',
    section: 'Main riff',
    skill: 'Muting & timing',
    parts: ['The pulse', 'The turnaround'],
    tip: 'Keep each E short. Touch the string again to stop it ringing.',
    instructions: [
      'Start on the thickest string. Alternate your index and middle fingers on beats 1, 2 and 3. Touch the string again to leave a little silence after each note.',
      'Count “four AND” out loud. Come back in on the AND, then land on beat 1 of the second bar. Keep counting through the gap.',
      'Use your index finger at E fret 3 for G. Play A on the open A string and silence E with your thumb. Try E fret 5 for the same A when you want a one-string version.',
    ],
    listenFor:
      'Listen for the space between John Deacon’s first three low notes. Then notice how the little A–G pickup pulls you back to beat 1.',
    riff: [
      [0, 'E0', 1.5],
      [4, 'E0', 1.5],
      [8, 'E0', 1.65],
      [14, 'E0', 1.15],
      [16, 'E0', 1.5],
      [19, 'E0', 1.85],
      [22, 'E3', 1.5],
      [24, 'E0', 1.25],
      [26, 'A0', 2.6],
      [30, 'A0', 0.8],
      [31, 'E3', 0.9],
    ],
  }),
  song({
    id: 'army',
    year: 2003,
    lines: ['Seven Nation', 'Army'],
    artist: 'The White Stripes',
    genre: 'Rock',
    level: 'Beginner',
    bpm: 124,
    kit: 'rock',
    theme: 'stripes',
    color: '#ff997b',
    burst: '#ff754e',
    video: '0J2QdDbelmY',
    section: 'Main riff',
    skill: 'Crossing strings',
    parts: ['The hook', 'The descent'],
    tip: 'Let the first E ring. Move the same hand shape across the strings to keep the jumps small.',
    instructions: [
      'Put your index finger near fret 5 and ring finger on fret 7. Start on A fret 7 for E. Count “one, two AND” and repeat the E on AND.',
      'Play G at fret 5 on the D string. Keep your index close to the fret wire. Return to A fret 7, then A fret 5.',
      'Shift down to the thick E string at frets 8 and 7. Let the last note hang for two beats before going back to A fret 7.',
    ],
    listenFor:
      'Jack White’s low hook is a pitch-shifted guitar. Follow its shape on bass and listen for the long last two notes.',
    riff: [
      [0, 'A7', 5.6],
      [6, 'A7', 1.4],
      [8, 'D5', 2.8],
      [11, 'A7', 2.5],
      [14, 'A5', 1.7],
      [16, 'E8', 7.45],
      [24, 'E7', 7.2],
    ],
  }),
  song({
    id: 'together',
    year: 1969,
    lines: ['Come', 'Together'],
    artist: 'The Beatles',
    genre: 'Rock',
    level: 'Beginner',
    bpm: 83,
    kit: 'blues',
    theme: 'crossing',
    color: '#a0dff9',
    burst: '#72c6f1',
    video: 'l3SBBWIxGZA',
    bars: 1,
    section: 'Opening riff',
    skill: 'Sliding into a note',
    parts: ['Low D & slide', 'The answer'],
    tip: 'Keep light pressure as you slide from fret 10 to 12. Aim your eyes at the landing fret.',
    instructions: [
      'Use your index finger for two short D notes on A fret 5. Leave space around them. Start moving your whole hand toward the body of the bass.',
      'Go to A fret 10, pluck once and slide to fret 12. Keep the fingertip in contact with the string. The slide lands on the A note.',
      'Use your index at G fret 10 and ring finger at D fret 12. Release the final D after one beat so the drum fill has room to breathe.',
    ],
    listenFor:
      'Hear the two low notes, the swoop up the neck and the high answer. Try humming the whole line before you play it.',
    riff: [
      [0, 'A5', 1.3],
      [2, 'A5', 1.3],
      [4, 'A10', 1],
      [5, 'A12', 2.3, 'slide'],
      [8, 'G10', 1.5],
      [10, 'D12', 3.65],
    ],
  }),
  song({
    id: 'times',
    year: 1979,
    lines: ['Good Times'],
    artist: 'Chic',
    genre: 'Funk',
    level: 'Intermediate',
    bpm: 110,
    kit: 'disco',
    theme: 'disco',
    color: '#c7adff',
    burst: '#ae88ff',
    video: '51r5f5OdIY0',
    section: 'Opening climb',
    skill: 'Syncopation',
    parts: ['Short notes', 'Octave climb'],
    tip: 'Keep your foot on the quarter notes. Start the climb just before the next downbeat.',
    instructions: [
      'Bounce on the open E string for the first three beats. Try to match every note’s length, even the last one before the rest.',
      'Count “4 e & a”. Strike E on the final “a”, just ahead of the next downbeat. Make the second open E the start of your climb.',
      'Walk up E, F♯, G, A, B, C♯, D, E. Cross to the open A string, then finish on fret 2 of the D string. Listen for an octave between the two E notes.',
    ],
    listenFor:
      'Listen for Bernard Edwards moving from staccato low notes into a rising run. The last E is an octave above the first.',
    riff: [
      [0, 'E0', 1.6],
      [4, 'E0', 1.6],
      [8, 'E0', 1.45],
      [15, 'E0', 0.76],
      [16, 'E0'],
      [18, 'E2', 1.85, 'hammer'],
      [20, 'E3'],
      [22, 'A0'],
      [24, 'A2'],
      [26, 'A4'],
      [28, 'A5'],
      [30, 'D2', 1.65],
    ],
  }),
  song({
    id: 'funky',
    year: 1976,
    lines: ['Play That', 'Funky Music'],
    artist: 'Wild Cherry',
    genre: 'Funk rock',
    level: 'Intermediate',
    bpm: 109,
    kit: 'funk',
    theme: 'cherry',
    color: '#ffa7bf',
    burst: '#ff829e',
    video: 'JTvlujbJ5vg',
    bars: 1,
    section: 'Main riff',
    skill: 'Hammer-ons',
    parts: ['The call', 'Double hammer'],
    tip: 'For a hammer-on, pluck fret 5 once and drop your ring finger firmly onto fret 7.',
    instructions: [
      'Drop the low E right on the kick. Rest through the gap and let your left hand hover at fret 5 on the A string.',
      'Play D and E on the A string. Let the high E ring until the low E calls again. Aim for a consistent attack on both strings.',
      'Hammer 5 to 7 on the E string and again on the A string. Keep your index finger planted until you hear the higher note clearly.',
    ],
    listenFor:
      'Listen for a low E answered by a higher D–E. The second answer has more notes but occupies the same space.',
    riff: [
      [0, 'E0', 2.5],
      [4, 'A5', 0.9],
      [5, 'A7', 2.7],
      [8, 'E0', 1.45],
      [10, 'E5', 1],
      [11, 'E7', 1.5, 'hammer'],
      [13, 'A5', 1],
      [14, 'A7', 1.8, 'hammer'],
    ],
  }),
  song({
    id: 'money',
    year: 1973,
    lines: ['Money'],
    artist: 'Pink Floyd',
    genre: 'Rock',
    level: 'Intermediate',
    bpm: 124,
    kit: 'swing',
    theme: 'money',
    color: '#97e7ad',
    burst: '#6ed48b',
    video: '-0kcet4aPpQ',
    meter: 7,
    bars: 1,
    split: 12,
    section: 'Opening riff',
    skill: 'Counting in 7/4',
    parts: ['Octave jump', 'Four steps back'],
    tip: 'Count a group of three, then a group of four. The next low B starts a fresh bar.',
    instructions: [
      'Start on A fret 2 for B. Keep your little finger ready for G fret 4, one octave higher.',
      'Play the high B on beat 2, then drop onto D fret 4 a little late in the beat. Return to the low B on 3. Feel the swing in that short pair.',
      'Count “4, 5, 6, 7” for low F♯, A, B and D. Loop those last four notes, then add the opening three beats.',
    ],
    listenFor:
      'Count seven cash-register pulses. Notice the bass fits into that seven-beat loop instead of waiting for an eighth beat.',
    riff: [
      [0, 'A2', 3.5],
      [4, 'G4', 2.25],
      [6.66, 'D4', 1.2],
      [8, 'A2', 3.35],
      [12, 'E2', 3.5],
      [16, 'A0', 3.5],
      [20, 'A2', 3.5],
      [24, 'D0', 3.45],
    ],
  }),
  song({
    id: 'sunshine',
    year: 1967,
    lines: ['Sunshine of', 'Your Love'],
    artist: 'Cream',
    genre: 'Rock',
    level: 'Intermediate',
    bpm: 116,
    kit: 'blues',
    theme: 'sun',
    color: '#ffbf74',
    burst: '#ff9755',
    video: 'y_u1eu6Lpds',
    section: 'Blues riff',
    skill: 'Chromatic motion',
    parts: ['High D', 'Low response'],
    tip: 'Walk down frets 7, 6, 5 with three fingers. Keep the rest of your hand quiet.',
    instructions: [
      'On the G string, play 7, 7, 5, 7 as even eighth notes. Start with the ring finger so the index can cover fret 5.',
      'Count the offbeats out loud. Start on D fret 7 on the “&” of 3, then walk down to 6 and 5 on the next two “&”s. The note between A and G gives the line its blues sound.',
      'Finish with D, F, D on A fret 5, D fret 3 and A fret 5. Use your fretting fingers to cut each note off as you move across strings.',
    ],
    listenFor:
      'Listen for three steps down the D string. Notice how the first and last notes of the hook are the same pitch class, an octave apart.',
    riff: [
      [0, 'G7'],
      [2, 'G7'],
      [4, 'G5'],
      [6, 'G7', 3.6],
      [10, 'D7', 3.6],
      [14, 'D6', 3.6],
      [18, 'D5', 3.6],
      [22, 'A5', 1.9],
      [24, 'D3', 3.6],
      [28, 'A5', 3.7],
    ],
  }),
  song({
    id: 'feelgood',
    year: 1965,
    lines: ['I Got You', '(I Feel Good)'],
    artist: 'James Brown',
    genre: 'Funk',
    level: 'Intermediate',
    bpm: 144,
    kit: 'funk',
    theme: 'horn',
    color: '#ffd76c',
    burst: '#ffb228',
    video: 'iSLwVaebsJg',
    section: 'Verse groove',
    skill: 'Dominant 7ths',
    parts: ['D7 outline', 'The response'],
    tip: 'Sing D, F♯, A, C on the way up. Those four notes spell a D7 chord.',
    instructions: [
      'Start with your middle finger on A fret 5. Use your index on D fret 4 and your pinky on D fret 7. Those are the root, third and fifth of D.',
      'Move to G frets 5 and 7. C is the flat seventh, and the high D brings the line home. Keep the last D short.',
      'Answer with two quick D and C notes, then A and low D. Let the rests land as firmly as the notes. Build up from half speed.',
    ],
    listenFor:
      'Follow the bass underneath the horns. Try to spot where the climb stops and the little answering phrase starts.',
    riff: [
      [0, 'A5', 1.5],
      [2, 'D4'],
      [4, 'D7'],
      [6, 'G5'],
      [8, 'G7', 1.7],
      [12, 'G7', 1.4],
      [14, 'G5'],
      [16, 'D7', 3.7],
      [22, 'A5', 5.4],
    ],
  }),
  song({
    id: 'super',
    year: 1972,
    lines: ['Superstition'],
    artist: 'Stevie Wonder',
    genre: 'Funk',
    level: 'Advanced',
    bpm: 100,
    kit: 'funk',
    theme: 'planet',
    color: '#b5b3ff',
    burst: '#918df3',
    video: 'ftdZ363R9kQ',
    bars: 1,
    section: 'Clavinet hook',
    skill: 'Sixteenth-note feel',
    parts: ['The accent', 'The pickup'],
    tip: 'Keep a tiny sixteenth-note motion in your plucking hand, even through the rests.',
    instructions: [
      'This is the clavinet hook arranged for bass in E, a semitone above the recording. Stay in standard tuning to play along here.',
      'Start on open E. Move your index to fret 5 and let your ring finger play fret 7. Alternate index and middle on the plucking hand for the quick notes.',
      'For the second half, cross to the E string and back. Let the last hammer-on ring out. Practice with the metronome until you can tap your foot on every beat.',
    ],
    listenFor:
      'Separate the clipped keyboard hook from the low synth bass. This exercise borrows the keyboard part, one semitone higher.',
    riff: [
      [0, 'E0', 1.5],
      [2, 'A7'],
      [3, 'A5', 1],
      [4, 'A7', 1.8, 'hammer'],
      [6, 'D5', 1.65],
      [8, 'A5'],
      [9, 'E7'],
      [10, 'A5', 1.4],
      [12, 'A5', 1],
      [13, 'A7', 2.45, 'hammer'],
    ],
  }),
  song({
    id: 'stop',
    year: 2002,
    lines: ['Can’t Stop'],
    artist: 'Red Hot Chili Peppers',
    genre: 'Funk rock',
    level: 'Advanced',
    bpm: 91,
    kit: 'funk',
    theme: 'pepper',
    color: '#ff9d84',
    burst: '#ff7956',
    video: '8DyziWtkfBw',
    section: 'Verse pattern',
    skill: 'Slap & pop',
    parts: ['E minor', 'Shift to D'],
    tip: 'Rotate your wrist to bounce your thumb off the A string. Pull the G string up just a little for the pop.',
    instructions: [
      'First play the two roots with your thumb. Use A fret 7 for E in the first bar and A fret 5 for D in the second.',
      'Pop the G string at 7 and 9 with the side of your index finger. Lightly touch the D string with your fretting hand to keep it quiet.',
      'Fit the low notes around the high pops. This skeleton leaves out the ghost strokes. When it feels solid, add soft muted thumb hits in the gaps.',
    ],
    listenFor:
      'The bass enters after the guitar. Follow the contrast between the low thumb strokes and the bright upper notes.',
    riff: [
      [0, 'A7', 1.2, 'slap'],
      [2, 'G7', 0.9, 'pop'],
      [3, 'G9', 2.3, 'pop'],
      [6, 'A7', 1, 'slap'],
      [8, 'A7', 1, 'slap'],
      [10, 'G7', 1, 'pop'],
      [11, 'G9', 2.2, 'pop'],
      [14, 'A7', 1.2, 'slap'],
      [16, 'A5', 1.2, 'slap'],
      [18, 'G7', 0.95, 'pop'],
      [19, 'G9', 2.3, 'pop'],
      [22, 'A5', 1, 'slap'],
      [24, 'A5', 1, 'slap'],
      [26, 'G7', 1, 'pop'],
      [27, 'G9', 2.2, 'pop'],
      [30, 'A5', 1.2, 'slap'],
    ],
  }),
  song({
    id: 'comeon',
    year: 1976,
    lines: ['Come On,', 'Come Over'],
    artist: 'Jaco Pastorius',
    genre: 'Funk',
    level: 'Advanced',
    bpm: 110,
    kit: 'funk',
    theme: 'wave',
    color: '#8be4de',
    burst: '#56ccc8',
    video: 'idlyr6NrAn8',
    section: 'Intro fill',
    skill: 'Legato & accents',
    parts: ['The fill', 'The hits'],
    tip: 'Keep your hand relaxed for the hammer-on and pull-off. Both notes come from one pluck.',
    instructions: [
      'Make the repeated G notes on the D string even. Accent the first of each group. Let your plucking fingers alternate freely.',
      'Move up to G fret 3. Come back to D fret 3, hammer fret 4 and pull back to 3. Practice this three-note turn on its own.',
      'Resolve down to the low string and put space around the descending hits. This study spaces out the ornaments to make the rhythm easier to hear.',
    ],
    listenFor:
      'Listen for the rapid flurry in the intro. Try singing the three separated low notes that follow it.',
    riff: [
      [0, 'D5'],
      [1, 'D5'],
      [2, 'D5'],
      [3, 'D5'],
      [4, 'D5'],
      [6, 'D5'],
      [8, 'D3'],
      [9, 'D5'],
      [10, 'G3'],
      [11, 'D3', 1],
      [12, 'D4', 1, 'hammer'],
      [13, 'D3', 1, 'pull'],
      [14, 'A6'],
      [15, 'A3'],
      [17, 'E3', 1.5],
      [21, 'E2', 1.5],
      [24, 'E1', 3.5],
    ],
  }),
  song({
    id: 'hysteria',
    year: 2003,
    lines: ['Hysteria'],
    artist: 'Muse',
    genre: 'Rock',
    level: 'Advanced',
    bpm: 93,
    kit: 'driving',
    theme: 'bolt',
    color: '#edabec',
    burst: '#d783d5',
    video: '3dm_5qWWDV8',
    bars: 1,
    section: 'Intro run',
    skill: 'Sixteenth-note stamina',
    parts: ['High positions', 'The descent'],
    tip: 'Shift your hand during the open A. Relax your grip before you add speed.',
    instructions: [
      'Start at 50% speed. Keep alternating your index and middle fingers, four notes to each beat. Count “1 e & a” on each group of four.',
      'Let open A buy you time to shift up to 10 and 12. Use the same open string to travel back toward fret 7.',
      'In the final group, play frets 8, 7, 5 and 7. Loop the last half, then join it to the opening. Aim for even volume before raising the speed.',
    ],
    listenFor:
      'Pick out the repeating open A under the moving higher notes. This lesson isolates the first bar without the distortion.',
    riff: [
      [0, 'A0'],
      [1, 'A0'],
      [2, 'A10'],
      [3, 'A0'],
      [4, 'A10'],
      [5, 'A12'],
      [6, 'A0'],
      [7, 'A10'],
      [8, 'A0'],
      [9, 'A7'],
      [10, 'A0'],
      [11, 'A8'],
      [12, 'A8'],
      [13, 'A7'],
      [14, 'A5'],
      [15, 'A7'],
    ],
  }),
  ...modern.map(song),
]

export type Segment = 0 | 1 | 2
export function segmentOf(song: Song, section: Segment) {
  const start = section === 2 ? song.split : 0
  const end = section === 1 ? song.split : song.ticks
  const notes = song.notes
    .filter((n) => n.tick >= start && n.tick < end)
    .map((n) => ({ ...n, tick: n.tick - start, length: Math.min(n.length, end - n.tick) }))
  return { start, ticks: end - start, notes }
}
export type Phrase = ReturnType<typeof segmentOf>
export function beatLabel(tick: number, meter: number) {
  const beat = (Math.floor(tick / 4) % meter) + 1
  if (!Number.isInteger(tick)) return `${beat} & (swung)`
  return `${beat}${['', ' e', ' &', ' a'][tick % 4]}`
}
