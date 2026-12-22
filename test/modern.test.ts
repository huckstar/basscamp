import { describe, expect, it } from 'vitest'
import { bandChart } from '../src/audio/bandChart'
import { drumChart } from '../src/audio/drumChart'
import type { Voice } from '../src/audio/parts'
import { chapters } from '../src/chapters/arrangements'
import { newLibraryLink, sharedSong, songLink } from '../src/chapters/share'
import { barPhrase } from '../src/chapters/score'
import { modern } from '../src/music/modern'
import { audition } from '../src/music/useAudition'

const featured: [string, string, Voice][] = [
  ['dracula', 'Keys break', 'piano'],
  ['chihiro', 'Dance break', 'clav'],
  ['espresso', 'Guitar answer', 'lead'],
  ['i-just-might', 'Opening horns', 'brass'],
  ['husband', 'Horn feature', 'sax'],
  ['maneskin', 'Guitar feature', 'lead'],
  ['the-less-i-know', 'Guitar and keys', 'lead'],
  ['dont-start-now', 'String reply', 'strings'],
  ['dark-necessities', 'Guitar solo', 'lead'],
  ['them-changes', 'Upper melody', 'lead'],
  ['dean-town', 'Keys feature', 'clav'],
]
function chapter(id: string) {
  const c = chapters.find(({ song }) => song.id === id)
  if (!c) throw new Error('Missing chapter ' + id)
  return c
}

describe('Library and practice band', () => {
  it('appends the new chapters without renumbering the original songs', () => {
    const ids = chapters.map(({ song }) => song.id)
    expect(ids.slice(12)).toEqual(modern.map((song) => song.id))
    expect(ids.indexOf('dust')).toBe(0)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(chapters.map((c) => c.song.video)).size).toBe(ids.length)
    expect(chapters.filter((c) => c.song.year >= 2024)).toHaveLength(6)
    expect(newLibraryLink('?library=new')).toBe(true)
    expect(newLibraryLink('?play=new')).toBe(false)
    for (const c of chapters) {
      const { song } = c
      expect(song.year).toBeGreaterThan(1960)
      expect(song.video).toMatch(/^[\w-]{11}$/)
      expect(sharedSong(new URL(songLink(song.id)).search)).toBe(song)
    }
  })
  it.each(chapters)('previews a pitched study at the right speed for $song.title', (c) => {
    const { phrase, song, seconds } = audition(c)
    const day = c.days[c.song.id === 'dean-town' ? 1 : 0]
    const start = c.sections[day.section].first + day.bar
    expect(phrase.notes.length).toBeGreaterThan(2)
    expect(phrase.ticks * seconds).toBeGreaterThanOrEqual(4)
    expect(phrase.ticks * seconds).toBeLessThan(16)
    expect(seconds).toEqual(15 / c.bars[start].bpm)
    expect(song.meter).toBe(c.bars[start].meter)
    expect(
      phrase.notes.every(
        (n) => Number.isFinite(n.midi) && n.length > 0 && n.tick + n.length <= phrase.ticks,
      ),
    ).toBe(true)
  })
  it.each(modern)('matches the Day 1 tab with the scored passage for $id', ({ id }) => {
    const c = chapter(id),
      d = c.days[0]
    const phrase = barPhrase(c, c.sections[d.section].first + d.bar, d.bars)
    expect(phrase.notes).toEqual(c.song.notes)
    expect(phrase.ticks).toBe(c.song.ticks)
  })
  it.each(featured)('keeps the solo instrument audible on %s during %s', (id, section, voice) => {
    const c = chapter(id)
    const group = c.sections.find((s) => s.name === section)!
    expect(group).toBeDefined()
    const bars = bandChart(c).bars.slice(group.first, group.first + group.count)
    expect(
      bars.filter((b) => b.tones.some((t) => t.voice === voice && t.strength > 0)).length,
    ).toBeGreaterThanOrEqual(2)
  })
  it('moves the snare to beat three during the APT. half-time lesson', () => {
    const c = chapter('apt')
    const snare = (name: string) => {
      const bar = c.bars[c.sections.find((s) => s.name === name)!.first]
      return drumChart(c, bar)
        .filter((h) => /snare/i.test(h.pad))
        .map((h) => h.at)
    }
    expect(snare('First chorus')).toEqual([4, 12])
    expect(snare('Half-time bridge')).toEqual([8])
  })
})
