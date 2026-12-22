import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Studio } from '../useStudio'
import {
  clamp,
  cueAt,
  currentWindow,
  followPhrase,
  practiceWave,
  regionFor,
  type Region,
  type Scope,
} from '../chapters/timeline'
import * as engine from '../music/engine'
import { TakeMeter, passageCues, type TakeSummary } from './take'
import { bandReady, preloadBand } from './instruments'
import { bandChart } from './bandChart'
import type { Part } from './parts'
import {
  JamClock,
  instrumentLevels,
  jamPresets,
  renderMix,
  type MixPreset,
  type JamOptions,
  type Levels,
} from './jam'

export type JamMemory = {
  id: string
  cues: number[]
  clipTempo: number
  scope: Scope
  custom: Region
  position: number
  rate: number
  loop: boolean
  lead: boolean
  levels: Levels
  showTab: boolean
}
const initialLevels: Levels = { bass: 100, band: 100, volume: 88, metro: false }
export function useJam(s: Studio) {
  const { track, cues, clipTempo } = s.recordings
  const { chapter: c, day, setJamPlaying } = s
  const length = cues.at(-1)!
  const daySpan = regionFor(c, cues, day, 'day', { from: 0, to: length })
  const memo = s.jamMemory.current
  const previous =
    memo?.id === s.lessonId && memo.cues === cues && memo.clipTempo === clipTempo ? memo : null
  const whole = { from: 0, to: length }
  const clip = !!clipTempo
  const home: Scope = day === 6 || clip || (s.invitation && !track) ? 'song' : 'day'
  const resume = s.jamStart !== null && s.jamStart < length ? s.jamStart : null
  const [custom, setCustom] = useState<Region>(previous?.custom ?? (clip ? whole : daySpan))
  const [scope, setScope] = useState<Scope>(() => {
    const scope = previous?.scope ?? home
    const prior = regionFor(c, cues, day, scope, custom)
    return resume !== null && (resume < prior.from || resume >= prior.to) ? 'song' : scope
  })
  const [position, setPosition] = useState(
    resume ?? previous?.position ?? (home === 'song' ? 0 : daySpan.from),
  )
  const [count, setCount] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [preparing, setPreparing] = useState(false)
  const [fallback, setFallback] = useState(false)
  const chart = useMemo(() => bandChart(c), [c])
  useEffect(() => {
    if (!track) preloadBand(c)
  }, [c, track])
  const [rate, setSpeed] = useState(previous?.rate ?? 1)
  const [loop, setRepeat] = useState(previous?.loop ?? false)
  const [lead, setLead] = useState(previous?.lead ?? false)
  const [levels, setLevels] = useState(previous?.levels ?? initialLevels)
  const [error, setError] = useState('')
  const [completed, setCompleted] = useState<number | null>(null)
  const [ended, setEnded] = useState(false)
  const [liveHits, setLiveHits] = useState(0)
  const [summary, setSummary] = useState<TakeSummary | null>(null)
  const [partCount, setPartCount] = useState('')
  const noteGuide = useMemo(() => passageCues(s.blocks), [s.blocks])
  const reading = useRef<TakeMeter | null>(null)
  const micConnected = useRef(s.mic.on)
  micConnected.current = s.mic.on
  const [adjusting, setAdjusting] = useState(false)
  const range = regionFor(c, cues, day, scope, custom)
  const [showTab, setShowTab] = useState(previous?.showTab ?? true)
  useLayoutEffect(() => {
    s.jamMemory.current = {
      id: s.lessonId,
      cues,
      clipTempo,
      scope,
      custom,
      position,
      rate,
      loop,
      lead,
      levels,
      showTab,
    }
  })
  useEffect(() => {
    if (s.jamStart !== null) s.setJamStart(null)
  }, [])
  const waveform = useMemo(() => track?.peaks ?? practiceWave(c), [track, c])
  const runtime = useRef<JamClock | null>(null)
  const version = useRef(0),
    raf = useRef(0)
  const covering = useRef(position <= range.from + 0.03)
  const location = useRef(position)
  const paid = useRef(false)
  const scrubbing = useRef(false)
  const latestLevels = useRef(levels)
  latestLevels.current = levels
  const at = Math.max(range.from, Math.min(position, range.to - 0.0001))
  const current = cueAt(cues, at)
  const follow = currentWindow(c, cues, at, clipTempo)
  const phrase = useMemo(
    () => followPhrase(c, follow, track, clipTempo),
    [c, track, clipTempo, follow.first, follow.count, follow.from, follow.to],
  )
  const tick = clamp(
    ((position - follow.from) * phrase.ticks) / (follow.to - follow.from),
    0,
    phrase.ticks - 0.005,
  )
  const active = phrase.notes.findIndex((n) => n.tick <= tick + 0.0001 && n.tick + n.length > tick)
  const activeNote = phrase.notes[active]
  const solo = track ? undefined : levels.solo
  const customBand = !track && chart.players.some((p) => (levels.strips?.[p] ?? 100) !== 100)
  const chosen = solo
    ? undefined
    : Object.keys(jamPresets).find((key) => {
        if (key === 'Full mix' && customBand) return false
        const [a, b] = jamPresets[key as MixPreset]
        return a === levels.bass && b === levels.band
      })
  const cancel = useCallback(() => {
    version.current++
    cancelAnimationFrame(raf.current)
    if (runtime.current) engine.stopTrack()
    runtime.current = null
    s.jamHit.current = null
    reading.current = null
    setPlaying(false)
    setPreparing(false)
    setJamPlaying(false)
    setCount(0)
  }, [setJamPlaying])
  useLayoutEffect(() => {
    const hide = () => {
      if (document.hidden) cancel()
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      cancel()
      document.removeEventListener('visibilitychange', hide)
    }
  }, [cancel])
  useEffect(() => {
    if (s.overlay) cancel()
  }, [cancel, s.overlay])
  const priorCues = useRef(cues),
    priorTempo = useRef(clipTempo),
    priorTrack = useRef(track)
  useEffect(() => {
    if (priorCues.current !== cues || priorTempo.current !== clipTempo) {
      const editing = track === priorTrack.current && clipTempo === priorTempo.current
      const nextScope = scope === 'song' && !priorTempo.current ? 'song' : home
      priorCues.current = cues
      priorTempo.current = clipTempo
      priorTrack.current = track
      cancel()
      resetRun()
      if (editing) {
        move(range.from)
      } else {
        setLevels((current) => ({ ...current, solo: undefined }))
        setCustom(clip ? whole : daySpan)
        setScope(nextScope)
        move(nextScope === 'song' ? 0 : daySpan.from)
        setRepeat(false)
      }
    }
  }, [cues, clipTempo])

  function resetRun() {
    setEnded(false)
    setCompleted(null)
    setError('')
    setSummary(null)
    setPartCount('')
    setLiveHits(0)
    covering.current = true
    paid.current = false
  }
  function move(seconds: number) {
    location.current = seconds
    setPosition(seconds)
  }
  function changeLevels(next: Partial<Levels>) {
    const updated = { ...latestLevels.current, ...next }
    latestLevels.current = updated
    setLevels(updated)
    if (runtime.current)
      engine.adjustMix(renderMix(updated, !!track), instrumentLevels(updated, !!track))
  }
  function preset(name: MixPreset) {
    const [bass, band] = jamPresets[name]
    changeLevels({
      bass,
      band,
      solo: undefined,
      ...(name === 'Full mix' && !track ? { strips: {} } : {}),
    })
  }
  function audition(part: Part) {
    changeLevels({ solo: solo === part ? undefined : part })
  }
  function setStrip(part: Part, value: number) {
    changeLevels({
      strips: { ...levels.strips, [part]: value },
      solo: value && solo === part ? solo : undefined,
      band: levels.band || (value ? 100 : 0),
    })
  }
  async function start(
    at = location.current,
    override: Partial<JamOptions> = {},
    audioScope: Scope = scope,
  ) {
    cancel()
    setError('')
    setEnded(false)
    setSummary(null)
    setLiveHits(0)
    const window = override.range ?? range
    const initial = at >= window.to - 0.004 || at < window.from ? window.from : at
    if (initial <= window.from + 0.03) covering.current = true
    move(initial)
    setPlaying(true)
    setJamPlaying(true)
    const token = version.current
    try {
      const waiting = globalThis.setTimeout(() => {
        if (version.current === token) setPreparing(true)
      }, 180)
      try {
        const [_, ready] = await Promise.all([
          engine.audioReady(),
          track
            ? true
            : Promise.race([
                bandReady(c),
                new Promise<false>((resolve) => globalThis.setTimeout(() => resolve(false), 2400)),
              ]),
        ])
        if (token !== version.current) return
        setFallback(!ready)
        setPreparing(false)
      } finally {
        clearTimeout(waiting)
      }
      const opts = {
        chapter: c,
        track,
        cues,
        clipTempo,
        range: window,
        rate,
        levels: latestLevels.current,
        loop,
        count: lead && initial === window.from,
        ...override,
      }
      const run = new JamClock(opts, initial)
      runtime.current = run
      let previousCycle = 0
      const lag = s.course.progress.latency / 1000
      const cycleSize = window.to - window.from
      if (s.mic.on) {
        reading.current = new TakeMeter(noteGuide, { from: initial, to: window.to }, opts.rate)
        s.jamHit.current = (midi, when) => {
          const meter = reading.current
          if (!meter || !micConnected.current || token !== version.current) return
          const time = run.musicalTime(when - lag) - previousCycle * cycleSize
          meter.add(time, midi)
          setLiveHits(meter.count)
        }
      }
      const advance = () => {
        if (token !== version.current) return
        try {
          const point = run.position()
          move(point.seconds)
          setCount(point.count)
          // Give the detector a final window to resolve a low E at the end.
          if (
            point.done &&
            reading.current &&
            run.musicalTime(engine.clock()) < window.to + (Math.max(0, lag) + 0.125) * opts.rate
          ) {
            raf.current = requestAnimationFrame(advance)
            return
          }
          if (point.cycles > previousCycle) {
            if (reading.current && micConnected.current) {
              const view = reading.current.summary()
              if (view.total) setSummary(view)
              if (!point.done) {
                reading.current = new TakeMeter(noteGuide, window, opts.rate)
                setLiveHits(0)
              }
            }
            const requirement =
              !clip &&
              (audioScope === 'song' ||
                audioScope === 'day' ||
                (day !== 6 && typeof audioScope === 'number' && c.sections[audioScope].day === day))
            if (requirement && covering.current && !paid.current) {
              const pass = s.course.markPassage(
                s.lessonId,
                s.study.first,
                s.study.last,
                typeof audioScope === 'number' ? audioScope : null,
              )
              if (pass.complete) setCompleted(pass.xp)
              else setPartCount(pass.covered + ' of ' + pass.total + ' sections played')
              paid.current = true
            }
            covering.current = true
            previousCycle = point.cycles
          }
          if (point.done) {
            cancel()
            setEnded(true)
            return
          }
          raf.current = requestAnimationFrame(advance)
        } catch (err) {
          fail(err)
        }
      }
      advance()
    } catch (err) {
      if (token === version.current) fail(err)
    }
  }
  function fail(error: unknown) {
    cancel()
    engine.stopTrack()
    setError(error instanceof Error ? error.message : 'Playback stopped. Try a shorter selection.')
  }
  function toggle() {
    if (playing) cancel()
    else void start()
  }
  function changeScope(value: Scope, region = custom) {
    cancel()
    resetRun()
    setScope(value)
    const repeat = value === 'range' || (scope !== 'range' && loop)
    if (value === 'range') setCustom(region)
    setRepeat(repeat)
    const newRange = regionFor(c, cues, day, value, region)
    move(newRange.from)
    if (playing) void start(newRange.from, { range: newRange, loop: repeat }, value)
  }
  function seek(point: number, restart = playing) {
    const pos = clamp(point, range.from, range.to)
    cancel()
    move(pos)
    setEnded(false)
    setSummary(null)
    covering.current = pos <= range.from + 0.03
    if (restart && pos < range.to) void start(pos, { count: false })
  }
  function jumpToBlock(at: number) {
    if (scope !== 'range' && at >= range.from && at < range.to) {
      seek(at)
      return
    }
    cancel()
    resetRun()
    setScope('song')
    setRepeat(false)
    move(at)
    covering.current = at < 0.03
    if (playing) void start(at, { range: whole, count: false, loop: false }, 'song')
  }
  function beginScrub() {
    scrubbing.current = playing
    if (playing) cancel()
  }
  function endScrub() {
    const wasPlaying = scrubbing.current
    scrubbing.current = false
    if (wasPlaying) void start(location.current, { count: false })
  }
  function tempo(value: number) {
    setSpeed(value)
    if (playing) void start(location.current, { rate: value, count: false })
  }
  function repeat() {
    setRepeat(!loop)
    if (playing) void start(location.current, { loop: !loop, count: false })
  }
  function nextSection(delta: number) {
    if (clip) {
      const step = (60 / clipTempo) * c.song.meter * (c.song.meter === 4 ? 2 : 1)
      seek(clamp(follow.from + step * delta, range.from, range.to - 0.01))
      return
    }
    const base = typeof scope === 'number' ? scope : current
    changeScope((base + delta + c.sections.length) % c.sections.length)
  }
  const blockIndex = s.blocks.findIndex((item) => item.anchor === follow.first)
  function useBar() {
    if (blockIndex < 0) return
    cancel()
    s.chooseBlock(blockIndex)
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        s.overlay ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      )
        return
      if (e.code === 'Space') {
        if (!playing && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible'))
          return
        e.preventDefault()
        if (!e.repeat) toggle()
      } else if (e.key === 'Escape') cancel()
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        seek(location.current + (e.key === 'ArrowRight' ? 5 : -5))
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })
  return {
    track,
    cues,
    clip,
    clipTempo,
    blockIndex,
    length,
    daySpan,
    range,
    scope,
    changeScope,
    position,
    playing,
    rate,
    loop,
    lead,
    setLead,
    levels,
    changeLevels,
    preset,
    chosen,
    chart,
    solo,
    audition,
    setStrip,
    preparing,
    fallback,
    adjusting,
    setAdjusting,
    tempo,
    repeat,
    seek,
    beginScrub,
    endScrub,
    toggle,
    cancel,
    nextSection,
    activeNote,
    count,
    jumpToBlock,
    liveHits,
    summary,
    partCount,
    showTab,
    setShowTab,
    waveform,
    current,
    follow,
    phrase,
    tick,
    useBar,
    error,
    completed,
    ended,
    custom,
  }
}
export type Jam = ReturnType<typeof useJam>
