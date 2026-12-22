import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { songs, pad } from './music/course'

export type Mode = 'Listen' | 'Practice' | 'Challenge'
export type Stage = Mode | 'Ear' | 'Lesson' | 'Rhythm' | 'Jam'
export type Input = 'mic' | 'tap'
export type Effort = { score: number; speed: number }
export type LessonStats = {
  Listen?: string
  Practice?: string
  Challenge?: string
  Ear?: string
  Lesson?: string
  Rhythm?: string
  Jam?: string
  passages?: number[]
  mic?: Effort
  tap?: Effort
}
export type Progress = {
  chapterDays?: Record<string, number>
  phrases?: Record<string, number[]>
  lastSong: string
  lessons: Record<string, LessonStats>
  goal: number
  days: Record<string, number>
  saved: string[]
  latency: number
  reduced: boolean
}
export const xpPerMode: Record<Stage, number> = {
  Listen: 5,
  Practice: 10,
  Challenge: 15,
  Ear: 5,
  Lesson: 5,
  Rhythm: 5,
  Jam: 10,
}
export const passScore = 70
const key = 'basscamp-progress-v1'
export const lessonKey = (id: string, d: number) => (d === 0 ? id : id + '-day' + (d + 1))
export function finishedDay(progress: Progress, id: string, d: number) {
  const h = progress.lessons[lessonKey(id, d)]
  return !!(h?.Lesson && h?.Practice && h?.Jam)
}
export const completedDays = (progress: Progress, id: string) =>
  Array.from({ length: 7 }, (_, i) => i).filter((d) => finishedDay(progress, id, d)).length
export function resumeDay(progress: Progress, id: string) {
  const day = progress.chapterDays?.[id] ?? 0
  return Number.isInteger(day) && day >= 0 && day <= 6 ? day : 0
}
function initial(): Progress {
  const defaults: Progress = {
    lastSong: songs[0].id,
    lessons: {},
    goal: 30,
    days: {},
    saved: [],
    latency: 0,
    reduced: false,
  }
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (!stored?.lessons || !stored?.days || !Array.isArray(stored?.saved)) return defaults
    return { ...defaults, ...stored }
  } catch {
    return defaults
  }
}
export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
export function stats(p: Progress, now = new Date()) {
  const total = Object.values(p.days).reduce((sum, x) => sum + x, 0)
  const today = p.days[dateKey(now)] ?? 0
  const day = new Date(now)
  if (!today) day.setDate(day.getDate() - 1)
  let streak = 0
  while (p.days[dateKey(day)]) {
    streak++
    day.setDate(day.getDate() - 1)
  }
  const completed = songs.filter((s) => p.lessons[s.id]?.Challenge).length
  const chapters = songs.filter((s) => completedDays(p, s.id) === 7).length
  const studied = songs.reduce((sum, s) => sum + completedDays(p, s.id), 0)
  return { total, today, streak, completed, chapters, studied }
}
export function credit(
  p: Progress,
  id: string,
  mode: Stage,
  performance?: Effort & { input: Input },
  day = dateKey(),
) {
  const history: LessonStats = { ...p.lessons[id] }
  const passed = mode !== 'Challenge' || (performance?.score ?? 0) >= passScore
  const xp = passed && history[mode] !== day ? xpPerMode[mode] : 0
  if (passed) history[mode] = day
  if (performance) {
    const { score, speed, input } = performance,
      best = history[input]
    if (!best || score > best.score || (score === best.score && speed > best.speed))
      history[input] = { score, speed }
  }
  return {
    xp,
    progress: {
      ...p,
      lessons: { ...p.lessons, [id]: history },
      days: xp ? { ...p.days, [day]: (p.days[day] ?? 0) + xp } : p.days,
    },
  }
}
// Whole daily passes earn credit directly. If a learner works section by
// section, all sections assigned to that lesson must be covered instead.
export function sectionCredit(p: Progress, id: string, first: number, last: number, part: number | null) {
  const history = p.lessons[id] ?? {}
  const parts =
    part === null
      ? Array.from({ length: last - first + 1 }, (_, i) => i + first)
      : [...new Set([...(history.passages ?? []), part])].filter((x) => x >= first && x <= last)
  const updated = { ...p, lessons: { ...p.lessons, [id]: { ...history, passages: parts } } }
  const complete = parts.length === last - first + 1
  const result =
    complete && (part === null || first === last || !history.Jam)
      ? credit(updated, id, 'Jam')
      : { progress: updated, xp: 0 }
  return { ...result, complete, covered: parts.length, total: last - first + 1 }
}
export function useProgress() {
  const [progress, setProgress] = useState(initial)
  const current = useRef(progress)
  const [storageIssue, setStorageIssue] = useState(false)
  const [day, setDay] = useState(dateKey)
  const update = useCallback((patch: Partial<Progress>) => {
    current.current = { ...current.current, ...patch }
    setProgress(current.current)
  }, [])
  const award = useCallback(
    (id: string, mode: Stage, performance?: Effort & { input: Input }) => {
      const result = credit(current.current, id, mode, performance)
      update(result.progress)
      return result.xp
    },
    [update],
  )
  const markPassage = useCallback(
    (id: string, first: number, last: number, part: number | null) => {
      const result = sectionCredit(current.current, id, first, last, part)
      update(result.progress)
      return result
    },
    [update],
  )
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(progress))
    } catch {
      setStorageIssue(true)
    }
  }, [progress])
  useEffect(() => {
    const refresh = () => setDay(dateKey())
    window.addEventListener('focus', refresh)
    const interval = window.setInterval(refresh, 60000)
    return () => {
      window.removeEventListener('focus', refresh)
      window.clearInterval(interval)
    }
  }, [])
  return useMemo(
    () => ({ progress, stats: stats(progress), update, award, markPassage, storageIssue }),
    [progress, day, update, award, markPassage, storageIssue],
  )
}
export type CourseProgress = ReturnType<typeof useProgress>
