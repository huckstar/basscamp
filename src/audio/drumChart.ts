import type { Bar, Chapter } from '../chapters/score'
import type { Hit, Pad } from './parts'

// Sixteenths within a bar. The original chapter clock also covers the
// shuffle, odd meters, half-time breaks and tempo changes.
export function drumChart(c: Chapter, bar: Bar): Hit[] {
  const { id } = c.song
  const { kit, texture, index, meter } = bar
  const section = c.sections[bar.section]
  const i = index - section.first
  const first = i === 0
  const last = i === section.count - 1
  const end = meter * 4
  const lift = ['lift', 'hook', 'solo'].includes(texture)
  const soft = texture === 'space' || (texture === 'pulse' && index < 2)
  const disco = kit === 'disco'
  const funk = kit === 'funk'
  const swing = kit === 'swing'
  const off = swing ? 2.66 : 2
  const hits: Hit[] = []
  const add = (pad: Pad, at: number, strength = 1) => {
    if (at >= 0 && at < end) hits.push({ at, pad, strength })
  }
  const ending = index === c.bars.length - 1 && texture === 'stop'
  const single = id === 'feelgood' && bar.notes.length === 1
  if (id === 'stop' && texture === 'stop') return hits // melodic cue for the unaccompanied ending
  if (ending || single) {
    add('kick', 0)
    add('snare', 0, 0.8)
    if (ending) add('crash', 0, 0.9)
    else if (texture !== 'space') {
      add('softHat', 8, 0.5)
      add('softHat', 12, 0.52)
    }
    return hits
  }
  if (id === 'money' && index < 2) {
    // A seven-beat percussion count before the bass comes in.
    for (const t of [0, 4, 8, 12, 16, 20, 24]) {
      add(t === 0 || t === 12 ? 'rim' : t % 8 ? 'hat' : 'ghost', t, t % 12 ? 0.68 : 0.94)
      if (t === 4 || t === 20) add('softHat', t + off)
    }
    return hits
  }
  const halfTime = id === 'apt' && section.name === 'Half-time bridge'
  const heavy = kit === 'driving' || id === 'army' || id === 'sunshine'
  const thin = id === 'stop' && texture === 'pulse' && i < 4
  const reggae = id === 'stop' && texture === 'space'
  const toms = id === 'together' && texture === 'pulse'
  const cymbal = (lift && (swing || heavy || id === 'together')) || (id === 'money' && !soft)
  const build = id === 'army' && texture === 'lift'
  const saxBreak = id === 'feelgood' && texture === 'space'
  const accent = first && !soft && (lift || index > 0)
  const fill =
    !thin && !saxBreak && !ending && ((last && texture !== 'fade') || (lift && i % 8 === 7))
  if (accent) add('crash', 0, heavy ? 0.89 : 0.65)
  for (let beat = 0; beat < meter; beat++) {
    const t = beat * 4
    if (saxBreak || thin) {
      add('softHat', t, thin ? 0.43 : 0.56)
      continue
    }
    if (fill && t === end - 4) continue
    if (!accent || beat > 0)
      add(cymbal ? 'ride' : 'hat', t, (beat % 2 ? 0.72 : 0.85) * (soft ? 0.82 : 1))
    const open = disco && (beat === 3 || (lift && beat % 2 === 1))
    const loose = (heavy && lift && beat % 2 === 0) || (funk && (beat + i) % 4 === 3)
    if (!toms && !build)
      add(open ? 'open' : loose ? 'loose' : 'softHat', t + off, disco ? 0.94 : 0.67)
    if (funk || id === 'times') {
      if (beat === (i % 2 ? 2 : 1) || id === 'super') add('softHat', t + 1, 0.31)
      if ((i + beat) % 3 === 0 || id === 'super') add('softHat', t + 3, 0.43)
    }
    const backbeat = halfTime
      ? beat === 2
      : swing
        ? (meter === 7 ? [1, 4, 6] : [1, 3]).includes(beat)
        : beat % 2 === 1
    if (reggae && beat === 2) add('rim', t)
    else if (!reggae && (backbeat || build)) {
      const pad = toms
        ? 'midTom'
        : soft && !disco
          ? 'lightSnare'
          : heavy || (lift && id === 'stop')
            ? 'snare'
            : id === 'feelgood' || id === 'funky' || disco
              ? 'rimshot'
              : 'lightSnare'
      add(pad, t, (lift || disco ? 0.94 : 0.82) * (build && !backbeat ? 0.8 : 1))
    }
  }
  if (thin || saxBreak) return hits
  let kicks: number[]
  switch (id) {
    case 'money':
      kicks = meter === 7 ? [0, 8, 12, 20] : [0, 8, 10]
      break
    case 'apt':
      kicks = halfTime ? [0, 6, 14] : lift ? [0, 2, 6, 8, 12, 14] : [0, 6, 8, 14]
      break
    case 'chihiro':
      kicks = soft ? [0, 8] : lift ? [0, 4, 8, 12] : [0, 6, 10, 14]
      break
    case 'i-just-might':
      kicks = lift ? [0, 3, 6, 8, 12, 14] : [0, 3, 8, i % 2 ? 10 : 14]
      break
    case 'husband':
      kicks = [0, 6, 8, 10]
      if (lift && !fill) add('rim', 14, 0.64)
      break
    case 'maneskin':
      kicks = soft ? [0, 8] : [0, 4, 6, 8, 12, 14]
      break
    case 'dark-necessities':
      kicks = lift || index < 8 ? [0, 6, 8, 14] : [0, 3, 8, 11, 14]
      break
    case 'them-changes':
      kicks = i % 2 ? [0, 3, 6, 10, 14] : [0, 6, 8, 11]
      add('ghost', 9, 0.41)
      break
    case 'dean-town':
      kicks = i % 2 ? [0, 3, 6, 8, 14] : [0, 6, 8, 11]
      if (!fill) add('open', 14, 0.48)
      break
    case 'dracula':
    case 'espresso':
    case 'the-less-i-know':
    case 'dont-start-now':
    case 'dust':
    case 'times':
      kicks = [0, 4, 8, 12]
      break
    case 'together':
      kicks = toms ? [0, 2, 8] : [0, 6, 8, i % 2 ? 11 : 14]
      if (toms) {
        add('highTom', 5, 0.65)
        add('floorTom', 7, 0.87)
        add('highTom', 10, 0.45)
        if (!fill) add('floorTom', 14, 0.67)
      }
      break
    case 'army':
      kicks = lift ? [0, 6, 8, 14] : [0, 8]
      break
    case 'sunshine':
      kicks = i % 2 ? [2, 6, 8, 12] : [0, 4, 10, 14]
      break
    case 'hysteria':
      kicks = lift ? [0, 2, 6, 8, 10, 14] : [0, 3, 6, 8, 11, 14]
      break
    case 'super':
      kicks = [0, 6, 8, i % 2 ? 10 : 14]
      break
    case 'comeon':
      kicks = texture === 'space' ? [1, 5, 8] : [0, 3, 6, 8, 11, 15]
      break
    case 'feelgood':
      kicks = lift ? [0, 6, 8, 14] : [0, 6, 8]
      break
    case 'stop':
      kicks = reggae ? [8] : [0, 6, 8, 14]
      break
    default:
      kicks = i % 2 ? [0, 4, 8, 11, 14] : [0, 6, 8, 10, 13]
  }
  for (const pos of kicks) {
    if (fill && pos > end - 4) continue
    add(pos % 4 || soft ? 'softKick' : 'kick', pos, pos === 0 ? 1 : pos % 4 ? 0.76 : 0.91)
  }
  if ((funk || kit === 'driving') && !soft) {
    add('ghost', 7, 0.23)
    if (i % 2 && !fill) add('ghost', 15, 0.32)
  }
  if (fill) {
    const t = end - 4
    add('snare', t, 0.95)
    if (swing) {
      add('midTom', t + 1.33, 0.64)
      add('floorTom', t + 2.66, 0.77)
    } else if ((index % 3 === 0 || disco) && !heavy) {
      add('ghost', t + 1, 0.41)
      add('lightSnare', t + 2, 0.71)
      add('open', t + 2, 0.79)
      add('snare', t + 3, 0.65)
    } else {
      add('highTom', t + 1, 0.76)
      add('midTom', t + 2, 0.82)
      add('floorTom', t + 3, 0.91)
    }
  }
  return hits.sort((a, b) => a.at - b.at)
}
