import { it, expect, describe } from 'vitest'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import {
  audioWindow,
  blockSize,
  contextSize,
  overlap,
  sampleRate as rate,
  joinBlock,
  loadSeparator,
} from '../src/audio/isolate'
import { BassCues } from '../src/audio/detect'
import { Stretch } from '../src/audio/stretch'
import { jamPresets, renderMix } from '../src/audio/jam'
import type { Recording } from '../src/audio/tracks'

const tone = (hz: number, length = rate * 3) =>
  Float32Array.from({ length }, (_, i) => 0.35 * Math.sin((2 * Math.PI * hz * i) / rate))
const info = { title: 'Unit test', notes: [], peaks: new Float32Array(12), duration: 3 }
const bass = tone(55)
const keys = tone(440)
const full = bass.map((x, i) => x + keys[i])
const source: Recording = { ...info, body: [full], bass: [bass], type: 'mix' }
const pair: Recording = { ...info, body: [keys], bass: [bass], type: 'pair' }
const rms = (x: Float32Array) => Math.sqrt(x.reduce((total, v) => total + v * v, 0) / x.length)
function projection(x: Float32Array, ref: Float32Array) {
  return x.reduce((total, v, i) => total + v * ref[i], 0) / ref.reduce((total, v) => total + v * v, 0)
}
function readAll(rec: Recording, speed: number, start = 0, end = 3) {
  const stretch = new Stretch(rec, start, end, speed)
  const band: number[] = [],
    bass: number[] = []
  let seconds = 0
  while (!stretch.finished) {
    const chunk = stretch.pull()
    band.push(...chunk.band[0])
    bass.push(...chunk.bass[0])
    seconds += chunk.seconds
  }
  return { band: new Float32Array(band), bass: new Float32Array(bass), seconds }
}
const frequency = (x: Float32Array) => {
  const part = x.subarray(2205, x.length - 2205)
  let crossings = 0
  for (let i = 1; i < part.length; i++) if (part[i - 1] < 0 && part[i] >= 0) crossings++
  return (crossings * rate) / part.length
}
it('keeps the original mix at 1× and uses the supplied backing exactly when bass is muted', () => {
  for (const file of [source, pair]) {
    const out = readAll(file, 1)
    let maxDiff = 0
    for (let i = 180; i < full.length - 180; i++) {
      maxDiff = Math.max(
        maxDiff,
        Math.abs(out.bass[i] + out.band[i] - full[i]),
        Math.abs(out.band[i] - keys[i]),
        Math.abs(out.bass[i] - bass[i]),
      )
    }
    expect(maxDiff).toBeLessThan(0.000001)
    expect(out.seconds).toBeCloseTo(3, 8)
  }
})
it('routes the four presets to separate gains with a common master volume', () => {
  expect(Object.keys(jamPresets)).toEqual(['Full mix', 'Bass up', 'Bass solo', 'No bass'])
  for (const [name, [bass, band]] of Object.entries(jamPresets)) {
    const mix = renderMix({ bass, band, volume: 85, metro: false }, true)
    expect(mix.click).toBe(0)
    if (name === 'No bass') expect(mix).toEqual({ bass: 0, kit: 85, click: 0 })
    if (name === 'Bass solo') expect(mix).toEqual({ bass: 85, kit: 0, click: 0 })
    if (name === 'Bass up') expect(mix.bass).toBeGreaterThan(mix.kit * 2)
    if (name === 'Full mix') expect(mix.kit).toBe(mix.bass)
  }
})
describe('linked stereo WSOLA', () => {
  for (const speed of [0.5, 0.6, 0.75, 0.9, 1.1, 1.25])
    it('preserves bass and backing pitch while changing length at ' + speed + '×', () => {
      const v = readAll(pair, speed, 0.125, 2.625)
      expect(v.seconds).toBeCloseTo(2.5 / speed, 4)
      expect(rms(v.bass)).toBeGreaterThan(0.21)
      expect(Math.abs(frequency(v.bass) - 55)).toBeLessThan(1)
      expect(Math.abs(frequency(v.band) - 440)).toBeLessThan(2.1)
    })
  it('never reads the next section across a slow loop boundary', () => {
    const loud = bass.map((x, i) => (i >= rate ? x : 0))
    const rec: Recording = { ...info, type: 'pair', body: [loud, loud], bass: [loud] }
    const slow = new Stretch(rec, 0.126, 1, 0.5)
    while (!slow.finished) {
      const out = slow.pull()
      expect(rms(out.bass[0])).toBe(0)
      expect(rms(out.band[1])).toBe(0)
    }
  })
})

it('reflects context at file boundaries and crossfades overlapping analysis blocks', () => {
  const input = tone(44, blockSize + rate)
  const out = new Float32Array(input.length)
  for (let i = 0; i < input.length; i += blockSize - overlap) {
    const size = Math.min(input.length - i, blockSize)
    const section = audioWindow(input, i, size)
    if (!i) expect(section[contextSize - 998]).toBe(input[998])
    expect(section[contextSize]).toBe(input[i])
    if (i + size === input.length) expect(section[contextSize + size + 1]).toBe(input[input.length - 3])
    joinBlock(out, section.subarray(contextSize, contextSize + size), i)
  }
  expect(rms(out.map((v, i) => v - input[i]))).toBeLessThan(1e-7)
})

function testMix() {
  const count = 12
  const length = count * rate
  const bass = new Float32Array(length),
    other = new Float32Array(length)
  const line = [28, 31, 34, 40, 37, 43, 40, 31]
  const samples = new Map<number, Float32Array>()
  for (const m of new Set(line)) {
    const decoded = execFileSync('ffmpeg', [
      '-v',
      'error',
      '-i',
      'public/audio/' + m + '.mp3',
      '-ac',
      '1',
      '-ar',
      '44100',
      '-f',
      'f32le',
      'pipe:1',
    ])
    samples.set(m, new Float32Array(decoded.buffer, decoded.byteOffset, decoded.length / 4))
  }
  for (let note = 0; note < count * 4; note++) {
    const sample = samples.get(line[note % line.length])!
    for (let i = 0; i < rate * 0.25; i++) {
      const t = i / rate,
        k = i + (note * rate) / 4
      bass[k] = 0.4 * sample[i] * Math.min(1, Math.max(0, (0.211 - t) * 88))
      const key =
        (Math.sin(330 * t * 2 * Math.PI) +
          0.82 * Math.sin(415 * t * 2 * Math.PI) +
          0.75 * Math.sin(628 * t * 2 * Math.PI)) *
        0.057 *
        Math.exp(-t * 9)
      const kick =
        note % 4 === 0
          ? 0.43 * Math.exp(-t * 14) * Math.sin(2 * Math.PI * (55 * t + 1.62 * (1 - Math.exp(-t * 85))))
          : 0
      const snare = note % 4 === 2 ? 0.25 * Math.exp(-t * 19) * Math.sin(2 * Math.PI * 178 * t) : 0
      other[k] = key + kick + snare
    }
  }
  return { input: bass.map((v, i) => v + other[i]), bass, other, line }
}
it('runs the bundled neural network on a 12-second bass, drums and keys mix, reduces bass and preserves the band', async () => {
  const file = (name: string) => new Uint8Array(readFileSync('public/models/' + name)).buffer
  const split = await loadSeparator({ wasm: file('kernel.wasm'), weights: file('umx-bass.bin') })
  const { input, bass, other, line } = testMix()
  const stem = new Float32Array(input.length)
  const notes = new BassCues()
  for (let i = 0; i < input.length; i += blockSize - overlap) {
    const size = Math.min(input.length - i, blockSize)
    const result = split([audioWindow(input, i, size)], size)
    joinBlock(stem, result[0], i)
    notes.add(result, i)
  }
  const difference = stem.map((v, i) => v - bass[i])
  const residual = stem.map((v, i) => input[i] - v)
  const reduction = 20 * Math.log10(Math.abs(projection(residual, bass)))
  const backing = projection(residual, other)
  const found = notes.finish()
  const matching = found.filter((n) => line[Math.round(n.time * 4) % line.length] === n.midi).length
  expect(stem.every(Number.isFinite)).toBe(true)
  expect(reduction).toBeLessThan(-5)
  expect(backing).toBeGreaterThan(0.7)
  expect(rms(difference)).toBeLessThan(rms(bass) * 0.85)
  expect(matching).toBeGreaterThan(30)
  expect(found.length).toBeLessThan(65)
  console.log(
    'Synthetic test. Bass remaining (dB), accompaniment gain, correct onsets / 48, suggestions:',
    reduction.toFixed(1),
    backing.toFixed(2),
    matching,
    found.length,
  )
}, 30000)

import { TakeMeter, passageCues } from '../src/audio/take'
import { chapters } from '../src/chapters/arrangements'
import { studyBlocks, makeCues } from '../src/chapters/timeline'
it('compares live plucks with the selected part of the song at practice speed', () => {
  const c = chapters[0],
    cues = makeCues(c)
  const guide = passageCues(studyBlocks(c, cues))
  const take = new TakeMeter(guide, { from: 0, to: c.days[0].end }, 0.75)
  expect(take.targets).toHaveLength(44)
  take.targets.forEach((t, i) => {
    if (i === 1 || i === 3) return
    take.add(t.time + 0.03, t.midi + (i === 5 ? 1 : 0))
  })
  expect(take.summary()).toMatchObject({
    matched: 41,
    wrong: 1,
    missed: 2,
    played: 42,
    timing: 40,
    review: 0,
  })
})
it('does not double-count repeated attacks, events beyond a phrase, or plucks in a rest', () => {
  const c = chapters[0],
    guide = passageCues(studyBlocks(c, makeCues(c)))
  const take = new TakeMeter(guide, { from: 0, to: 1 }, 1)
  take.add(-0.9, 28)
  take.add(0, 28)
  take.add(0.07, 28)
  take.add(0.3, 28)
  take.add(1.2, 28)
  expect(take.summary()).toMatchObject({ total: 2, matched: 1, missed: 1, extra: 2, played: 3 })
})
