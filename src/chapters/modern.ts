import type { Song } from '../music/course'
import { scoreTools, type Chapter } from './score'

// These are playable teaching versions. The same measures drive the animated
// tab, band, timed sections and daily examples, including rests and pickups.
export function modernChapter(song: Song): Chapter {
  const {
    bar: b,
    core,
    loop: r,
    shift: up,
    change: ch,
    add: s,
    teach: t,
    finish,
  } = scoreTools(song)
  switch (song.id) {
    case 'apt': {
      const [ab, bb] = core('Ab', 'Bb')
      const c = b('Cm', '0:A3 2:A3 4:A3 6:A3 8:A3:2.7 12:A3 14:A3')
      const eb = b('Eb', '0:A6 2:A6 4:A6 6:A6 8:A6 10:A6 12:A6 14:A6')
      const turn = b('Eb', '0:A6:3 4:A6 6:A6 8:A6:2.9 12:A5 14:A3')
      const v = b('Cm', '0:A3:3.2 4:A3:1.5 8:A3:3 12:A3 14:A3')
      const answer = b('Bb', '0:A1:3.2 4:A1:1.4 8:A1 10:A1 12:A1:2.8')
      const lift = [
        b('Ab', '0:E4:6.8 8:E4:6.8'),
        b('Bb', '0:E6:6.8 8:E6:3.1 12:E6:3'),
        b('Cm', '0:A3:6 8:A3:6'),
        b('Eb', '0:A6:5.8 8:A6 10:A6 12:A6 14:A6'),
      ]
      const hook = [ab, bb, c, eb, ab, bb, c, turn]
      const pre = [...lift, ab, bb, c, b('Cm', '0:A3:3.2 4:A3:2.7 8:A3:1.5')]
      const verse = [v, v, answer, v]
      const half = [
        b('Ab', '0:E4:7 8:E4:5.7'),
        b('Bb', '0:E6:7 8:E6:5.7'),
        b('Cm', '0:A3:7 8:A3:4.8'),
        b('Cm', '0:A3:4 6:A3:1.4 8:A3:5.4'),
      ]
      s(1, 'Count and chant', 'pulse', [r(2, b('Cm', ''))])
      s(1, 'First chorus', 'hook', hook)
      s(2, 'Verse 1', 'verse', [r(3, verse)])
      s(2, 'Pre-chorus 1', 'lift', pre)
      s(3, 'Chorus 2', 'hook', [ab, bb, c, turn, ab, bb, c, eb])
      s(4, 'Verse 2', 'verse', [r(2, verse), c, c, answer, c])
      s(4, 'Pre-chorus 2', 'lift', pre)
      s(4, 'Chorus 3', 'hook', hook)
      s(5, 'Chant break', 'space', [r(2, v, v, answer, b('Cm', '0:A3:2.8'))])
      s(5, 'Half-time bridge', 'space', [r(2, half)])
      s(6, 'Last build', 'lift', pre)
      s(6, 'Final chorus', 'hook', hook)
      s(6, 'Chant ending', 'stop', [ab, bb, c, eb, ab, bb, c, b('Cm', '0:A3:3')])
      t(
        'Chorus bounce',
        'alternate',
        'Use one finger on the numbered beats and the other on the offbeats. Skip the pluck on the “&” of 3. Keep your hand moving so beat 4 lands on time.',
        1,
        0,
        2,
      )
      t(
        'Voice and drums',
        'backbeat',
        'Count the two snare hits on 2 and 4. Keep the C on beat 3 full while the snare carries you forward.',
        2,
        0,
        2,
      )
      t(
        'Four roots',
        'changes',
        'Play C at A fret 3 and E-flat at A fret 6. Practice the two descending notes on beat 4 before returning to A-flat.',
        4,
        2,
        2,
      )
      t(
        'Build the energy',
        'dynamics',
        'Try the last four bars of the verse slightly louder. Keep your plucking motion small as the number of notes increases.',
        5,
        8,
        2,
      )
      t(
        'The slower feel',
        'halfTime',
        'Count four even beats beneath the wide space between snare hits. Let beat 3 line up with your second low note.',
        9,
        0,
        2,
      )
      t(
        'Fast return',
        'stamina',
        'Keep your shoulders loose for the eighth notes. Try one bar at a time and relax during each longer note.',
        11,
        2,
        2,
      )
      t(
        'Full song',
        'form',
        'Count two bars before you enter. Listen for the half-time bridge and follow the return of the snare on beats 2 and 4.',
        6,
        6,
        2,
      )
      break
    }
    case 'dracula': {
      const [eb, bb] = core('Ebm7', 'Bbm7')
      const f = b('Bbm', '0:E1:5.2 6:E1 8:E1:3.1 12:E4 14:E6')
      const bmaj = b('Bmaj7', '0:E7:5.1 6:E7 8:A9:2.9 12:E7 14:E6')
      const gb = b('Gb', '0:E2:4.6 6:E2 8:A4:3 12:E2 14:E4')
      const db = b('Db', '0:A4:3 4:A4 6:A4 8:E4:3 12:A4 14:A5')
      const tension = b('Bb7', '0:E6:5.2 6:E6 8:A5 10:A6 12:A5:3.3')
      const lift = b('Ab', '0:E4:3 4:E4:3 8:A6:2.5 12:E4 14:E6')
      const hook = b('Ebm7', '0:A6:2.7 4:A6 6:G8 8:A6:3 12:A4 14:A6')
      const lower = b('Bbm', '0:E6:3.2 4:E6 6:D8 8:E6:3.3 12:E4 14:E6')
      const rest = b('Ebm7', '0:A6:9.7')
      const verse = [...r(4, eb, bb), eb, tension, bb, ch(f, 'Fm7'), bmaj, tension]
      const pre = [b('Bbm', '0:E6:6 8:E1:5.9'), bmaj, bb, bmaj, lift, bb, bmaj, tension]
      const chorus = [hook, lower, bmaj, bb, bmaj, hook, f, gb, bb, eb, db, bmaj]
      s(1, 'Night pulse', 'pulse', [eb, bb, eb, bb])
      s(2, 'Verse 1', 'verse', verse)
      s(2, 'First build', 'lift', pre)
      s(3, 'Chorus 1', 'hook', chorus)
      s(3, 'Bass tag', 'pulse', [hook, lower, eb, bb])
      s(4, 'Verse 2', 'verse', [...r(2, eb, bb), ...r(2, hook, lower), ...verse.slice(8)])
      s(4, 'Second build', 'lift', pre)
      s(5, 'Chorus 2', 'hook', chorus)
      s(5, 'Keys break', 'space', [rest, b('Bbm', '0:E6:10'), bmaj, tension, rest, bb, db, tension])
      s(6, 'Final chorus', 'hook', [
        hook,
        lower,
        bmaj,
        bb,
        bmaj,
        hook,
        f,
        gb,
        lower,
        hook,
        db,
        bmaj,
      ])
      s(6, 'Afterglow', 'fade', [eb, b('Ebm7', '0:A6:12')])
      t(
        'Two roots',
        'muting',
        'Let each first note ring for more than a beat. Make the last two attacks much shorter, then change strings at fret 6.',
        0,
        0,
        2,
      )
      t(
        'The turnaround',
        'chromatic',
        'Isolate A frets 5, 6 and 5. Keep the first finger ready at 5 while another finger briefly adds the higher note.',
        1,
        8,
        2,
      )
      t(
        'Octave echo',
        'octave',
        'Use A fret 6 and G fret 8 for two E-flats. Move the same shape down one string for B-flat and keep the middle string quiet.',
        3,
        0,
        2,
      )
      t(
        'Dance pulse',
        'locking',
        'Listen for four equal kicks. Only some bass notes double a kick. Tap every kick with your foot while the higher notes land in between.',
        5,
        4,
        2,
      )
      t(
        'Long shadows',
        'sustain',
        'Count through the held notes while the keys take over. Release your finger pressure just before the next chord.',
        8,
        0,
        2,
      )
      t(
        'Moving bass',
        'fifth',
        'Start on low F underneath the B-flat minor chord. F is its fifth. Sing the root before you move on to G-flat.',
        9,
        6,
        2,
      )
      t(
        'Full song',
        'form',
        'Use the two quiet bars at the start of the keys break to reset your hand. Count all eight bars before the final chorus.',
        9,
        8,
        2,
      )
      break
    }
    case 'chihiro': {
      const [c, a] = core('Cmaj7', 'Am7')
      const e = b('Em7', '0:E0:5 6:E0 8:A2 10:D2 14:A2')
      const g = b('Gmaj7', '0:E3:5 6:E3 8:A5:2.6 12:E3 14:A2')
      const still = b('Em7', '0:E0:11.6')
      const air = [
        b('Cmaj7', '0:A3:12'),
        b('Am7', '0:A0:10'),
        still,
        b('Gmaj7', '0:E3:8.4 12:A2:3.2'),
      ]
      const answer = b('Cmaj7', '0:A3:3.2 4:A3 6:D2 8:E3 10:A3:3.4 14:A2')
      const lift = b('Am7', '0:A0:4.6 6:A0 8:D2 10:D5 12:D2 14:A0')
      const bridge = b('Em7', '0:E0:3 4:A2:2.7 8:D2:3.2 12:A2 14:E3')
      const turn = b('Gmaj7', '0:E3:3.2 4:A5:2.6 8:E3 10:A0 12:A2:2.8')
      const shape = [c, a, e, g],
        reply = [answer, lift, bridge, turn]
      const build = [c, lift, e, turn, answer, a, bridge, g]
      s(1, 'Doorway', 'pulse', shape)
      s(1, 'Verse 1', 'verse', [r(3, shape), reply])
      s(2, 'First refrain', 'hook', build)
      s(2, 'Second verse', 'verse', [shape, reply, shape, build.slice(4)])
      s(3, 'Floating break', 'space', [air, air])
      s(3, 'Refrain return', 'hook', [build, build])
      s(4, 'Bass response', 'pulse', [reply, shape])
      s(4, 'Long build', 'lift', [shape, build])
      s(5, 'Quiet bridge', 'space', [
        air,
        [...air.slice(0, 2), b('Em7', '0:E0:5.4 8:E0:5.4'), b('Gmaj7', '')],
      ])
      s(5, 'Keys rising', 'lift', [...air, build])
      s(6, 'Dance break', 'solo', [r(2, reply), build])
      s(6, 'Last refrain', 'hook', [build, reply])
      s(6, 'Distant keys', 'fade', [c, a, still])
      t(
        'First steps',
        'space',
        'Listen for each gap at the end of a phrase. On open A, use a plucking finger to end the sound without a second attack.',
        0,
        0,
        2,
      )
      t(
        'Low to high',
        'strings',
        'Start on the open E. Move through A fret 2 to D fret 2. Stop the two thicker strings as you climb.',
        2,
        2,
        2,
      )
      t(
        'Long notes',
        'sustain',
        'Hold each opening note until the keys ring out above it. Try making the release equally quiet on fretted C and open A.',
        4,
        0,
        2,
      )
      t(
        'Little replies',
        'phrasing',
        'Sing the C phrase and answer it with the A phrase. Give the rising E and G in the answer a little extra weight.',
        6,
        0,
        2,
      )
      t(
        'A bar of air',
        'pulse',
        'Play open E on 1 and 3, then count four beats of bass silence. Keep your hand ready at A fret 3 for the return.',
        8,
        6,
        2,
      )
      t(
        'Build and release',
        'dynamics',
        'Start each group of four bars gently. Save a little more strength for the high notes as the keyboard part rises.',
        10,
        2,
        2,
      )
      t(
        'Full song',
        'form',
        'Keep track of the four-bar cycle through the quiet middle. Listen for the bass response and let the final open E ring into the fade.',
        11,
        8,
        2,
      )
      break
    }
    case 'espresso': {
      const [turn, a] = core('Dm9 Em7', 'Am9')
      const soft = b('Dm9 Em7', '0:A5:4.8 6:E5 8:A7:4.6 14:E7')
      const rest = b('Am9', '0:E5:6 8:A7:2.6 12:E5:2.8')
      const push = b('Dm9 Em7', '0:A5:2.5 3:A5 6:E5 8:A7:2.5 11:A7 14:D5')
      const high = b('Am9', '0:E5:2.7 4:A7 6:D7 8:E5:2.6 11:E5 12:D5 14:D7')
      const sync = b('Dm9 Em7', '0:A5 3:A5 6:D7 7:A7:2.6 11:E7 12:A7 14:D5')
      const skip = b('Am9', '0:E5:2.7 4:E5 7:A7:2.5 10:D7 12:A3 14:A4')
      const fill = b('Am9', '0:E5:2.8 4:D7 6:D5 8:A7 10:A5 12:A3 13:A4 14:A5')
      const hook = [turn, a, turn, high, push, a, turn, fill]
      const verse = [soft, rest, turn, rest, soft, rest, push, skip]
      const pre = [sync, skip, push, high, sync, skip, turn, b('Am9', '0:E5:2 4:E5 6:D7 8:E5:2')]
      s(1, 'Guitar count-in', 'pulse', [b('Dm9 Em7', ''), b('Am9', ''), soft, rest])
      s(1, 'Opening chorus', 'hook', hook)
      s(2, 'Verse 1', 'verse', verse)
      s(2, 'Pre-chorus 1', 'lift', pre)
      s(3, 'Chorus 2', 'hook', [turn, high, turn, a, push, high, sync, fill])
      s(3, 'Guitar answer', 'solo', [turn, a, push, skip])
      s(4, 'Verse 2', 'verse', [soft, skip, turn, rest, sync, skip, push, fill])
      s(4, 'Pre-chorus 2', 'lift', pre)
      s(5, 'Chorus 3', 'hook', hook)
      s(6, 'Last chorus', 'hook', [turn, high, sync, skip, turn, a, push, fill])
      s(6, 'Last call', 'fade', [turn, a, soft, rest])
      t(
        'Into the pocket',
        'offbeat',
        'Keep your foot on beat 4 while the G lands on its last sixteenth. Loop just the join into the low A until it feels easy.',
        1,
        0,
        2,
      )
      t(
        'A slower answer',
        'changes',
        'Play D on beat 1 and E on beat 3 of the first bar. Play A, E and A under the short guitar strokes in the second bar.',
        2,
        0,
        2,
      )
      t(
        'Octave lift',
        'octave',
        'Find the A at E fret 5 and D fret 7. Touch the A string with a spare finger so it stays silent on the jump.',
        4,
        0,
        2,
      )
      t(
        'A little early',
        'anticipation',
        'Start the E on the “a” of beat 2. Let it ring across beat 3 while the chord catches up. Keep your foot exactly on the beat.',
        6,
        4,
        2,
      )
      t(
        'Descending fill',
        'fill',
        'Play the falling A, G, E and D first. Add the fast C, C-sharp and D at the end only when you can land the next beat 1 cleanly.',
        8,
        6,
        2,
      )
      t(
        'Short and long',
        'gate',
        'Play each short note like a syllable. Keep the long notes full while you listen for the guitar strokes in the empty spaces.',
        9,
        2,
        2,
      )
      t(
        'Full song',
        'form',
        'Enter after the two-bar guitar opening. Follow the four-bar guitar answer into verse 2 and count both choruses at the end.',
        9,
        6,
        2,
      )
      break
    }
    case 'i-just-might': {
      const [f, g] = core('F', 'Gm7')
      const low = b('F', '0:E1:3.2 4:E1 6:A3 8:E1:2.8 12:E1 14:E2')
      const reply = b('Gm7', '0:E3:3.2 4:E3 6:A5 8:D3:2.6 12:A5 14:E3')
      const climb = b('Gm7 Abm7', '0:E3:2.6 4:A1 6:D0 8:E4:2.7 12:A2 14:D1')
      const am = b('Am7', '0:E5:2.7 3:E5 6:A7 8:D5 10:A7 12:A3 14:E5')
      const bb = b('Bbmaj7', '0:E6:3.1 4:A5 6:A8 8:D7:3.1 12:A8 14:E6')
      const pedal = b('Gm7', '0:A3:3 4:A3 6:D3 8:A3:3 12:A1 14:A0')
      const fill = b('Gm7', '0:E3:2.8 4:A5 6:D3 8:D5 10:D3 12:A5 13:A3 14:A1 15:A0')
      const drop = b('Gm7', '0:E3:3 4:A5 6:D3 8:E3:2.6')
      const verse = [f, g, low, g, f, reply, low, fill]
      const pre = [low, reply, f, g, low, g, f, drop]
      const chorus = [climb, am, g, am, reply, am, bb, pedal]
      s(1, 'Opening horns', 'pulse', [f, g, low, reply])
      s(2, 'Verse 1', 'verse', verse)
      s(2, 'First build', 'lift', pre)
      s(3, 'Chorus 1', 'hook', chorus)
      s(3, 'Horn tag', 'pulse', [f, g, low, fill])
      s(4, 'Verse 2', 'verse', [low, g, f, reply, f, g, low, fill])
      s(4, 'Second build', 'lift', pre)
      s(4, 'Chorus 2', 'hook', chorus)
      s(4, 'Second tag', 'pulse', [f, g, f, drop])
      s(5, 'Bridge', 'space', [r(3, am, reply), bb, pedal])
      s(5, 'Horn exchange', 'solo', [am, g, bb, fill])
      s(6, 'Final chorus', 'hook', chorus)
      s(6, 'Dance vamp', 'solo', [f, reply, low, g, f, g, low, fill])
      s(6, 'Fade', 'fade', [f, g, low, reply])
      t(
        'The bright sixth',
        'sixth',
        'Play low F, C and open D slowly. Compare stopping on C with going up to D. The higher note adds a brighter color.',
        0,
        0,
        2,
      )
      t(
        'Quick pickup',
        'chromatic',
        'Use E frets 1, 2 and 3 across the bar line. The middle note passes quickly so G can land firmly on beat 1.',
        1,
        2,
        2,
      )
      t(
        'Three roots',
        'transpose',
        'Move from G to A-flat and then A without changing the shape of your hand. Sing each new low note before plucking it.',
        3,
        0,
        2,
      )
      t(
        'Small fills',
        'fill',
        'Hear the short run from D down to open A as four equal sixteenths. Land on the next low F without a pause.',
        5,
        6,
        2,
      )
      t(
        'Bass under brass',
        'pedal',
        'Listen for C on A fret 3 repeating underneath G minor. Keep it even while the horn part moves above you.',
        9,
        6,
        2,
      )
      t(
        'Band answers',
        'backbeat',
        'Count the backbeat through each short horn reply. Keep your low notes as steady during the fills as during the verse.',
        12,
        0,
        2,
      )
      t(
        'Full song',
        'form',
        'Follow the horn tags at the ends of both choruses. Use the quieter bridge to reset before the last dance vamp.',
        11,
        4,
        2,
      )
      break
    }
    case 'husband': {
      const [bb, db] = core('Bbm', 'Db')
      const eb = b('Eb', '0:A6:3.1 4:A6 6:D5 8:D8:2.4 12:A6 14:D5')
      const tag = b('Eb', '0:A6:2.6 3:A6 6:E6 8:A6:3.2 12:D5 14:D6')
      const v = b('Bbm', '0:E6:4.8 6:E6 8:A8:3 12:E6 14:A3')
      const a = b('Db', '0:A4:4.8 6:A4 8:D6:2.9 12:A4 14:A5')
      const h = b('Eb', '0:A6:4.6 6:A6 8:D5:2.8 12:A6 14:A8')
      const cut = b('Eb', '0:A6:1.4 4:A6:1.4 8:A6:1.4')
      const fall = [
        b('Bbm', '0:E6:6 8:E6:6'),
        b('F', '0:E5:6 8:E5:3 12:A3:3'),
        b('Db', '0:E4:6 8:E4:6'),
        b('Eb', '0:E3:6 8:E3:3 12:A1:3'),
      ]
      const upturn = [
        b('Ebm', '0:A6:5.4 6:E6 8:A6:5.4 14:A7'),
        b('Fm', '0:A8:5.4 6:E8 8:A8:5.4 14:A7'),
        b('Gb', '0:E2:3 4:A4:2.7 8:E2:6.4'),
        b('F', '0:E5:2.8 4:E5 6:A3 8:E5:2.8'),
      ]
      const hook = [bb, db, eb, tag, bb, db, eb, cut]
      const verse = [v, a, h, tag, v, a, h, cut, bb, db, h, tag]
      s(1, 'Horn pickup', 'pulse', [b('Bbm', ''), b('Eb', '')])
      s(1, 'Opening chorus', 'hook', hook)
      s(2, 'Verse 1', 'verse', verse)
      s(2, 'Second chorus', 'hook', hook)
      s(3, 'Brass reply', 'solo', [bb, db, eb, tag])
      s(3, 'Verse 2', 'verse', [v, a, eb, tag, bb, db, h, tag, v, a, h, cut])
      s(4, 'Third chorus', 'hook', hook)
      s(4, 'Stop and answer', 'space', [v, a, eb, cut])
      s(5, 'Descending bridge', 'lift', [fall, upturn])
      s(5, 'Bridge echo', 'space', fall)
      s(6, 'Chorus return', 'hook', hook)
      s(6, 'Horn feature', 'solo', [bb, db, eb, tag, v, a, eb, tag])
      s(6, 'Last refrain', 'hook', hook)
      s(6, 'Band stop', 'stop', [tag, b('Bbm', '0:E6:3.6')])
      t(
        'Short hits',
        'gate',
        'Copy the ends of the brass notes. Stop each high B-flat with the same hand that plucked it and listen for a clean gap.',
        1,
        0,
        2,
      )
      t(
        'Three chords',
        'changes',
        'Track low B-flat, D-flat and E-flat. Count a full two bars of E-flat before you repeat the four-bar cycle.',
        2,
        0,
        4,
      )
      t(
        'Horn replies',
        'sync',
        'Listen for the guitar and horns between beats. Play the E-flat on the “a” of 1 in the second bar without chasing the snare.',
        4,
        2,
        2,
      )
      t(
        'Stop together',
        'space',
        'Leave beat 4 of the stop bar completely empty. Count the missing beat out loud before the first note of the bridge.',
        7,
        2,
        2,
      )
      t(
        'Down the stairs',
        'inversion',
        'Walk down E frets 6, 5, 4 and 3 over four bars. Play the first note of each bar alone to hear the line under the chords.',
        8,
        0,
        4,
      )
      t(
        'Last replies',
        'dynamics',
        'Listen for the contrast between verse-length notes and the brass hits. Try matching the volume of the horns without rushing the tag.',
        11,
        2,
        2,
      )
      t(
        'Full song',
        'form',
        'Listen for the descending bridge after the stop. Save a firm attack for the last low B-flat and release with the band.',
        12,
        4,
        2,
      )
      break
    }
    case 'maneskin': {
      const [riff, slide] = core('C#m', 'C#m B')
      const a = b('A', '0:E5:3.2 4:E5 6:E5 8:A7 10:A7 12:E5 14:A7')
      const ab = b('G#m', '0:E4:3.2 4:E4 6:E4 8:A6:3 12:E4 14:A6')
      const fs = b('F#m', '0:E2:3.1 4:E2 6:E2 8:A4:3 12:E2 14:A4')
      const e = b('E', '0:E0:3.3 4:E0 6:E0 8:E4:2.9 12:E0 14:E0')
      const rise = b('B', '0:A2:2.9 4:A2 6:A2 8:A6:2.9 12:A2 14:A3')
      const pedal = b('A', '0:A4 2:A4 4:A4 6:A4 8:A7 10:A4 12:A4 14:A4')
      const stop = b('C#m', '0:A4:1.6 4:A4:1.6 8:A4:1.6')
      const held = b('C#m', '0:A4:8.5 12:A7 14:A4')
      const tag = b('C#m', '0:A4 2:A4 4:A7 6:A4 8:A2 10:A4 12:A7 14:A4')
      const hook = [riff, slide, a, ab, fs, ab, riff, tag]
      const verse = [riff, held, e, rise, riff, pedal, a, ab]
      const hit = [held, stop, held, stop, fs, ab, a, rise]
      s(1, 'Bare riff', 'pulse', [riff, slide, riff, slide])
      s(1, 'Opening refrain', 'hook', hook)
      s(2, 'Verse 1', 'verse', verse)
      s(2, 'Verse answer', 'verse', [riff, tag, e, rise, riff, pedal, fs, ab])
      s(3, 'First build', 'lift', hit)
      s(3, 'Chorus', 'hook', hook)
      s(4, 'Verse 2', 'verse', verse)
      s(4, 'Power chords', 'lift', [riff, pedal, riff, pedal, a, fs, ab, stop])
      s(5, 'Drum break', 'space', [r(2, held, stop)])
      s(5, 'Guitar feature', 'solo', [riff, tag, a, ab, fs, ab, slide, tag])
      s(6, 'Last build', 'lift', hit)
      s(6, 'Final refrain', 'hook', hook)
      s(6, 'Double-time tag', 'stop', [tag, tag, a, ab, fs, ab, tag, b('C#m', '0:A4:3.1')])
      t(
        'Play the hook',
        'slide',
        'Slide up three frets on A. Listen for the attack on the high E and return to C-sharp before the longer low B.',
        0,
        0,
        2,
      )
      t(
        'Open E shift',
        'position',
        'Let the first open E ring while your fretting hand gets ready for fret 4. Silence E before playing the B on A fret 2.',
        2,
        2,
        2,
      )
      t(
        'Hit and wait',
        'space',
        'The first bar has a held note. The next has three short attacks. End the third one in time to hear a full silent fourth beat.',
        4,
        0,
        2,
      )
      t(
        'Changing chords',
        'pedal',
        'Listen to the A guitar chord over the repeated C-sharps. Keep that same C-sharp steady while the harmony changes around you.',
        7,
        0,
        2,
      )
      t(
        'Guitar feature',
        'fifth',
        'Use E frets 5 and 4 for the low roots. Jump to the next string two frets higher for each fifth. Keep the guitar solo in your ear.',
        9,
        2,
        2,
      )
      t(
        'Fast ending',
        'alternate',
        'Play the A string with alternating strokes. Start on your usual finger, then practice starting on the other one at half speed.',
        12,
        0,
        2,
      )
      t(
        'Full song',
        'form',
        'Mark the four bars of drum break in your count. Keep the pulse through the guitar feature and stop on the last C-sharp together.',
        11,
        6,
        2,
      )
      break
    }
    case 'the-less-i-know': {
      const [slide, e] = core('C#m B', 'E')
      const turn = b('C#m B', '0:A4:3 4:A4 6:A2 8:A4 10:A2 12:E4 14:E7')
      const answer = b('E G#m', '0:A7:3 4:D9 6:G9 8:E4:3.1 12:A6 14:A4')
      const low = b('E', '0:E0:6 8:E0:2.9 12:A2 14:D2')
      const bline = b('E', '0:A2:6.2 8:D2:3.1 12:A2:3')
      const hold = b('C#m', '0:A4:6.1 8:A4:3.1 12:D6:2.9')
      const d = b('D', '0:A5:5.4 6:A5 8:D7:3 12:A5 14:A4')
      const high = b('E', '0:A7:2.5 4:D9 6:G9 8:D9:2.8 12:G8 14:G9')
      const move = b('G#m', '0:E4:3.3 4:E4 6:A6 8:D6:3.2 12:A6 14:E7')
      const bridge = b('B', '0:A2:5.1 6:A2 8:A6:3.4 12:A4 14:A2')
      const loop = [slide, e, turn, answer]
      const verse = [...loop, slide, answer, turn, e]
      const chorus = [low, bline, low, bline, low, hold, d, d, high, bline, hold, d]
      s(1, 'Bass hook', 'pulse', loop)
      s(1, 'Band entry', 'hook', [slide, answer, turn, e])
      s(2, 'Verse 1', 'verse', [verse, loop])
      s(2, 'First turn', 'lift', [high, move, slide, e, high, move])
      s(3, 'Chorus 1', 'hook', chorus)
      s(3, 'Hook return', 'pulse', loop)
      s(4, 'Verse 2', 'verse', [...verse, turn, e, slide, answer])
      s(4, 'Second turn', 'lift', [high, move, turn, e])
      s(5, 'Chorus 2', 'hook', chorus)
      s(5, 'Quiet reply', 'space', [hold, d, low, bridge])
      s(6, 'Guitar and keys', 'solo', [loop, verse])
      s(6, 'Last question', 'hook', [
        low,
        hold,
        d,
        bridge,
        high,
        hold,
        d,
        bridge,
        slide,
        e,
        turn,
        answer,
      ])
      s(6, 'Winding down', 'fade', [loop, slide, e, turn, low])
      t(
        'Up the neck',
        'slide',
        'Keep light contact as you travel from A fret 4 to 7. Play the destination alone first and match that pitch at the end of each slide.',
        0,
        0,
        2,
      )
      t(
        'Two endings',
        'phrasing',
        'Hum the two E answers in this section. The second drops to G-sharp instead of staying high. Hear the change before you fret it.',
        2,
        2,
        2,
      )
      t(
        'A new floor',
        'inversion',
        'Listen to the E chord stay in place. Play an open E in the first bar, then let B at A fret 2 become the low note of the second.',
        4,
        0,
        2,
      )
      t(
        'Higher register',
        'strings',
        'Move to G fret 9 for high E, then fret 8 for D-sharp. Stop the ringing G string with your fretting hand when you return to B.',
        6,
        0,
        2,
      )
      t(
        'Long reply',
        'sustain',
        'Give the low C-sharp a full beat and a half. Keep that length as you move up a fret for the D chord.',
        9,
        0,
        2,
      )
      t(
        'Shape the ending',
        'dynamics',
        'Play the high response a little more firmly than the low notes. Hold the pulse as the band gets quieter.',
        11,
        4,
        2,
      )
      t(
        'Full song',
        'form',
        'Listen for the open E when the chorus arrives. Count the short quiet reply and move back to the slide shape before the guitar feature.',
        10,
        2,
        2,
      )
      break
    }
    case 'dont-start-now': {
      const [e, bm] = core('Em7', 'Bm7')
      const g = b('G', '0:E3:2.3 3:E3 4:D5 6:E3 8:A5 10:D5 12:E3 14:A5')
      const tag = b('D A', '0:A5:2.3 3:A5 4:G7 6:A5 8:E5:2.7 12:A7 14:D5')
      const ease = b('Em7', '0:A7:5.3 6:D9 8:G9:3.1 12:A7:2.7')
      const low = b('Bm7', '0:E7:3.2 4:E7 6:A9 8:D7:2.8 12:E7 14:E5')
      const d = b('D', '0:A5:3.2 4:D7:2.8 8:G7:3.4 12:D7 14:D4')
      const link = b('Em7 F#m7', '0:E0:2.8 4:A2 6:D2 8:E2:2.8 12:A4 14:D4')
      const top = b('Gmaj7', '0:E3:3.4 4:A2 6:A5 8:D4:3.4 12:D5 14:D4')
      const walking = b('D A', '0:A5 2:A4 4:A2 6:A0 8:E5 10:E7 12:A4 14:A5')
      const lift = [low, d, link, top, low, d, link, b('Gmaj7', '0:E3:2.9 4:A5 6:D5 8:E3:1.4')]
      const hook = [e, bm, g, tag, e, bm, g, walking]
      const verse = [e, bm, g, tag, e, low, g, tag, e, bm, g, tag, e, low, g, walking]
      s(1, 'Piano entrance', 'pulse', [b('Em7', ''), b('Bm7', '')])
      s(1, 'Verse 1', 'verse', verse)
      s(2, 'First lift', 'lift', lift)
      s(2, 'Chorus 1', 'hook', hook)
      s(3, 'Verse 2', 'verse', [...verse.slice(0, 4), ease, low, g, tag, e, bm, g, walking])
      s(4, 'Second lift', 'lift', lift)
      s(4, 'Chorus 2', 'hook', hook)
      s(4, 'String reply', 'solo', [e, bm, g, tag])
      s(5, 'Breakdown', 'space', [ease, low, g, tag, ease, low, g, walking])
      s(5, 'Return build', 'lift', lift)
      s(6, 'Last chorus', 'hook', hook)
      s(6, 'Disco tag', 'fade', [e, bm, g, tag])
      t(
        'Low and high',
        'octave',
        'Play the two low roots first. Add the octaves on A and G, then E and D. Leave the string between each pair silent.',
        1,
        0,
        2,
      )
      t(
        'Stepping up',
        'changes',
        'Play the low E, F-sharp and G on the thick string. The first two share a bar. Let the G chord last for the entire second bar.',
        2,
        2,
        2,
      )
      t(
        'Four to the floor',
        'locking',
        'Tap every quarter note as you play the octave figure. Let the foot lead, especially through the sixteenth before beat 2.',
        4,
        0,
        2,
      )
      t(
        'Walking turn',
        'passing',
        'Play D, C-sharp, B and open A as even eighths. Move to E fret 5 for the next A to prepare the upward answer.',
        6,
        6,
        2,
      )
      t(
        'Less motion',
        'gate',
        'Compare the longer low E to the short notes of the chorus. Keep counting the same sixteenths through the longer sounds.',
        8,
        0,
        2,
      )
      t(
        'Two-bar refill',
        'sixteenths',
        'Count the last sixteenth of beat 1 out loud. Keep the other notes short so that quick repeat stays clear at full speed.',
        10,
        4,
        2,
      )
      t(
        'Full song',
        'form',
        'Use the rising E, F-sharp and G to hear the chorus approaching. Keep the same pulse when the strings answer the second chorus.',
        10,
        6,
        2,
      )
      break
    }
    case 'dark-necessities': {
      const [c, down] = core('Cm', 'Bb Ab')
      const intro = b('Ab', '0:E4:2.7 4:A6 6:D6 8:E4:2.7 12:A6 14:D6')
      const f = b('Fm', '0:E1:2.7 4:A3 6:D3 8:E1:2.7 12:A3 14:D3')
      const high = b('Cm', '0:A3:2.7 4:D5 6:G5 8:A3:2.7 12:D5 14:G5')
      const bb = b('Bb', '0:E6:2.7 4:A8 6:D8 8:E6:2.7 12:A8 14:D8')
      const ab = b(
        'Ab',
        '0:E4:1.5:slap 3:D6:1:pop 6:E4:1.3:slap 8:E4:1.5:slap 11:D6:1:pop 14:E4:1.3:slap',
      )
      const slapF = b(
        'Fm',
        '0:E1:1.5:slap 3:D3:1:pop 6:E1:1.3:slap 8:E1:1.5:slap 11:D3:1:pop 14:E1:1.3:slap',
      )
      const tag = b(
        'Cm',
        '0:A3:1.3:slap 3:G5:1:pop 6:A3:1.3:slap 8:D3 9:D5:1:hammer 10:G3 12:G5:1.8:pop 14:A3',
      )
      const open = b('Ab', '0:E4:5.6 6:A6 8:D6:3.2 12:A6 14:E4')
      const openF = b('Fm', '0:E1:5.4 6:A3 8:D3:3.2 12:A3 14:E1')
      const openC = b('Cm', '0:A3:5.3 6:D5 8:G5:3.2 12:D5 14:A3')
      const openB = b('Bb', '0:E6:5.3 6:A8 8:D8:2.9 12:E6 14:E3')
      const eb = b('Eb', '0:A6:6.2 8:D8:3.1 12:A6:2.8')
      const climb = b('Fm', '0:E1:3.2 4:E3 6:E4 8:A1 10:A3 12:D3:2.7')
      const warm = [intro, f, high, bb],
        slap = [c, down, ab, slapF]
      const hook = [open, openF, openC, openB, open, openF, openC, climb]
      const verse = [...slap, c, down, ab, tag]
      const bridge = [eb, openB, open, openF, eb, openB, openC, climb]
      s(1, 'Piano and bass', 'pulse', [r(2, warm)])
      s(1, 'Slap entrance', 'pulse', verse)
      s(2, 'Verse 1', 'verse', [r(2, verse)])
      s(2, 'Chorus 1', 'hook', hook)
      s(3, 'Thumb return', 'pulse', slap)
      s(3, 'Verse 2', 'verse', [...verse, tag, down, ab, slapF])
      s(4, 'Chorus 2', 'hook', hook)
      s(4, 'Piano bridge', 'space', bridge)
      s(5, 'Building back', 'lift', [warm, slap])
      s(5, 'Last chorus', 'hook', hook)
      s(6, 'Guitar solo', 'solo', [hook, bridge])
      s(6, 'Bass and piano', 'fade', [r(2, warm), open, openF, openC, openB])
      t(
        'Thumb and pop',
        'slap',
        'Start the first slap on A fret 3 and pop G fret 5. Keep your touch light and mute the D string between them.',
        1,
        0,
        2,
      )
      t(
        'Leave space',
        'ghost',
        'Play the written pitches alone. Then try a quiet muted stroke in one gap between the low thumb strokes. Keep it softer than the high pops.',
        2,
        2,
        2,
      )
      t(
        'Quick ornament',
        'legato',
        'Hammer D fret 3 up to 5 with a single pluck. Let the high C answer it and mute the G string as you return to the low notes.',
        5,
        8,
        2,
      )
      t(
        'Piano contrast',
        'sustain',
        'Put the thumb technique aside for this part. Let the first E-flat last beyond beat 2 while the piano fills the space.',
        7,
        0,
        2,
      )
      t(
        'Return to slap',
        'dynamics',
        'Move from the round fingerstyle sound to the short thumb strokes. Match the volume of the first slap to the preceding notes.',
        8,
        4,
        2,
      )
      t(
        'Under the solo',
        'fifth',
        'Find the root, fifth and octave on each chord. Use lighter attacks under the guitar until the last climbing fill.',
        10,
        0,
        2,
      )
      t(
        'Full song',
        'form',
        'Count the two opening four-bar patterns before the thumb enters. Follow the piano in the bridge and keep playing under the guitar solo.',
        10,
        6,
        2,
      )
      break
    }
    case 'them-changes': {
      const [bmaj, chrom] = core('Bmaj7', 'Gm7 Abm7')
      const f = b('Fm7', '0:E1:1.7 2:E4 4:A3 6:D1:3.6 10:A3 12:E4')
      const eb = b('Ebm9', '0:A6:3.1 4:D4 6:D8 8:G6:3.3 12:D8 14:D4')
      const lowB = b('Bmaj7', '0:E7:3 4:E7 6:A9 8:D8:2.6 11:D9 14:A9')
      const lowG = b('Gm7 Abm7', '0:E3:2.9 4:D3 6:A5 8:E4:3.2 12:D4 14:A6')
      const lowF = b('Fm7', '0:E1:2.9 4:A3 6:D1 8:E1:3 12:E4 14:A3')
      const rest = b('Ebm9', '0:A6:7.1 8:E6:2.8 12:A4:2.7')
      const gb = b('Gbmaj7', '0:E2:2.8 4:A1 6:A4 8:D3:3.1 12:A4 14:A1')
      const bb = b('Bb7', '0:E6:3.2 4:A5 6:A8 8:D6:2.7 11:D8 12:D6 14:A8')
      const fill = b('Ebm9', '0:A6:2.8 4:D4 6:D6 7:D8:1:hammer 8:G6:2.9 12:D8 13:D6 14:D4 15:A6')
      const main = [bmaj, chrom, f, eb],
        low = [lowB, lowG, lowF, rest]
      const bridge = [gb, bmaj, bb, eb, gb, lowB, bb, fill]
      s(1, 'Drum loop', 'pulse', [r(2, b('Bmaj7', ''))])
      s(1, 'Bass entrance', 'pulse', main)
      s(2, 'First verse', 'verse', [low, main])
      s(2, 'First answer', 'hook', [lowB, chrom, f, fill])
      s(3, 'Second verse', 'verse', [main, low])
      s(3, 'Second answer', 'hook', [bmaj, lowG, lowF, eb])
      s(4, 'Chord break', 'space', bridge)
      s(4, 'Short reply', 'lift', low)
      s(5, 'Upper melody', 'solo', [main, lowB, chrom, f, fill])
      s(6, 'Final vamp', 'hook', [main, low, bmaj, chrom, f, fill])
      s(6, 'Release', 'fade', [gb, eb])
      t(
        'Color tones',
        'majorSeven',
        'Sing the high A-sharp in the first bar. Compare it to B one fret higher. Listen for the half step from the major seventh to the octave.',
        1,
        0,
        2,
      )
      t(
        'Two layers',
        'phrasing',
        'Play the first low attacks alone, then bring back the high answers. Make the upper notes shorter to separate the two sounds.',
        2,
        0,
        2,
      )
      t(
        'Move one fret',
        'transpose',
        'Play the G minor seventh shape, then shift it up a single fret. Keep your hand loose as the shape travels to A-flat.',
        4,
        0,
        2,
      )
      t(
        'Hear the seventh',
        'seventh',
        'Listen to the A-flat in the B-flat dominant seventh chord. Hum it, then play the E-flat root that follows in the next bar.',
        6,
        2,
        2,
      )
      t(
        'Top-line fill',
        'legato',
        'Hammer from D fret 6 to 8. Ease back through frets 8, 6 and 4 on beat 4 before dropping onto A fret 6.',
        8,
        6,
        2,
      )
      t(
        'Layer the groove',
        'sync',
        'Put the short low G and A-flat notes against the kick. Sing the other line in the gaps while you keep playing the roots.',
        9,
        4,
        2,
      )
      t(
        'Full song',
        'form',
        'Count two bars of drums before the first B. Use the change to G-flat as a cue for the chord break and again at the end.',
        9,
        10,
        2,
      )
      break
    }
    case 'dean-town': {
      const motor = core('F#m7')[0]
      const cs = up(motor, 7, 'C#m7', 4)
      const e = up(motor, 10, 'E7', 7)
      const lowB = up(motor, 5, 'B7', 2)
      const pedal = [motor, motor, cs, cs, e, e, lowB, lowB]
      const head = b('F#m7', '0:E2 2:E2 3:E5 4:A2:1.6 6:A4 7:D2 8:D4:2.6 11:D2 12:A4 14:A2')
      const tail = b('F#m7', '0:E5:2.6 3:E2 4:E5 6:A2 8:A4:2.7 11:A2 12:E5 14:E2 15:E4')
      const answer = b('C#m7', '0:A4:2.5 3:A4 4:D2 5:D4 6:D6 8:G4:2.6 11:D6 12:D4 14:D2')
      const turn = b('C#m7', '0:A4 2:D2 3:D4 4:D6:2.8 7:D4 8:D2 10:A4 12:A2 13:A4 14:D2')
      const lift = b('E7', '0:E0:1.5 2:E4 4:A2 6:D0 7:D2 8:D4:2.5 11:D2 12:D0 14:A2')
      const fall = b('E7', '0:D2:2.7 3:D0 4:A2 5:A0 6:E4 8:E0 10:E4 12:A2 14:D0')
      const home = b('B7', '0:A2 2:A2 3:A4 4:A6 6:D4 8:D7:2.5 11:D4 12:A6 14:A4')
      const loop = b('B7', '0:A2:2.5 3:A2 4:A4 6:A6 8:D4 10:A6 12:A4 13:A2 14:E5 15:E4')
      const top = b('F#m7', '0:D4:2.7 3:G2 4:G4 6:G6 8:G9:2.8 11:G6 12:G4 14:G2')
      const reach = b('C#m7', '0:A4 2:D6 4:G6:2.7 7:G4 8:D6 9:D4 10:D2 12:A4:3.2')
      const peak = b('E7', '0:A7 2:A11 4:D9 6:G7 8:G9:2.7 11:G7 12:D9 14:A11')
      const rest = b('B7', '0:A2:3 4:D4 6:D7 8:A2:2.5')
      const theme = [head, tail, answer, turn, lift, fall, home, loop]
      const upper = [top, tail, reach, turn, peak, fall, home, rest]
      const breaks = [motor, tail, cs, turn, e, fall, lowB, loop]
      s(1, 'Even sixteenths', 'pulse', pedal)
      s(1, 'Band entrance', 'verse', pedal)
      s(2, 'First melody', 'hook', theme)
      s(2, 'Melody echo', 'hook', theme)
      s(3, 'Riff and answer', 'verse', breaks)
      s(3, 'Upper phrase', 'lift', upper)
      s(4, 'Keys feature', 'solo', pedal)
      s(4, 'Bass return', 'pulse', breaks)
      s(5, 'High melody', 'hook', upper)
      s(5, 'Low melody', 'verse', theme)
      s(6, 'Last climb', 'lift', upper)
      s(6, 'Final statement', 'hook', theme)
      s(6, 'Last hit', 'stop', [b('F#m7', '0:E2:4')])
      t(
        'Even sixteenths',
        'sixteenths',
        'Hold F-sharp at E fret 2. Start with one beat of four notes and a breath, then add a second beat. Keep alternating fingers through the join.',
        0,
        0,
        1,
      )
      t(
        'Melody entrance',
        'phrasing',
        'Sing the first two beats. On beat 3, let F-sharp on D fret 4 ring until just before the “a”, then walk back down.',
        2,
        0,
        1,
      )
      t(
        'Short replies',
        'fill',
        'Play C-sharp on A fret 4. Climb through D frets 2, 4 and 6 and give the top note room to ring. Practice the last three notes as a separate ending.',
        4,
        3,
        1,
      )
      t(
        'Hold the pulse',
        'stamina',
        'The keys get the melody here. Keep the repeated B at A fret 2 light. Check your wrist between groups of four.',
        6,
        6,
        1,
      )
      t(
        'Move up high',
        'scale',
        'Play the high F-sharp, A, B and C-sharp with a relaxed wrist. Move the whole hand up the G string for E at fret 9.',
        8,
        0,
        1,
      )
      t(
        'Turn the corner',
        'alternate',
        'Try the last four quick descending notes with no extra force. Land on the low F-sharp of the last hit in time.',
        11,
        7,
        1,
      )
      t(
        'Full song',
        'form',
        'Count two bars on each chord in the opening eight-bar cycle. Keep tracking that cycle when the melody takes over. Finish on the single low note.',
        11,
        0,
        1,
      )
      break
    }
    default:
      throw new Error('No chapter for ' + song.id)
  }
  return finish()
}
