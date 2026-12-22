import { describe, it, expect } from 'vitest'
import { Judge } from '../src/music/judge'
import { credit, dateKey, stats, type Progress } from '../src/progress'
import { segmentOf, songs } from '../src/music/course'
const fresh: Progress = {
  lastSong: 'dust',
  lessons: {},
  days: {},
  saved: [],
  goal: 30,
  reduced: false,
  latency: 0,
}
describe('Scores and daily goals', () => {
  it('awards full credit once per day, per song, per step', () => {
    const p = credit(fresh, 'dust', 'Listen', undefined, '2026-01-31')
    expect(p.xp).toBe(5)
    expect(credit(p.progress, 'dust', 'Listen', undefined, '2026-01-31').xp).toBe(0)
    const next = credit(p.progress, 'dust', 'Listen', undefined, '2026-02-01')
    expect(next.xp).toBe(5)
    expect(credit(p.progress, 'army', 'Listen', undefined, '2026-01-31').xp).toBe(5)
    expect(stats(next.progress, new Date(2026, 1, 1)).streak).toBe(2)
    expect(stats(next.progress, new Date(2026, 1, 2)).streak).toBe(2)
    expect(stats(next.progress, new Date(2026, 1, 3)).streak).toBe(0)
    expect(dateKey(new Date(2026, 1, 1, 23, 59))).toBe('2026-02-01')
  })
  it('keeps tap and bass bests separate and awards only a passing score', () => {
    const low = credit(fresh, 'dust', 'Challenge', { score: 69, speed: 1, input: 'mic' })
    expect(low.xp).toBe(0)
    expect(stats(low.progress).completed).toBe(0)
    const pass = credit(low.progress, 'dust', 'Challenge', { score: 82, speed: 1, input: 'tap' })
    expect(pass.xp).toBe(15)
    expect(stats(pass.progress).completed).toBe(1)
    const again = credit(pass.progress, 'dust', 'Challenge', { score: 77, speed: 0.9, input: 'tap' })
    expect(again.xp).toBe(0)
    expect(again.progress.lessons.dust.tap?.score).toBe(82)
    expect(again.progress.lessons.dust.mic?.score).toBe(69)
  })
  for (const song of songs) {
    it('judges pitches, timing and misses on ' + song.title, () => {
      for (const speed of [0.4, 0.75, 1, 1.25]) {
        const seconds = 15 / song.bpm / speed
        const mic = new Judge(segmentOf(song, 0), seconds, 'mic')
        const tap = new Judge(segmentOf(song, 0), seconds, 'tap')
        for (const t of mic.targets) {
          mic.tick(t.time + 0.05)
          expect(mic.hit(t.time, t.note.midi)?.grade?.kind).toBe('perfect')
          tap.hit(t.time + 0.01)
        }
        expect(mic.finish(speed).score).toBe(100)
        expect(tap.finish(speed).bestCombo).toBe(mic.targets.length)
        const bad = new Judge(segmentOf(song, 0), seconds, 'mic')
        bad.hit(0, song.notes[0].midi + 1)
        const finished = bad.finish(speed)
        expect(finished.pitchErrors).toBe(1)
        expect(finished.misses).toBe(mic.targets.length - 1)
        expect(finished.score).toBe(0)
      }
    })
  }
  it('penalizes spurious taps and double hits but ignores a held key', () => {
    const j = new Judge(segmentOf(songs[0], 0), 0.14, 'tap')
    j.hit(0)
    j.hit(0.01)
    j.hit(0.12)
    const finished = j.finish(1)
    expect(finished.perfect).toBe(1)
    expect(finished.extras).toBe(1)
  })
})
