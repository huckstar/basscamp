// This module is shared by the browser and the progress Worker. Only fields
// reconstructed here cross the network. Audio, filenames and mic settings stay local.
import { songs } from '../music/course'
import { chapters } from '../chapters/arrangements'
import { dayKey } from '../chapters/score'

export type Mode = 'Listen' | 'Practice' | 'Challenge'
export type Stage = Mode | 'Ear' | 'Lesson' | 'Rhythm' | 'Jam'
export type Input = 'mic' | 'tap'
export type Effort = { score: number; speed: number }
export type LessonStats = Partial<Record<Stage, string>> & {
  passages?: number[]
  lastPassage?: string
  mic?: Effort
  tap?: Effort
}
export type Shared = {
  chapterDays?: Record<string, number>
  phrases?: Record<string, number[]>
  lastSong: string
  lessons: Record<string, LessonStats>
  goal: number
  days: Record<string, number>
  saved: string[]
  earned?: Record<string, string[]>
  edits?: Record<string, number>
}
export type Progress = Shared & { latency: number; reduced: boolean }
export const xpPerMode: Record<Stage, number> = {
  Listen: 5,
  Practice: 10,
  Challenge: 15,
  Ear: 5,
  Lesson: 5,
  Rhythm: 5,
  Jam: 10,
}
export const initialProgress = (): Progress => ({
  lastSong: songs[0].id,
  lessons: {},
  goal: 30,
  days: {},
  saved: [],
  latency: 0,
  reduced: false,
})

const ids = songs.map((s) => s.id)
const assignments = new Map(
  chapters.flatMap((chapter) =>
    chapter.days.map((day) => [dayKey(chapter, day.index), day] as const),
  ),
)
const lessonIds = [...assignments.keys()]
const stages = Object.keys(xpPerMode) as Stage[]
const values = new Map(
  lessonIds.flatMap((id) => stages.map((stage) => [id + ':' + stage, xpPerMode[stage]] as const)),
)
const isDate = (s: unknown): s is string =>
  typeof s === 'string' && /^\d{4}-(0[1-9]|1[012])-(0[1-9]|[12]\d|3[01])$/.test(s)
const validInt = (x: unknown, max: number): x is number =>
  typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 && x <= max
const distinct = (xs: number[] = [], ys: number[] = []) =>
  [...new Set([...xs, ...ys])].filter((n) => validInt(n, 1_000_000)).sort((a, b) => a - b)
const best = (a?: Effort, b?: Effort) =>
  [a, b]
    .filter(
      (e): e is Effort =>
        !!e &&
        Number.isFinite(e.score) &&
        e.score >= 0 &&
        e.score <= 100 &&
        Number.isFinite(e.speed) &&
        e.speed > 0 &&
        e.speed <= 4,
    )
    .sort((a, b) => b.score - a.score || b.speed - a.speed)[0]

export const eventId = (id: string, stage: Stage) => id + ':' + stage

// Unions of activity IDs keep credit once per lesson, activity and local day.
// Old versions only saved daily totals and the latest date of each stage. Keep
// those totals as a floor, and reconstruct every event we can still identify.
export function merge(a: Shared, b: Shared): Shared {
  const lessons: Shared['lessons'] = {},
    earned: NonNullable<Shared['earned']> = {}
  const days: Shared['days'] = {},
    edits: NonNullable<Shared['edits']> = {}
  const chapterDays: Record<string, number> = {},
    saved: string[] = []
  const phrases: Record<string, number[]> = {}
  const events = new Map<string, Set<string>>()
  function remember(day: string, event: string) {
    if (!events.has(day)) events.set(day, new Set())
    events.get(day)!.add(event)
  }
  for (const source of [a, b]) {
    for (const [day, list] of Object.entries(source.earned ?? {})) {
      if (!isDate(day) || !Array.isArray(list)) continue
      for (const event of list) if (values.has(event)) remember(day, event)
    }
  }
  for (const id of lessonIds) {
    const x = a.lessons?.[id],
      y = b.lessons?.[id]
    if (!x && !y) continue
    const l: LessonStats = {}
    for (const stage of stages) {
      for (const when of [x?.[stage], y?.[stage]]) {
        if (!isDate(when)) continue
        remember(when, eventId(id, stage))
        if (when > (l[stage] ?? '')) l[stage] = when
      }
    }
    const passages = distinct(
      Array.isArray(x?.passages) ? x.passages : [],
      Array.isArray(y?.passages) ? y.passages : [],
    )
    if (passages.length) l.passages = passages
    // Separate offline devices can finish different sections of one day.
    // Day seven always requires a continuous pass of the whole song.
    const assignment = assignments.get(id)!
    if (passages.length && assignment.index < 6 && assignment.first < assignment.last) {
      for (const date of [x?.lastPassage, y?.lastPassage]) {
        if (isDate(date) && date > (l.lastPassage ?? '')) l.lastPassage = date
      }
      if (!l.Jam && l.lastPassage) {
        const assigned = passages.filter((n) => n >= assignment.first && n <= assignment.last)
        if (assigned.length === assignment.last - assignment.first + 1) {
          l.Jam = l.lastPassage
          remember(l.Jam, eventId(id, 'Jam'))
        }
      }
    }
    for (const mode of ['mic', 'tap'] as const) {
      const e = best(x?.[mode], y?.[mode])
      if (e) l[mode] = { score: e.score, speed: e.speed }
    }
    if (Object.keys(l).length) lessons[id] = l
  }
  const keys = new Set([
    ...events.keys(),
    ...Object.keys(a.days ?? {}),
    ...Object.keys(b.days ?? {}),
  ])
  for (const date of [...keys].sort()) {
    if (!isDate(date)) continue
    const list = [...(events.get(date) ?? [])].sort()
    if (list.length) earned[date] = list
    const total = list.reduce((sum, key) => sum + values.get(key)!, 0)
    const historical = [a.days?.[date], b.days?.[date]].map((x) => (validInt(x, 1_000_000) ? x : 0))
    const points = Math.max(total, ...historical)
    if (points) days[date] = points
  }
  // Only mutable preferences use per-field timestamps. A removed bookmark
  // retains a timestamp so an offline copy cannot silently put it back.
  function preferB(key: string, tie: boolean) {
    const stamps = [a, b].map((x) => {
      const t = x.edits?.[key]
      return validInt(t, 8_640_000_000_000_000) ? t : 0
    })
    const t = Math.max(...stamps)
    if (t) edits[key] = t
    return stamps[0] === stamps[1] ? tie : stamps[1] > stamps[0]
  }
  const oldSong = ids.includes(a.lastSong) ? a.lastSong : ids[0]
  const newSong = ids.includes(b.lastSong) ? b.lastSong : ids[0]
  const lastSong = preferB('song', newSong > oldSong) ? newSong : oldSong
  const goals = [a, b].map((p) => ([15, 30, 60, 90].includes(p.goal) ? p.goal : 30))
  const goal = preferB('goal', goals[1] > goals[0]) ? goals[1] : goals[0]
  for (const id of ids) {
    const [oldDay, newDay] = [a, b].map((x) => x.chapterDays?.[id])
    const d = preferB('day:' + id, (newDay ?? -1) > (oldDay ?? -1)) ? newDay : oldDay
    if (validInt(d, 6)) chapterDays[id] = d
    const [was, is] = [a, b].map((x) => Array.isArray(x.saved) && x.saved.includes(id))
    if (preferB('saved:' + id, a.edits?.['saved:' + id] ? !is : is) ? is : was) saved.push(id)
    const [first, second] = [a, b].map((x) => (Array.isArray(x.phrases?.[id]) ? x.phrases[id] : []))
    const rehearsed = distinct(first, second)
    if (rehearsed.length) phrases[id] = rehearsed
  }
  return { lastSong, goal, chapterDays, saved, lessons, days, earned, phrases, edits }
}

export const shared = (p: Shared) => merge(p, p)
export const hasWork = (p: Shared) =>
  Boolean(
    Object.keys(p.days).length ||
    p.saved.length ||
    Object.keys(p.lessons).length ||
    Object.keys(p.phrases ?? {}).length ||
    Object.keys(p.chapterDays ?? {}).length ||
    p.goal !== 30 ||
    p.lastSong !== ids[0],
  )

// Dates on older guest progress are useful for resolving two first imports.
// A fresh guest is never used as a source of defaults over an existing account.
export function fromGuest(p: Progress) {
  const copy = shared(p)
  const latest = Object.keys(copy.days).sort().at(-1)
  const t = (latest && Date.parse(latest)) || 1
  const edits = copy.edits!
  if (copy.lastSong !== ids[0] || latest) edits.song ??= t
  if (copy.goal !== 30) edits.goal ??= t
  for (const id of copy.saved) edits['saved:' + id] ??= t
  for (const id of Object.keys(copy.chapterDays!)) edits['day:' + id] ??= t
  return copy
}

export function changed(p: Progress, patch: Partial<Progress>, at = Date.now()): Progress {
  const edits = { ...p.edits }
  const stamp = (key: string) => {
    edits[key] = Math.max(at, (edits[key] ?? 0) + 1)
  }
  if (patch.goal !== undefined && patch.goal !== p.goal) stamp('goal')
  if (
    patch.lastSong &&
    (patch.lastSong !== p.lastSong || (patch.chapterDays && patch.chapterDays !== p.chapterDays))
  )
    stamp('song')
  for (const id of ids) {
    if (patch.chapterDays && patch.chapterDays[id] !== p.chapterDays?.[id]) stamp('day:' + id)
    if (patch.saved && patch.saved.includes(id) !== p.saved.includes(id)) stamp('saved:' + id)
  }
  return { ...p, ...patch, edits }
}
