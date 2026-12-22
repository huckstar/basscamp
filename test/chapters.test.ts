import { it, describe, expect } from 'vitest'
import { chapters } from '../src/chapters/arrangements'
import { sectionClip, dayKey, barPhrase } from '../src/chapters/score'
import { topics, lessonFor } from '../src/chapters/topics'
import {
  cueAt,
  followBar,
  followPhrase,
  makeCues,
  regionFor,
  toScore,
  toTrack,
  isValidCues,
  practiceWave,
} from '../src/chapters/timeline'
import { songs, segmentOf, tuning } from '../src/music/course'
import {
  completedDays,
  credit,
  finishedDay,
  lessonKey,
  resumeDay,
  stats,
  type Progress,
} from '../src/progress'

it('has 24 complete chapters, 168 day plans and a lesson for every topic', () => {
  expect(chapters).toHaveLength(24)
  expect(chapters.map((c) => c.song.id)).toEqual(songs.map((s) => s.id))
  expect(chapters.flatMap((c) => c.days)).toHaveLength(168)
  expect(new Set(chapters.flatMap((c) => c.days.map((d) => d.topic)))).toEqual(
    new Set(Object.keys(topics)),
  )
  expect(chapters.flatMap((c) => c.sections)).toHaveLength(291)
})
for (const c of chapters)
  describe(c.song.title, () => {
    const cues = makeCues(c)
    it('joins all sections into the full arrangement with no gaps', () => {
      expect(c.days).toHaveLength(7)
      expect(c.days[0].start).toBe(0)
      for (let i = 0; i < 5; i++) expect(c.days[i].end).toEqual(c.days[i + 1].start)
      expect(c.days[5].end).toBe(c.duration)
      expect(c.days[6].start).toBe(0)
      expect(c.days[6].end).toBe(c.duration)
      expect(c.duration).toBeGreaterThan(120)
      expect(c.duration).toBeLessThan(600)
      expect(c.sections.reduce((n, s) => n + s.count, 0)).toBe(c.bars.length)
      expect(isValidCues(c, cues, c.duration)).toBe(true)
      expect(isValidCues(c, cues.slice(0, -1), c.duration)).toBe(false)
      expect(isValidCues(c, [0, 0, ...cues.slice(2)], c.duration)).toBe(false)
      for (const sec of c.sections) {
        expect(sec.name).not.toBe('')
        expect(c.days[sec.day].first).toBeLessThanOrEqual(sec.index)
        expect(c.days[sec.day].last).toBeGreaterThanOrEqual(sec.index)
        expect(c.bars[sec.first].time).toBe(sec.start)
        expect(cueAt(cues, sec.start)).toBe(sec.index)
        expect(regionFor(c, cues, 0, sec.index, { from: 0, to: 1 })).toEqual({
          from: sec.start,
          to: sec.end,
        })
      }
      expect(cueAt(cues, c.duration)).toBe(c.sections.length - 1)
      expect([...practiceWave(c)].every((v) => v >= 0 && v <= 1)).toBe(true)
    })
    it('has real examples and nonempty playable halves on every day', () => {
      for (const day of c.days) {
        const i = day.index,
          sec = c.sections[day.section],
          label = 'day ' + (i + 1)
        const lesson = lessonFor(c, i)
        expect(new Set(lesson.options).size, label).toBe(3)
        expect(lesson.explain.length).toBeGreaterThan(45)
        expect(day.action.length).toBeGreaterThan(35)
        expect(dayKey(c, i)).toBe(lessonKey(c.song.id, i))
        const clip = sectionClip(c, i)
        if (i) expect(clip.song, label).not.toBe(c.song)
        const first = segmentOf(clip.song, 1),
          second = segmentOf(clip.song, 2)
        expect(first.notes.length, label).toBeGreaterThan(0)
        expect(second.notes.length, label).toBeGreaterThan(0)
        expect(first.notes.length + second.notes.length).toBe(clip.song.notes.length)
        expect(first.ticks + second.ticks).toBe(clip.song.ticks)
        const demo = c.bars[sec.first + day.bar]
        expect(demo.notes.length, label).toBeGreaterThan(0)
        const div = demo.kit === 'swing' ? 3 : 4
        for (const n of demo.notes)
          expect(Math.abs((n.tick * div) / 4 - Math.round((n.tick * div) / 4)), label).toBeLessThan(0.1)
        const example = barPhrase(c, sec.first + day.bar, day.bars)
        if (i) expect(example.notes).toEqual(clip.song.notes)
        expect(regionFor(c, cues, i, 'day', { from: 0, to: 1 })).toEqual({ from: day.start, to: day.end })
      }
    })
    it('keeps each tablature position playable and each bar in the proper frame', () => {
      let lastPos = 0
      for (const bar of c.bars) {
        expect(bar.time).toBeCloseTo(lastPos, 6)
        expect(bar.duration).toBeCloseTo((bar.meter * 60) / bar.bpm)
        const p = bar.time + 0.51 * bar.duration
        const follow = followBar(c, cues, p)
        expect(follow.from <= p && follow.to > p).toBe(true)
        expect(follow.bar).toBe(bar)
        const tab = followPhrase(c, follow)
        expect(tab.ticks).toBe(bar.meter * 4 * follow.count)
        let end = 0
        for (const n of bar.notes) {
          if (!(n.tick + 0.0001 >= end && n.length > 0 && n.tick + n.length <= bar.meter * 4 + 0.00001))
            throw new Error('invalid note in bar ' + bar.index)
          if (n.fret < 0 || n.fret > 12 || n.midi !== tuning[n.string] + n.fret)
            throw new Error('invalid fingering in ' + bar.index)
          end = n.tick + n.length
        }
        lastPos = bar.time + bar.duration
      }
      expect(lastPos).toBe(c.duration)
    })
    it('keeps the remaining score aligned after manual edits to a longer recording', () => {
      const len = c.duration * 1.1,
        recording = makeCues(c, len)
      recording[1] += 0.18 * (recording[2] - recording[1])
      expect(isValidCues(c, recording, len)).toBe(true)
      for (let j = 0; j <= 123; j++) {
        const v = (j * len) / 123
        expect(toTrack(c, recording, toScore(c, recording, v))).toBeCloseTo(v, 6)
      }
    })
  })
it('credits each step once per local date, keeps existing scores and completes a chapter', () => {
  const p: Progress = {
    lastSong: 'dust',
    days: {},
    lessons: {},
    saved: [],
    goal: 30,
    reduced: false,
    latency: 0,
  }
  let current = credit(p, 'dust', 'Challenge', { input: 'mic', speed: 0.75, score: 95 }).progress
  expect(current.lessons.dust.mic?.score).toBe(95)
  expect(resumeDay(current, 'dust')).toBe(0)
  expect(completedDays(current, 'dust')).toBe(0)
  for (let d = 0; d < 7; d++) {
    const id = dayKey(chapters[0], d)
    expect(finishedDay(current, 'dust', d)).toBe(false)
    current = credit(current, id, 'Lesson').progress
    current = credit(current, id, 'Practice').progress
    expect(finishedDay(current, 'dust', d)).toBe(false)
    current = credit(current, id, 'Jam').progress
    expect(credit(current, id, 'Jam').xp).toBe(0)
    expect(finishedDay(current, 'dust', d)).toBe(true)
    expect(completedDays(current, 'dust')).toBe(d + 1)
  }
  expect(stats(current).chapters).toBe(1)
  expect(stats(current).studied).toBe(7)
  expect(stats(current).total).toBe(190)
  expect(current.lessons.dust.mic?.score).toBe(95)
})
import { studyBlocks, detectedClip, currentWindow } from '../src/chapters/timeline'
import type { Recording } from '../src/audio/tracks'
it('makes every pitched teaching measure accessible for note-by-note practice, including stops', () => {
  let total = 0
  for (const c of chapters) {
    const sections = studyBlocks(c, makeCues(c))
    total += sections.length
    expect(sections.reduce((sum, b) => sum + b.phrase.notes.length, 0)).toBe(
      c.bars.reduce((sum, b) => sum + b.notes.length, 0),
    )
    for (const item of sections) {
      const { first, count } = item.window
      const clip = sectionClip(c, c.sections[item.section].day, first, count)
      expect(clip.song.notes).toEqual(item.phrase.notes)
      if (clip.song.notes.length >= 2) {
        expect(segmentOf(clip.song, 1).notes.length).toBeGreaterThan(0)
        expect(segmentOf(clip.song, 2).notes.length).toBeGreaterThan(0)
      }
    }
  }
  expect(total).toBeGreaterThan(650)
})
it('preserves playable timing for short files and includes the last partial bar', () => {
  const c = chapters[0]
  const track: Recording = {
    title: 'A clip',
    duration: 11,
    type: 'mix',
    body: [],
    bass: [],
    peaks: new Float32Array(4),
    notes: Array.from({ length: 22 }, (_, i) => ({
      midi: 28 + (i % 7),
      time: i * 0.5 + 0.09,
      end: i * 0.5 + 0.34,
    })),
  }
  const cues = makeCues(c, track.duration)
  const blocks = studyBlocks(c, cues, track, 120)
  expect(blocks).toHaveLength(3)
  expect(blocks[0].phrase.notes).toHaveLength(8)
  expect(blocks[1].window.from).toBe(4)
  expect(blocks[2].phrase.ticks).toBe(24)
  expect(blocks[2].window.to).toBe(11)
  expect(currentWindow(c, cues, 11, 120).first).toBe(blocks[2].anchor)
  for (const block of blocks) {
    const draft = detectedClip(c, 0, block.window, block.phrase)
    expect(draft?.detected).toBe(true)
    expect(draft?.song.bpm).toBe(120)
  }
})

import { sectionCredit } from '../src/progress'
it('requires all assigned sections, in any order, for a daily play-along pass', () => {
  let p: Progress = {
    lastSong: 'dust',
    days: {},
    lessons: {},
    saved: [],
    goal: 30,
    reduced: false,
    latency: 0,
  }
  const id = 'dust-day4'
  for (const part of [6, 7, 7]) {
    const result = sectionCredit(p, id, 5, 7, part)
    expect(result.complete).toBe(false)
    expect(result.xp).toBe(0)
    p = result.progress
  }
  const all = sectionCredit(p, id, 5, 7, 5)
  expect(all.complete).toBe(true)
  expect(all.xp).toBe(10)
  expect(sectionCredit(all.progress, id, 5, 7, 5).xp).toBe(0)
  expect(sectionCredit(all.progress, id, 5, 7, null).xp).toBe(0)
})
import { moveCue } from '../src/chapters/timeline'
it('can tap in successive starts with the later boundaries rescaled or held in place', () => {
  const original = [0, 12, 24, 48, 60]
  expect(moveCue(original, 1, 16, false)).toEqual([0, 16, 24, 48, 60])
  expect(moveCue(original, 1, 36, true)).toEqual([0, 36, 42, 54, 60])
  const tight = moveCue(original, 1, 60, true)
  expect(tight.at(-1)).toBe(60)
  expect(tight.every((v, i) => i === 0 || v > tight[i - 1])).toBe(true)
  expect(moveCue(original, 0, 8, true)).toBe(original)
  expect(moveCue(original, 4, 32, true)).toBe(original)
})
