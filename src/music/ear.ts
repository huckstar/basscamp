import { segmentOf, type Song, type Phrase } from './course'

export type EarStudy = {
  question: string
  clue: string
  explanation: string
  original: Phrase
  variation: Phrase
  rounds: number
}

// One musical contrast per song. Keep tempo and instrumentation identical
// in the two clips so the learner can focus on the feature being taught.
export function listeningPair(song: Song): EarStudy {
  const original = segmentOf(song, 0)
  const variation = segmentOf(song, 0)
  const notes = variation.notes
  const make = (question: string, clue: string, explanation: string, rounds = 1) => ({
    question,
    clue,
    explanation,
    original,
    variation,
    rounds,
  })
  switch (song.theme) {
    case 'crown':
      notes.slice(0, 3).forEach((n) => {
        n.length = 3.97
      })
      return make(
        'Which take leaves more space between the first three E notes?',
        'Listen for the bass stopping while the drums keep going.',
        'Same notes, same beats. Muting each E early makes the groove bounce. Touch the string as soon as you hear that little gap.',
      )
    case 'stripes':
      ;[notes[5].midi, notes[6].midi] = [notes[6].midi, notes[5].midi]
      return make(
        'Which ending keeps going down in pitch?',
        'Hum just the last two long notes. Does the second one rise or fall?',
        'The last move is C to B, a single fret down. Playing both notes on the same string helps you hear that small drop.',
      )
    case 'crossing':
      notes[4].midi -= 12
      return make(
        'Which take reaches the higher peak after the slide?',
        'Listen to the first note after the slide. One version drops instead of climbing.',
        'The jump to G fret 10 takes you up to F3. In the other take that F was a whole octave lower.',
      )
    case 'disco':
      variation.notes = notes.filter((n) => n.tick !== 15)
      return make(
        'Which climb has a quick extra E just before the downbeat?',
        'Count “4 e & a”. Listen for a short note on the very last syllable.',
        'That extra sixteenth anticipates the beat. Keep your foot on the pulse while you start the run a little early.',
      )
    case 'cherry':
      variation.notes = notes.filter((n) => n.tick !== 10 && n.tick !== 13)
      return make(
        'Which take squeezes two quick pairs into the second half?',
        'Listen for a low pair and then a high pair. The other take has two separate notes.',
        'Hammering from fret 5 to 7 on each string lets you play four notes with two plucks. Keep the second note of each pair strong.',
      )
    case 'money':
      variation.ticks += 4
      return make(
        'Which take starts over after seven beats?',
        'Count the clicks between two low B downbeats. Listen for the higher click that marks beat 1.',
        'Seven beats make this loop turn around sooner than two bars of four. Try counting “1 2 3, 1 2 3 4”.',
        2,
      )
    case 'sun':
      notes[5].midi = notes[4].midi
      return make(
        'Which take walks down one fret at a time?',
        'Listen to the middle of the riff. In one take a note repeats before a bigger drop.',
        'A, A♭ and G sit on neighboring frets. The A♭ in the middle gives the descending line its bluesy bite.',
      )
    case 'horn':
      notes[3].midi++
      return make(
        'Which climb has a wider jump into the first high D?',
        'Sing the fourth and fifth notes. Listen for a whole step up instead of a half step.',
        'C to D is a whole step. C is the flat seventh in D7. Raising C to C♯ would bring it one fret closer to the high D.',
      )
    case 'planet':
      notes[0].midi += 12
      return make(
        'Which take starts an octave below the next note?',
        'Follow the first two notes. One version starts and stays at the same pitch.',
        'The low E gives the riff its depth. The E at A fret 7 doubles its frequency, so you hear an octave leap.',
      )
    case 'pepper':
      notes
        .filter((n) => n.technique === 'pop')
        .forEach((n) => {
          n.midi -= 12
        })
      return make(
        'Which take has the bigger jump from thumb to pop?',
        'Hear how far the bright notes sit above the low ones.',
        'The first thumb stroke is E2 and the second pop reaches E3. The octave jump helps the line cut through the guitar.',
      )
    case 'wave':
      notes[12].midi += 2
      return make(
        'Which fast turn rises by just one fret and falls back?',
        'Near the end of the first bar, listen for the smaller of the two pitch changes.',
        'F, F♯, F is a tight chromatic turn. A quick hammer-on and pull-off can give you all three notes from a single pluck.',
      )
    case 'bolt':
      variation.notes = notes.filter((_, i) => i % 4 !== 3)
      return make(
        'Which take fills every sixteenth-note slot?',
        'Count “1 e & a”. In one version a little gap keeps returning on “a”.',
        'Every beat holds four evenly spaced attacks. The returning open A gives your fretting hand time to travel without interrupting the pulse.',
      )
  }
}
