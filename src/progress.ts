import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { songs, pad } from './music/course'
import {
  eventId,
  xpPerMode,
  type Effort,
  type Input,
  type LessonStats,
  type Progress,
  type Stage,
} from './cloud/model'
import type { ProgressStore } from './cloud/store'

export type { Mode, Stage, Input, Effort, LessonStats, Progress } from './cloud/model'
export { xpPerMode } from './cloud/model'

export const passScore = 70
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
  const event = eventId(id, mode)
  const awards = p.earned?.[day] ?? []
  const xp = passed && history[mode] !== day && !awards.includes(event) ? xpPerMode[mode] : 0
  if (passed && day > (history[mode] ?? '')) history[mode] = day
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
      earned: xp ? { ...p.earned, [day]: [...awards, event] } : p.earned,
      days: xp ? { ...p.days, [day]: (p.days[day] ?? 0) + xp } : p.days,
    },
  }
}
// Whole daily passes earn credit directly. If a learner works section by
// section, all sections assigned to that lesson must be covered instead.
export function sectionCredit(
  p: Progress,
  id: string,
  first: number,
  last: number,
  part: number | null,
  day = dateKey(),
) {
  const history = p.lessons[id] ?? {}
  const parts =
    part === null
      ? Array.from({ length: last - first + 1 }, (_, i) => i + first)
      : [...new Set([...(history.passages ?? []), part])].filter((x) => x >= first && x <= last)
  const record: LessonStats = { ...history, passages: parts }
  if (part !== null && first < last && !history.Jam && !history.passages?.includes(part)) {
    record.lastPassage = day
  }
  const updated = { ...p, lessons: { ...p.lessons, [id]: record } }
  const complete = parts.length === last - first + 1
  const result =
    complete && (part === null || first === last || !history.Jam)
      ? credit(updated, id, 'Jam', undefined, day)
      : { progress: updated, xp: 0 }
  return { ...result, complete, covered: parts.length, total: last - first + 1 }
}
export function useProgress(store: ProgressStore) {
  const state = useSyncExternalStore(store.subscribe, store.snapshot)
  const { progress, storageIssue } = state
  const [day, setDay] = useState(dateKey)
  const update = store.update
  const award = useCallback(
    (id: string, mode: Stage, performance?: Effort & { input: Input }) => {
      const result = credit(store.snapshot().progress, id, mode, performance)
      update(result.progress)
      return result.xp
    },
    [store, update],
  )
  const markPassage = useCallback(
    (id: string, first: number, last: number, part: number | null) => {
      const result = sectionCredit(store.snapshot().progress, id, first, last, part)
      update(result.progress)
      return result
    },
    [store, update],
  )
  useEffect(store.start, [store])
  useEffect(() => {
    const refresh = () => setDay(dateKey())
    window.addEventListener('focus', refresh)
    const interval = window.setInterval(refresh, 60000)
    return () => {
      window.removeEventListener('focus', refresh)
      window.clearInterval(interval)
    }
  }, [])
  const totals = useMemo(() => stats(progress), [progress, day])
  return useMemo(
    () => ({
      progress,
      stats: totals,
      update,
      award,
      markPassage,
      storageIssue,
      cloud: state,
      importGuest: store.importGuest,
      sync: store.sync,
      logout: store.logout,
    }),
    [progress, totals, update, award, markPassage, storageIssue, state, store],
  )
}
export type CourseProgress = ReturnType<typeof useProgress>
