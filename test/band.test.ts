import { describe, expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { chapters } from '../src/chapters/arrangements'
import { sharedSong, songLink } from '../src/chapters/share'
import { bandChart, fadeFor } from '../src/audio/bandChart'
import { banks, banksForSong } from '../src/audio/instruments'
import { instrumentLevels, renderMix, type Levels } from '../src/audio/jam'
import { pads, parts, type Voice } from '../src/audio/parts'

const find = (id: string) => chapters.find((c) => c.song.id === id)!
const normal: Levels = { bass: 100, band: 100, metro: false, volume: 88 }

for (const c of chapters)
  describe(c.song.title, () => {
    it('has a playable, in-range accompaniment for every measure', () => {
      const music = bandChart(c)
      expect(music.bars).toHaveLength(c.bars.length)
      expect(music.players).toEqual(expect.arrayContaining(['drums', 'guitar']))
      expect(banksForSong(c)).toEqual(expect.arrayContaining(['guitar', 'drums']))
      for (const b of c.bars) {
        const { active, hits, tones } = music.bars[b.index]
        const ticks = b.meter * 4
        expect(active.size, 'empty bar ' + b.index).toBeGreaterThan(0)
        expect(
          hits.every((v) => v.at >= 0 && v.at < ticks && v.strength > 0 && pads.includes(v.pad)),
        ).toBe(true)
        expect(
          tones.every(
            (t) =>
              t.at >= 0 &&
              t.at < ticks &&
              t.length > 0 &&
              t.at + t.length <= ticks + 1e-7 &&
              t.strength > 0 &&
              t.pitches.length > 0 &&
              t.pitches.every((m) => Number.isInteger(m) && m >= 40 && m <= 84),
          ),
        ).toBe(true)
        expect(fadeFor(c, b)).toBeGreaterThan(0)
        expect(fadeFor(c, b)).toBeLessThanOrEqual(1)
      }
      if (c.bars.at(-1)!.texture === 'fade') expect(fadeFor(c, c.bars.at(-1)!)).toBeLessThan(0.25)
    })
    it('opens the right song with no files, tracking parameters or device settings', () => {
      const link = new URL(songLink(c.song.id))
      expect([...link.searchParams]).toEqual([['play', c.song.id]])
      expect(link.hash).toBe('')
      expect(sharedSong(link.search)).toBe(c.song)
    })
  })
it('ignores unrelated or malformed chapter URLs', () => {
  expect(sharedSong('?play=unknown')).toBeUndefined()
  expect(sharedSong('?play=dust%2Fbad')).toBeUndefined()
  expect(sharedSong('')).toBeUndefined()
  expect(new URL(songLink('private file.wav')).search).toBe('')
})
const features: [string, string, Voice][] = [
  ['dust', 'Intro', 'clean'],
  ['army', 'Solo', 'lead'],
  ['together', 'Electric piano', 'tines'],
  ['together', 'Guitar break', 'lead'],
  ['times', 'Piano vamp', 'piano'],
  ['times', 'Strings return', 'strings'],
  ['funky', 'Guitar break', 'lead'],
  ['money', 'Sax solo', 'sax'],
  ['money', 'Guitar in four', 'lead'],
  ['money', 'Quiet solo', 'lead'],
  ['money', 'Guitar peak', 'lead'],
  ['sunshine', 'Solo opening', 'lead'],
  ['sunshine', 'Solo response', 'lead'],
  ['feelgood', 'Sax break 1', 'sax'],
  ['feelgood', 'Sax break 2', 'sax'],
  ['super', 'Clavinet hook', 'clav'],
  ['super', 'Clavinet break', 'clav'],
  ['super', 'Horn break', 'brass'],
  ['stop', 'Guitar solo', 'lead'],
  ['comeon', 'Horn intro', 'brass'],
  ['comeon', 'Horn hits', 'sax'],
  ['hysteria', 'Guitar solo', 'lead'],
]
it.each(features)('%s • %s features %s throughout the section', (id, name, voice) => {
  const c = find(id),
    s = c.sections.find((s) => s.name === name)!
  const bars = bandChart(c).bars.slice(s.first, s.first + s.count)
  expect(bars.length).toBeGreaterThan(0)
  expect(bars.every((bar) => bar.tones.some((t) => t.voice === voice))).toBe(true)
})
it('preserves drum breaks and lets the other musicians carry bass rests', () => {
  const stop = find('stop')
  expect(
    bandChart(stop)
      .bars.slice(0, 12)
      .every((b) => b.active.has('guitar')),
  ).toBe(true)
  expect(
    bandChart(find('super'))
      .bars.slice(0, 4)
      .every((b) => b.active.size === 1 && b.active.has('drums')),
  ).toBe(true)
  const q = find('dust'),
    s = q.sections.find((s) => s.name === 'Breakdown')!
  expect(
    bandChart(q)
      .bars.slice(s.first, s.first + s.count)
      .every((b) => !b.tones.length && b.hits.length > 0),
  ).toBe(true)
})
it('keeps No bass, individual solos, band mutes and imported stems separate', () => {
  const muted = { ...normal, bass: 0, strips: { guitar: 130, keys: 0 } }
  const solo = { ...muted, solo: 'guitar' as const }
  expect(renderMix(muted, false).bass).toBe(0)
  expect(renderMix(muted, false).kit).toBeCloseTo(renderMix(normal, false).kit)
  expect(instrumentLevels(muted, false)).toEqual(muted.strips)
  expect(instrumentLevels(solo, false)).toEqual({
    drums: 0,
    guitar: 130,
    keys: 0,
    horns: 0,
    strings: 0,
  })
  expect(instrumentLevels(solo, true)).toBeUndefined()
  expect(renderMix({ ...solo, bass: 100 }, true)).toEqual(renderMix(normal, true))
  for (const part of parts) {
    const audition = { ...normal, band: 0, solo: part, strips: { [part]: 0 } }
    expect(renderMix(audition, false).bass).toBe(0)
    expect(renderMix(audition, false).kit).toBeGreaterThan(0)
    expect(instrumentLevels(audition, false)?.[part]).toBe(100)
  }
})
it('all sample slots contain attacks and end in silence before the next sound', () => {
  for (const [name, notes] of Object.entries({ ...banks, drums: pads })) {
    const sr = 22050,
      slot = sr * (name === 'drums' ? 2 : 3)
    const take = execFileSync(
      'ffmpeg',
      [
        '-v',
        'error',
        '-i',
        'public/audio/band-' + name + '.mp3',
        '-f',
        'f32le',
        '-ar',
        String(sr),
        '-ac',
        '1',
        'pipe:1',
      ],
      { maxBuffer: 5 * 1024 * 1024 },
    )
    const y = new Float32Array(take.buffer, take.byteOffset, take.byteLength / 4)
    expect(y.length).toBe(slot * notes.length)
    for (let i = 0; i < notes.length; i++) {
      const peak = (arr: Float32Array) => arr.reduce((p, x) => Math.max(p, Math.abs(x)), 0)
      const onset = peak(y.subarray(i * slot, i * slot + Math.round(0.088 * sr)))
      // Playback stops at least 60 ms before the next attack. Test this
      // guard interval, excluding the next pick's MP3 pre-echo.
      const next = (i + 1) * slot
      const tail = peak(y.subarray(next - Math.round(0.095 * sr), next - Math.round(0.06 * sr)))
      expect(onset, name + ' ' + notes[i]).toBeGreaterThan(0.05)
      expect(tail, name + ' ' + notes[i]).toBeLessThan(0.0002)
    }
    expect(readFileSync('public/audio/band-' + name + '.mp3').length).toBeLessThan(800000)
  }
}, 15000)
