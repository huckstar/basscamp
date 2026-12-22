// Full-length teaching arrangements. Every bar is represented, including
// repeats, dropouts and changes of meter. The section edges are editable
// for a player's particular recording or live version.
import { songs, type Song } from '../music/course'
import { scoreTools, type Chapter } from './score'
import { modernChapter } from './modern'

export function arrange(song: Song): Chapter {
  const { bar: b, core, loop: r, shift: up, change: ch, teach: t, add: s, finish } = scoreTools(song)
  switch (song.id) {
    case 'dust': {
      const hook = core('Em')
      const e = b('Em', '0:E0:1.3 4:E0:1.3 8:E0:1.6 14:E0:1.3')
      const v = b('Em', '0:E0:1.5 3:E0 6:E3 8:E0:1.4 10:A0:2.9 14:E3')
      const rise = b('C D', '0:A3 2:A3 5:A3 6:A4 7:A5:2.8 12:D5 14:E3')
      const answer = b('C D', '0:A3 2:A3 5:A3 6:A4 7:A5:3 12:A5')
      const end = b('A B', '0:E5 2:E5 5:E5 6:E6 7:E7:5.8')
      const turn = b('F# A', '0:E2:3.6 5:E7 6:E6 7:E5:1.9 10:E5 14:E2')
      const stop = b('Em', '0:E0:1.4 4:E0:1.4 8:E0:1.4')
      const rest = b('Em', '')
      const intro = r(4, hook)
      const verse = r(2, e, v, hook)
      const pre = [rise, answer, rise, end]
      const chorus = r(1, hook, hook, hook, turn, stop)
      s(1, 'Intro', 'pulse', [intro])
      s(2, 'Verse 1', 'verse', [verse])
      s(2, 'Pre-chorus 1', 'lift', [pre])
      s(3, 'Chorus 1', 'hook', [chorus])
      s(3, 'Turnaround', 'pulse', [r(2, hook)])
      s(4, 'Verse 2', 'verse', [verse])
      s(4, 'Pre-chorus 2', 'lift', [pre])
      s(4, 'Chorus 2', 'hook', [chorus])
      s(5, 'Breakdown', 'space', [hook, stop, rest, r(2, rest), stop, rest, hook, rest, r(2, hook)])
      s(5, 'Bass break', 'solo', [r(1, e, v, hook)])
      s(6, 'Last verse', 'verse', [verse])
      s(6, 'Last pre-chorus', 'lift', [pre])
      s(6, 'Last chorus', 'hook', [chorus])
      s(6, 'Outro', 'fade', [r(4, hook)])
      t(
        'Intro',
        'pulse',
        'Play the first three E notes for the same short length. Keep your foot moving on beat 4, then play the next E on the “&”.',
        0,
        0,
        2,
      )
      t(
        'Verse & lift',
        'chromatic',
        'Slide your hand up the A string through frets 3, 4 and 5. Let D land naturally after the brief C♯.',
        2,
        0,
        2,
      )
      t(
        'Chorus',
        'offbeat',
        'Listen for the space after beat 3. Say “four AND” to place the pickup without rushing it.',
        3,
        0,
        2,
      )
      t(
        'Second pass',
        'changes',
        'Land on low F♯, then walk from B down to A. Stop the last note before the low E returns.',
        7,
        6,
      )
      t(
        'Breakdown',
        'space',
        'Play the three accents and stop. Keep counting out loud through the drum-only bars before you re-enter.',
        8,
        2,
      )
      t(
        'Last verse & outro',
        'muting',
        'Jump from G to low E without letting the open A ring. Try a quieter attack each time the outro repeats.',
        10,
        1,
      )
      t(
        'Full song',
        'form',
        'Count the bars of silence in the breakdown. Start with the full mix, then try the complete song with the bass muted.',
        11,
        2,
        2,
      )
      break
    }
    case 'army': {
      const hook = core('Em', 'C B')
      const bigger = b('C B', '0:E8:2.8 3:E10:2.2 6:E8:1.4 8:E7:7.3')
      const bridge = [
        b('G', '0:E3:3.9 4:E3:3.6 8:E3 10:E3 12:E3 14:E3'),
        b('A', '0:E5:3.8 4:E5:3.5 8:E5 10:E5 12:E5 14:E5'),
      ]
      const punch = b('Em', '0:E0:4.9 6:E0 8:E3:2.8 11:E0:2.5 14:A5')
      const chorus = r(2, hook, hook[0], bigger)
      const solo = r(2, punch, hook[1], hook[0], bigger)
      s(1, 'Intro', 'pulse', [r(5, hook)])
      s(2, 'Verse 1', 'verse', [r(8, hook)])
      s(2, 'Build 1', 'lift', [bridge])
      s(3, 'Chorus 1', 'hook', [chorus])
      s(3, 'Link', 'lift', [bridge])
      s(3, 'Riff return', 'pulse', [r(2, hook)])
      s(4, 'Verse 2', 'verse', [r(8, hook)])
      s(4, 'Build 2', 'lift', [bridge])
      s(4, 'Chorus 2', 'hook', [chorus])
      s(5, 'Solo', 'solo', [r(2, solo)])
      s(5, 'Reset', 'lift', [bridge])
      s(5, 'Quiet riff', 'space', [r(2, hook)])
      s(6, 'Verse 3', 'verse', [r(8, hook)])
      s(6, 'Last build', 'lift', [bridge])
      s(6, 'Last chorus', 'hook', [chorus])
      s(6, 'Ending', 'stop', [bridge, b('Em', '0:A7:5.8')])
      t(
        'Intro',
        'sustain',
        'Hold the first E past beat 2. Pick the string again on the offbeat and stop it just before G.',
        0,
        0,
        2,
      )
      t(
        'Verse & build',
        'subdivision',
        'Move from fret 3 to 5 on the thick E string. Double the picking rate in the second half of each bar.',
        2,
        0,
        2,
      )
      t(
        'Big hook',
        'passing',
        'Listen for the extra D between the two C notes. Return to B and hold it while you prepare the next E.',
        3,
        2,
        2,
      )
      t(
        'Second verse',
        'strings',
        'Stay around fret 7. Silence the D string as you cross back to the A string after the high G.',
        6,
        0,
        2,
      )
      t(
        'Guitar solo',
        'octave',
        'Compare the octave-down open E with the E at A fret 7. Change register without changing the attack pattern.',
        9,
        0,
        2,
      )
      t(
        'Last verse & stop',
        'dynamics',
        'Build through G and A. Land together on the last E, then stop the string with a deliberate touch.',
        15,
        0,
        2,
      )
      t(
        'Full song',
        'form',
        'Remember which repeats add the high D. Use the G to A build as your cue to switch intensity.',
        14,
        2,
        2,
      )
      break
    }
    case 'together': {
      const hook = core('Dm')
      const walk = b('Dm', '0:A5 2:A5 4:D3 6:D4 8:D5 10:D4 12:D3 14:A5')
      const high = b('Dm', '0:A5 2:A5 4:D7 6:G5 8:G7 10:G5 12:D7 14:A5')
      const a = b('A', '0:E5 2:E5 4:A7 6:D4 8:D5 10:D4 12:A7 14:E5')
      const g = up(a, -2, 'G7', 3)
      const verse = r(1, walk, walk, walk, high, a, a, g, g)
      const ref = [b('Bm', '0:A2:3 4:D4:3 8:G4:3 12:D4:2'), b('G A', '0:E3:6.9 8:E5:5.8 14:A3')]
      const h1 = b('Dm', '0:A5 2:A5 4:A10:1 5:A12:2:slide 8:G10:1.5 10:D12:3.4 14:A5')
      s(1, 'Intro', 'pulse', [r(4, hook)])
      s(2, 'Verse 1', 'verse', [verse])
      s(2, 'Riff return', 'pulse', [r(4, hook)])
      s(3, 'Verse 2', 'verse', [verse])
      s(3, 'Refrain 1', 'hook', [ref])
      s(4, 'Interlude', 'pulse', [r(4, hook)])
      s(4, 'Verse 3', 'verse', [verse])
      s(4, 'Refrain 2', 'hook', [ref])
      s(5, 'Electric piano', 'solo', [r(2, h1, hook), verse])
      s(5, 'Guitar break', 'solo', [r(2, hook)])
      s(6, 'Final verse', 'verse', [verse])
      s(6, 'Refrain 3', 'hook', [ref])
      s(6, 'Outro', 'fade', [r(6, hook, h1, hook, hook)])
      t(
        'Intro',
        'slide',
        'Play the two low Ds. Shift up the neck, pluck at A fret 10 and keep the string pressed as you slide to 12.',
        0,
      )
      t(
        'Verse walk',
        'chromatic',
        'On the D string let F climb through F♯ to G. Reverse that order on the way back to low D.',
        1,
      )
      t(
        'First refrain',
        'fifth',
        'Listen for B, F♯ and the high B. Keep your hand in position until the low G arrives.',
        4,
        0,
        2,
      )
      t(
        'Third verse',
        'transpose',
        'Take the A pattern down two frets for G. Keep the same distances between notes in both shapes.',
        6,
        5,
        2,
      )
      t(
        'Instrumental',
        'phrasing',
        'Let the high D decay, then slip one short low D into the end of the phrase. Keep the next downbeat steady.',
        8,
      )
      t(
        'Outro',
        'feel',
        'Follow the drums under the repeating D figure. Play the low notes firmly and leave the upper notes light.',
        12,
        0,
        2,
      )
      t(
        'Full song',
        'form',
        'The first verse goes back to the hook. Save the B minor change for the later refrains.',
        11,
        0,
        2,
      )
      break
    }
    case 'times': {
      const rise = core('Em7')
      const a = b('A7', '0:A0:1.55 4:A0:1.55 8:A0:1.55 12:E3 14:A0')
      const drop = b('A7', '0:A0:1.1 2:A2 4:A3 6:A4 8:D2:1.6 10:A4 12:A2 14:E3')
      const varA = b('A7', '0:A0:2.5 3:A0 4:D2:1.8 6:D4 8:D5:1.5 10:D4 12:D2 14:A4')
      const pickup = b('Em7', '0:E0:1.4 4:E0:1.5 7:E0 8:E0:1.5 14:E3:1 15:E0')
      const main = r(1, rise, a, drop),
        v = r(1, rise, a, varA),
        alt = r(1, pickup, rise[1], a, drop)
      s(1, 'Intro', 'pulse', [r(2, main)])
      s(2, 'Hook 1', 'hook', [r(4, main)])
      s(2, 'Verse 1', 'verse', [r(2, main, v)])
      s(3, 'Hook 2', 'hook', [r(2, main, alt)])
      s(3, 'Verse 2', 'verse', [r(2, main, v)])
      s(4, 'Hook 3', 'hook', [r(4, main)])
      s(4, 'Bass break', 'space', [r(6, main)])
      s(5, 'Piano vamp', 'solo', [r(4, v, main)])
      s(5, 'Strings return', 'lift', [r(2, alt, main)])
      s(6, 'Reprise', 'hook', [r(4, main, v)])
      s(6, 'Final vamp', 'fade', [r(8, main), rise])
      t(
        'Intro',
        'anticipation',
        'Keep your foot on each quarter. Squeeze in the low E just before beat 1 and walk up the scale.',
        0,
        0,
        2,
      )
      t(
        'A-string answer',
        'changes',
        'Match the three short A notes to the three short Es. Move to the low G in time for the next A.',
        1,
        2,
        2,
      )
      t(
        'Second hook',
        'sync',
        'Count “2 e & a” over the pickup. The extra short E belongs just before the third beat.',
        3,
        4,
        2,
      )
      t(
        'Bass break',
        'scale',
        'Name the notes E, F♯, G, A, B, C♯, D, E as you climb. Hear C♯ as the major sixth and D as the flat seventh.',
        6,
        1,
      )
      t(
        'Instrumental',
        'legato',
        'Climb to the G on D fret 5 and come back to the C♯ on A fret 4. Keep the return smooth.',
        7,
        3,
      )
      t(
        'Reprise & fade',
        'stamina',
        'Repeat the four-bar cell with a relaxed hand. Release pressure during the gaps to keep your wrist loose.',
        9,
        2,
        2,
      )
      t(
        'Full song',
        'form',
        'Count the four-bar cycles out loud at each change of texture. Keep the bass line steady as the other instruments drop out.',
        9,
        0,
        2,
      )
      break
    }
    case 'funky': {
      const hook = core('E9')
      const alt = b('E9', '0:E0:1.5 4:A5:1 5:A7:1.7:hammer 8:E0:2 11:E5 12:E7:1.6:hammer 14:A5')
      const walk = b('E9', '0:E0:2.3 4:A5 5:A7:2.1 8:E0:1.4 10:E1:1.4 12:E2:1.4 14:E3')
      const g = b('G9', '0:E3 2:D5 4:D5 6:A0 8:A3 10:A5 12:D3 14:D5')
      const climb = b('G9 Bb', '0:E3 2:D5 4:D5 6:E3 8:E5:1.8 10:E6:1.8 12:D8 14:D8')
      const fill = b('C9', '0:D10:2.7 3:G7 4:D9 6:G7 8:D9 10:D7 12:D5 14:A7')
      const turn = b('E9', '0:A5:1.5 2:A7:2.9:hammer 8:E0:1.8 12:E0')
      const verse = r(4, hook, hook, hook, alt)
      const lift = r(1, hook, hook, hook, walk)
      const chorus = r(1, r(5, g), climb, fill, turn)
      s(1, 'Intro', 'pulse', [r(8, hook)])
      s(2, 'Verse 1', 'verse', [verse])
      s(2, 'Build 1', 'lift', [lift])
      s(3, 'Chorus 1', 'hook', [chorus])
      s(3, 'Verse 2', 'verse', [verse])
      s(3, 'Build 2', 'lift', [lift])
      s(4, 'Chorus 2', 'hook', [chorus])
      s(4, 'Guitar break', 'solo', [r(5, hook, alt, hook, hook)])
      s(5, 'Last verse', 'verse', [verse])
      s(5, 'Last build', 'lift', [lift])
      s(5, 'Chorus 3', 'hook', [chorus])
      s(6, 'Key lift', 'lift', [r(4, up(g, 2, 'A9')), up(climb, 2, 'A9 C'), up(fill, 2, 'D9')])
      s(6, 'Outro', 'fade', [r(18, up(g, 2, 'A9'))])
      t(
        'Main hook',
        'legato',
        'Pluck at fret 5, then hammer the same string at fret 7. Listen for the second note without a second pluck.',
        0,
      )
      t(
        'Verse & build',
        'chromatic',
        'Creep from open E to G one fret at a time. Keep the four low notes equally spaced.',
        2,
        3,
      )
      t(
        'Chorus',
        'octave',
        'Move from the low G on E fret 3 to D fret 5. Let your thumb come to rest on the E string.',
        3,
      )
      t(
        'Guitar break',
        'locking',
        'Place open E right on the kick. Make the D to E reply slightly lighter so the low note stays in front.',
        7,
        1,
      )
      t(
        'Chorus fill',
        'fill',
        'Play the ascending B♭ hits lightly, then trace the high answer back to E. Land on the next downbeat in time.',
        10,
        5,
        2,
      )
      t(
        'Final key lift',
        'transpose',
        'Move the center of the chorus from G to A. Find the new B where you previously played an open A.',
        11,
      )
      t(
        'Full song',
        'form',
        'Sing the move from E to G before each chorus. Save the shift to A for the last lift.',
        10,
        6,
        2,
      )
      break
    }
    case 'money': {
      const riff = core('Bm')
      const f = b('F#m', '0:E2:3.2 4:D4:2 6.66:A4:1.1 8:E2:3 12:E0:3 16:E2:3 20:E5:3 24:A4:3')
      const e = b('Em', '0:E0:3.3 4:D2:2 6.66:A2:1.1 8:E0:3 12:E3:3 16:E5:3 20:A2:3 24:A5:3')
      const alt = b('Bm', '0:A2:3.7 4:G4:2 6.66:D4:1 8:A2:3.1 12:E2 16:E5 20:A2 22:A4 24:A5')
      const straight = b('Bm', '0:A2 2:D4 4:G4 6:D4 8:A2 10:E5 12:E2 14:E5', 4, 'rock')
      const part = b('Bm', '0:A2:3.5 4:D4 6:G4 8:D4:3.3 12:A2:3.2', 4, 'rock')
      const wr = b('Em', '0:E0:2.8 4:A2 6:D2 8:A2:2 10:E3 12:E5 14:A2', 4, 'rock')
      const low4 = b('Bm', '0:A2:5.5 8:A2:2.5 12:E2:3', 4, 'rock')
      const tail = b('Bm', '0:A2:3.5 4:D4:3 8:E5:3 12:A0:3', 4, 'swing')
      const form = r(1, r(8, riff), f, e, riff, alt)
      const solo = r(1, r(4, straight), r(2, wr), r(2, straight), up(wr, 2, 'F#m'), wr, straight, part)
      s(1, 'Intro', 'pulse', [r(2, b('Bm', '')), r(6, riff)])
      s(2, 'Verse 1', 'verse', [form])
      s(3, 'Verse 2', 'verse', [form])
      s(3, 'Sax solo', 'solo', [form, r(8, riff)])
      s(4, 'Guitar in four', 'hook', [solo], 124)
      s(4, 'Quiet solo', 'space', [r(8, low4), up(wr, 2, 'F#m'), wr, part, part])
      s(5, 'Guitar peak', 'solo', [r(3, solo)])
      s(5, 'Return to seven', 'lift', [f, e, riff, alt])
      s(6, 'Last verse', 'verse', [form])
      s(6, 'Outro in four', 'fade', [r(19, tail)])
      t(
        'Seven-beat riff',
        'seven',
        'Tap three steady beats, then four more. Start the next count on low B without adding a beat 8.',
        0,
        2,
      )
      t(
        'Verse groove',
        'swing',
        'Hold the high B a little longer on beat 2. Place the answering F♯ on the last part of a triplet.',
        1,
      )
      t(
        'Sax solo',
        'changes',
        'Mark the change from F♯ minor to E minor. Keep seven beats in each bar while the solo floats above you.',
        3,
        8,
      )
      t(
        'Switch to four',
        'subdivision',
        'The guitar passage uses four beats per bar. Count eight even eighth notes over the first B minor shape.',
        4,
      )
      t(
        'Back into seven',
        'seven',
        'Count the last bar of four, then land on the low F♯. Feel the three-plus-four grouping return.',
        7,
      )
      t(
        'Last verse & fade',
        'phrasing',
        'Let each of the four lower notes breathe. Keep counting four as the sound fades.',
        9,
      )
      t(
        'Full song',
        'form',
        'Follow the switches into four, back to seven and finally into four. Count the new meter one bar before each change.',
        6,
        10,
        2,
      )
      break
    }
    case 'sunshine': {
      const hook = core('D7')
      const g = hook.map((m) => up(m, -7, 'G7'))
      const top = b('A C', '0:E5:2 3:E5 4:E5:2 6:A3:3.7 10:E3:4.8')
      const back = b('G A', '0:E3:2.5 4:E3:2.4 8:E5:3.7 12:E5:2.2')
      const g2 = b('G', '0:E3:3.4 4:A5:3.1 8:E3 10:A5 12:E3:2.7')
      const hit = b('A', '0:E5:5.8 8:E5:3.4 12:A7:2.4')
      const verse = r(1, r(2, hook), g, hook)
      const chorus = r(1, r(3, top, back), hit, g2)
      const long = r(1, hook, hook, g, hook, chorus)
      s(1, 'Intro', 'pulse', [r(4, hook)])
      s(2, 'Verse 1', 'verse', [verse])
      s(3, 'Chorus 1', 'hook', [chorus])
      s(3, 'Link 1', 'pulse', [r(2, hook)])
      s(3, 'Verse 2', 'verse', [verse])
      s(3, 'Chorus 2', 'hook', [chorus])
      s(4, 'Solo opening', 'solo', [r(2, hook), long])
      s(4, 'Solo response', 'solo', [long])
      s(5, 'Verse 3', 'verse', [r(2, hook), verse])
      s(5, 'Chorus 3', 'hook', [chorus])
      s(6, 'Final refrain', 'lift', [r(4, top, back), r(2, hit, g2)])
      s(6, 'Outro', 'fade', [r(4, hook)])
      t(
        'Opening riff',
        'chromatic',
        'Count the repeated high Ds. Let A, A♭ and G fall a fret at a time on the offbeats.',
        0,
        0,
        2,
      )
      t(
        'Move to G',
        'transpose',
        'Hear the G answer as the same riff at a new pitch. Find the high G on D fret 5 and the low G at E fret 3.',
        1,
        4,
        2,
      )
      t(
        'First choruses',
        'anticipation',
        'Play C on the “&” of beat 2. Let it pull you toward G without speeding up the beat.',
        2,
      )
      t(
        'Guitar solo',
        'phrasing',
        'Keep the low D to F answer short. Leave room for the lead guitar to finish its phrase.',
        6,
        0,
        2,
      )
      t(
        'Last verse',
        'fifth',
        'Let the fifth above G answer on the A string. Return to the root with an even attack.',
        9,
        7,
      )
      t(
        'Long ending',
        'dynamics',
        'Grow into the low A. On the repeat, play the same rhythm more quietly with a lighter touch.',
        10,
        8,
        2,
      )
      t(
        'Full song',
        'form',
        'Sing the high note of each riff in advance. Use the long A in the refrain to reset your hand.',
        10,
        0,
        2,
      )
      break
    }
    case 'feelgood': {
      const d = core('D7')
      const g = d.map((m) => up(m, -7, 'G7', 3))
      const a = d.map((m) => up(m, -5, 'A7', 4))
      const end = b('D7', '0:A5:1.3 4:A5:1.3 8:A5:1.3 14:E5')
      const stop = b('D7', '0:A5:1.8')
      const bridge = b('G7', '0:E3:1.7 3:E3 4:A2 6:A5 8:D3:1.4 12:A5:1.7 14:A2')
      const response = b('D7', '0:A5:2.6 4:D4 6:D7 8:G5:1.6 12:G7:2.8')
      const verse = r(1, d, d, g, d, a[0], g[0], end, stop)
      const mid = r(1, bridge, bridge, response, response, bridge, bridge, response, stop)
      s(1, 'Verse 1', 'hook', [verse])
      s(2, 'Verse 2', 'verse', [verse])
      s(2, 'Sax break 1', 'space', [stop, r(3, b('D7', ''))])
      s(3, 'Bridge 1', 'lift', [mid])
      s(4, 'Verse 3', 'verse', [verse])
      s(4, 'Sax break 2', 'space', [stop, r(3, b('D7', ''))])
      s(5, 'Bridge 2', 'lift', [mid])
      s(5, 'Verse 4', 'verse', [verse])
      s(6, 'Verse 5', 'hook', [verse])
      s(6, 'Band hits', 'stop', [r(3, a[0], g[0], end, stop), end, stop])
      t(
        'First twelve bars',
        'seventh',
        'Play D, F♯, A and C. Listen for the C pulling into high D. It is a whole step below it.',
        0,
        0,
        2,
      )
      t(
        'Second verse',
        'blues',
        'Count four D bars, then play the same chord tones over G. Feel the return to D in bar 7.',
        1,
        4,
        2,
      )
      t(
        'Bridge',
        'sync',
        'Keep the first G short and anticipate beat 2 on the last sixteenth of beat 1. Keep your hand moving through rests.',
        3,
      )
      t(
        'Verse & sax break',
        'space',
        'Match the three short D accents and finish with one clean hit. Count through the saxophone break.',
        4,
        10,
        2,
      )
      t(
        'Bridge return',
        'locking',
        'Match the first low D to the kick and leave space around the high D. Listen to the horn rhythm for your release.',
        6,
        2,
      )
      t(
        'Stop-time ending',
        'changes',
        'Track A7 down to G7 and then home to D7. Watch for the repeated final figure before the cutoff.',
        9,
        0,
        2,
      )
      t(
        'Full song',
        'form',
        'Count each 12-bar verse and eight-bar bridge. Stay silent for the sax breaks and re-enter on the low G.',
        7,
        8,
        2,
      )
      break
    }
    case 'super': {
      const h = core('E7')
      const ground = b('E7', '0:E0:2.8 3:E0 4:E0:3.4 8:E0:1.6 11:E0 12:E0:2.3 15:A5')
      const answer = b('E7', '0:E0 2:A7:1 3:A5 4:A7:2:hammer 7:E0 8:E3 10:E5 12:E7:1.5 14:A5')
      const root = b('E7', '0:E0:2.7 4:E0:2.8 8:E0:2.7 12:E0:2.7')
      const chrom = b('B7 C7', '0:A2:2.4 3:A2 4:A2 6:A2 8:A3:2.4 11:A3 12:A3 14:A3')
      const ret = b('B7 Bb7', '0:A2:2.4 3:A2 4:A2 6:A2 8:A1:2.4 11:A1 12:A1 14:A1')
      const a = b('A7', '0:A0:1.6 2:A0 4:A0:2.5 7:A0 8:A0:1.6 10:A0 12:A0:2.5 15:A1')
      const turn = b('B7', '0:A2:3 4:D1 6:D4 8:G2:2.2 12:A2:2.3 15:E0')
      const v = r(4, ground, ground, root, answer)
      const chorus = r(1, chrom, ret, a, turn, h, answer, ground, h)
      s(1, 'Drum intro', 'pulse', [r(4, b('E7', ''))])
      s(1, 'Clavinet hook', 'pulse', [r(8, h)])
      s(2, 'Verse 1', 'verse', [v])
      s(3, 'Chorus 1', 'hook', [chorus])
      s(3, 'Horn answer', 'lift', [r(2, answer, h)])
      s(4, 'Verse 2', 'verse', [v])
      s(4, 'Chorus 2', 'hook', [chorus])
      s(5, 'Clavinet break', 'space', [r(2, h, answer, h, ground)])
      s(5, 'Horn break', 'solo', [r(2, ground, h, ground, answer)])
      s(6, 'Verse 3', 'verse', [v])
      s(6, 'Last chorus', 'hook', [chorus])
      s(6, 'Outro', 'fade', [r(2, answer, h, ground, root)])
      t(
        'Clavinet hook',
        'sixteenths',
        'This study is in E, a semitone above the record. Count sixteenths with a loose wrist before adding the pitches.',
        1,
      )
      t(
        'Verse pulse',
        'locking',
        'Let the keyboard play the busy pattern. On bass, keep the low E anchored to the kick and add the quick pickups.',
        2,
      )
      t(
        'Chorus changes',
        'chromatic',
        'Follow B, C, B and B♭ with adjacent frets on A. The changed note should sound as even as the repeated notes.',
        3,
        0,
        2,
      )
      t(
        'Second verse',
        'dynamics',
        'Keep the repeated low notes soft enough for the high answer to stand out. Match their lengths first.',
        5,
        2,
        2,
      )
      t(
        'Instrumental',
        'legato',
        'For D to E on the A string, hammer fret 7 without a second pluck. Lift cleanly for the low E.',
        7,
        1,
      )
      t(
        'Last chorus',
        'seventh',
        'Play B, D♯, F♯ and A over B7. The low E at the very end leads you back to the hook.',
        10,
        3,
      )
      t(
        'Full song',
        'form',
        'Count the four drum bars before the hook. The practice band plays in E. The original recording is a semitone lower.',
        10,
        0,
        2,
      )
      break
    }
    case 'stop': {
      const riff = core('Em', 'D')
      const low = b(
        'Bm',
        '0:A2:1.2:slap 2:G7:1:pop 3:G9:2:pop 6:A2:1:slap 8:A2:1:slap 10:G7:1:pop 11:G9:2:pop 14:A2:1:slap',
      )
      const lift = b(
        'C',
        '0:A3:1.2:slap 2:G7:1:pop 3:G9:2:pop 6:A3:1:slap 8:A3:1:slap 10:G7:1:pop 11:G9:2:pop 14:A3:1:slap',
      )
      const v = r(1, riff, low, lift)
      const chorus = r(
        1,
        b('G D', '0:E3:2.8 4:E3 6:A5:2.8 10:D7 12:A5 14:A3'),
        b('Bm C', '0:A2:2.8 4:A2 6:A3:2.8 10:D5 12:A3 14:E5'),
      )
      const bridge = b('Em', '0:E0:3.3 6:E0:1.1 8:A7:4.5 14:E0')
      const smooth = r(1, bridge, up(bridge, 10, 'D', 5), up(bridge, 7, 'Bm', 3), up(bridge, 8, 'C', 4))
      const muted = b('Em', '')
      s(1, 'Guitar intro', 'pulse', [r(8, muted), muted, ch(muted, 'D'), ch(muted, 'Bm'), ch(muted, 'C')])
      s(1, 'Verse 1', 'verse', [r(4, v)])
      s(2, 'Chorus 1', 'hook', [r(4, chorus)])
      s(3, 'Verse 2', 'verse', [r(4, v)])
      s(3, 'Chorus 2', 'hook', [r(4, chorus)])
      s(4, 'Reggae bridge', 'space', [r(2, smooth)])
      s(5, 'Guitar solo', 'solo', [r(4, v)])
      s(6, 'Last verse', 'lift', [r(3, v)])
      s(6, 'Vocal ending', 'stop', [r(6, muted)])
      t(
        'First verse',
        'slap',
        'Wait through the guitar intro. Bounce the thumb on the low E and pop the two higher notes without grabbing the string.',
        1,
        0,
        2,
      )
      t(
        'Chorus',
        'anticipation',
        'Switch to fingerstyle. Land on D and C early, on the offbeat before beat 3 in the practice line.',
        2,
        0,
        2,
      )
      t(
        'Second verse',
        'ghost',
        'Play B and C on the A string. Add a quiet muted touch in one of the gaps without moving the high pops.',
        3,
        2,
        2,
      )
      t(
        'Reggae bridge',
        'space',
        'Release the lower note before the offbeat guitar. Leave a gap before the octave so the rhythm can breathe.',
        5,
      )
      t(
        'Guitar solo',
        'muting',
        'Let a spare finger touch the D string. Keep it silent as you jump from A to the G string.',
        6,
        0,
        2,
      )
      t(
        'Last verse',
        'dynamics',
        'Build energy on the final repeats, then leave the ending open for the vocal. Keep counting while the band drops out.',
        7,
        2,
        2,
      )
      t(
        'Full song',
        'form',
        'Follow the sequence of thumb strokes, fingerstyle chorus and spacious bridge. Prepare the technique switch one bar early.',
        2,
        0,
        2,
      )
      break
    }
    case 'comeon': {
      const fill = core('C7')
      const call = b('C7', '0:A3:1.6 3:D1 4:D2 6:D5:1.4 8:G3:1.4 11:D5 12:D2:2 15:A3')
      const reply = b('C7', '0:A3:2.3 3:A3 4:D2 6:D3 7:D4 8:D5:1.8 10:D2 12:A3:1.8 15:A2')
      const rise = b(
        'D7',
        '0:A5 1:A5 2:D4 3:D7 4:G5 5:D7 6:D4 7:A5 8:A5 10:D4 11:D5 12:D6 13:D7 14:G5 15:D7',
      )
      const fall = b('D7', '0:G7 1:G5 2:D7 3:D4 4:A5 6:D4 7:D7 8:G5 9:D7 10:D4 11:A5 12:A3 13:A4 14:A5')
      const hits = b('C7', '1:A3:1.25 5:D5:1.25 8:G3:2.8')
      const turn = b('D7', '0:A5 2:D4 4:D7 6:G5 8:G7:1.5 11:G5 12:D7 14:D4')
      const verse = r(4, call, reply)
      const chorus = r(2, rise, fall, rise, turn)
      s(1, 'Horn intro', 'pulse', [call, reply, fill])
      s(2, 'Verse 1', 'verse', [r(2, verse)])
      s(3, 'Chorus 1', 'hook', [chorus])
      s(3, 'Horn hits', 'lift', [call, hits, fill])
      s(4, 'Verse 2', 'verse', [r(2, verse)])
      s(4, 'Chorus 2', 'hook', [chorus])
      s(5, 'Instrumental', 'solo', [r(3, call, reply, call, hits)])
      s(5, 'Break', 'space', [fill, call, hits])
      s(6, 'Final verse', 'verse', [verse, r(2, call, reply)])
      s(6, 'Final chorus', 'hook', [chorus])
      s(6, 'Vamp', 'fade', [r(7, rise, fall)])
      t(
        'Horn intro',
        'legato',
        'Practice the quick F, F♯, F turn on the D string. Hammer the higher fret, then pull off without a new attack.',
        0,
        2,
        2,
      )
      t(
        'C7 groove',
        'passing',
        'Hear E♭ as a short approach to E. Keep moving toward G and B♭, then resolve to C.',
        1,
        0,
        2,
      )
      t(
        'D7 chorus',
        'sixteenths',
        'Divide the first eight notes into groups of four. Tap only the group starts while you sing the other notes.',
        2,
      )
      t(
        'Second verse',
        'ghost',
        'Touch the strings lightly to fill a gap with a muted stroke. Keep the C7 line louder than that stroke.',
        4,
        1,
      )
      t(
        'Band hits',
        'sync',
        'The first two hits are on “e”, the sixteenth after each beat. Count 1 e & a before you add pitch.',
        6,
        3,
      )
      t(
        'Final vamp',
        'stamina',
        'Keep the notes close to the strings. Check your grip at the end of each two-bar phrase and release excess pressure.',
        10,
        0,
        2,
      )
      t(
        'Full song',
        'form',
        'Listen for the whole-step lift from C7 to D7. Use that change as your signal for continuous sixteenths.',
        9,
        2,
        2,
      )
      break
    }
    case 'hysteria': {
      const a = core('Am')[0]
      const e = b(
        'E7',
        '0:E0 1:E0 2:E10 3:E0 4:E10 5:E12 6:E0 7:E10 8:E0 9:E8 10:E0 11:E7 12:E0 13:E5 14:E7 15:E8',
      )
      const d = b(
        'Dm',
        '0:D0 1:D0 2:D10 3:D0 4:D10 5:D12 6:D0 7:D10 8:D0 9:D9 10:D0 11:D7 12:D0 13:D5 14:D7 15:D9',
      )
      const fall = b(
        'Am',
        '0:A0 1:A0 2:A7 3:A0 4:A8 5:A0 6:A7 7:A0 8:A5 9:A0 10:A3 11:A0 12:A2 13:A3 14:A5 15:A7',
      )
      const climb = b(
        'C',
        '0:A3 1:A3 2:A3 3:A3 4:A3 5:A3 6:A3 7:A3 8:D5 9:A3 10:A3 11:A3 12:D5 13:A3 14:A3 15:A3',
      )
      const move = b('C', '0:A3 2:D5 4:A3 6:D5 8:A3 10:D5 12:A3 14:D5')
      const verse = r(1, a, e, d, fall)
      const chorus = r(1, climb, up(climb, -5, 'G', 3), up(climb, 2, 'Dm', 5), up(climb, 4, 'E7', 6))
      const solo = r(1, move, up(move, -5, 'G', 3), up(move, 2, 'Dm', 5), up(move, 4, 'E7', 6))
      s(1, 'Intro', 'pulse', [r(2, verse)])
      s(2, 'Verse 1', 'verse', [r(2, verse)])
      s(3, 'Chorus 1', 'hook', [r(2, chorus)])
      s(3, 'Riff return', 'pulse', [verse])
      s(4, 'Verse 2', 'verse', [r(2, verse)])
      s(4, 'Chorus 2', 'hook', [r(2, chorus)])
      s(5, 'Instrumental', 'space', [r(2, solo)])
      s(5, 'Guitar solo', 'solo', [r(2, verse), r(2, chorus)])
      s(6, 'Last chorus', 'hook', [r(2, chorus)])
      s(6, 'Outro', 'stop', [r(2, verse), a, e, d, b('Am', '0:A0:7.4')])
      t(
        'Opening run',
        'sixteenths',
        'Make four attacks per beat. Start at half speed and keep alternating fingers on the open A notes.',
        0,
      )
      t(
        'Verse shifts',
        'position',
        'Use the open low E to buy time for each shift. Have your eyes on fret 10 before your fingers land there.',
        1,
        1,
      )
      t(
        'Chorus engine',
        'fifth',
        'Aim for C and G with the same attack volume. Keep the pulse stable when the fifth breaks the repeated notes.',
        2,
      )
      t(
        'Second verse',
        'strings',
        'Bring the same high figure to the open D string. Rest your thumb on A and mute E before the run.',
        4,
        2,
      )
      t(
        'Guitar solo',
        'subdivision',
        'Play each root and fifth as an eighth note. Double the hand motion when the sixteenth-note line returns.',
        6,
        0,
        2,
      )
      t(
        'Final push',
        'stamina',
        'Play the last four positions using one small shift at a time. Relax before each open A and save energy for the stop.',
        9,
        3,
      )
      t(
        'Full song',
        'form',
        'Use the C, G, D, E cycle to recognize each chorus. Let your hands relax as soon as the last A lands.',
        8,
        0,
        2,
      )
      break
    }
    default:
      return modernChapter(song)
  }
  return finish()
}

export const chapters = songs.map(arrange)
