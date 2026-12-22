import { describe, expect, it } from 'vitest'
import { frequency, segmentOf, songs, tuning } from '../src/music/course'
import { analysisSize, BassDetector, OnsetTracker } from '../src/music/pitch'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

describe('Teaching arrangements', () => {
  for (const song of songs) {
    it(song.title, () => {
      expect(song.notes.length).toBeGreaterThan(4)
      for (const [i, n] of song.notes.entries()) {
        expect(n.tick).toBeGreaterThan(song.notes[i - 1]?.tick ?? -1)
        expect(n.tick + n.length).toBeLessThanOrEqual(song.notes[i + 1]?.tick ?? song.ticks)
        expect(n.midi).toBe(tuning[n.string] + n.fret)
        expect(n.fret).toBeGreaterThanOrEqual(0)
        expect(n.fret).toBeLessThanOrEqual(12)
      }
      const a = segmentOf(song, 1),
        b = segmentOf(song, 2)
      expect(a.notes.length + b.notes.length).toBe(song.notes.length)
      expect(a.ticks + b.ticks).toBe(song.ticks)
      expect(a.notes.length * b.notes.length).toBeGreaterThan(0)
    })
  }
})
const tone = (rate: number, count: number, midi: number, offset = 0, cents = 0) => {
  const hz = frequency(midi + cents / 100)
  return Float32Array.from({ length: count }, (_, i) => {
    const theta = (2 * Math.PI * hz * (i + offset)) / rate
    return (
      0.05 * Math.sin(theta) +
      0.12 * Math.sin(theta * 2) +
      0.1 * Math.sin(theta * 3) +
      0.006 * Math.sin(theta * 2.85)
    )
  })
}
describe('Four-string pitch detection', () => {
  for (const rate of [32000, 44100, 48000, 88200, 96000, 192000]) {
    it('holds tuning across the range at ' + rate, () => {
      const count = analysisSize(rate)
      const detector = new BassDetector(rate, count)
      for (let midi = 28; midi <= 55; midi++) {
        for (const cents of [-31, 0, 23]) {
          const out = detector.detect(tone(rate, count, midi, 317, cents))
          expect(out?.midi, 'note ' + midi).toEqual(midi)
          expect(Math.abs(out!.cents - cents)).toBeLessThan(4)
        }
      }
    })
  }
  it('ignores noise and silence', () => {
    const detector = new BassDetector(48000)
    expect(detector.detect(new Float32Array(4096))).toBeNull()
    let r = 1
    expect(
      detector.detect(
        Float32Array.from({ length: 4096 }, () => {
          r = (r * 16807) % 2147483647
          return r / 2147483647 - 0.5
        }),
      ),
    ).toBeNull()
  })
  it('does not retrigger sustained notes', () => {
    const rate = 48000,
      pitch = new OnsetTracker(rate)
    const triggers = []
    const signal = tone(rate, rate * 3, 28)
    signal.fill(0, 0, rate * 0.2)
    signal.fill(0, rate, rate * 1.2)
    signal.fill(0, rate * 2, rate * 2.2)
    for (let i = 4096; i < signal.length; i += 800) {
      const r = pitch.frame(signal.slice(i - 4096, i), i / rate)
      if (r.attack) triggers.push(r.pitch?.midi)
    }
    expect(triggers).toEqual([28, 28, 28])
  })
  it('detects the notes in all bundled electric bass samples', () => {
    for (let m = 28; m <= 58; m += 3) {
      const raw = execFileSync(
        'ffmpeg',
        ['-v', 'error', '-i', 'pipe:0', '-t', '0.8', '-f', 'f32le', '-ar', '48000', 'pipe:1'],
        { input: readFileSync('public/audio/' + m + '.mp3') },
      )
      const floats = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4)
      const tracker = new OnsetTracker(48000)
      const pitches = [],
        attacks = []
      for (let t = 4096; t < floats.length; t += 800) {
        const hit = tracker.frame(floats.slice(t - 4096, t), t / 48000)
        if (hit.pitch) pitches.push(hit.pitch.midi)
        if (hit.attack) attacks.push(hit.pitch?.midi)
      }
      expect(
        pitches.filter((n) => n === m).length,
        'tracking ' + m + ' ' + pitches.join(' '),
      ).toBeGreaterThan(34)
      expect(attacks, 'attacks ' + m).toEqual([m])
    }
  })
})

import { listeningPair } from '../src/music/ear'

describe('Ear exercises', () => {
  for (const song of songs)
    it('makes a real audible contrast without changing ' + song.title, () => {
      const before = structuredClone(song.notes)
      const { variation, original } = listeningPair(song)
      expect(variation).not.toEqual(original)
      expect(song.notes).toEqual(before)
      expect(variation.notes.length).toBeGreaterThan(1)
      for (const [i, n] of variation.notes.entries()) {
        expect(n.tick + n.length).toBeLessThanOrEqual(variation.notes[i + 1]?.tick ?? variation.ticks)
      }
    })
})
