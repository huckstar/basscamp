import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { type Overlay } from './components/Layout'
import { segmentOf, songs, type Segment, type Song, midiName } from './music/course'
import type { ProgressStore } from './cloud/store'
import { useProgress, resumeDay, type Mode, type Input, passScore } from './progress'
import { newLibraryLink, sharedSong } from './chapters/share'
import { chapters } from './chapters/arrangements'
import { dayKey, sectionClip, type Clip } from './chapters/score'
import { detectedClip, studyBlocks } from './chapters/timeline'
import type { JamMemory } from './audio/useJam'
import { useRecordings } from './audio/useRecordings'
import { useBassInput } from './music/mic'
import * as engine from './music/engine'
import { planFingers } from './music/fingers'
import { Judge, passes, type Result, type Judgement } from './music/judge'

type Playback = {
  zero: number
  seconds: number
  rate: number
  cycle: number
  completedCycles: number
  queued: number
  loop: boolean
  judge?: Judge
  duration: number
  lag: number
  paid?: boolean
}
type Notice = { title: string; amount: number }
type Feedback = { right: boolean; label: string; time: number }
export type Popover = 'part' | 'speed' | null
const noGrades: Record<number, Judgement> = {}
const rateDefault = (s: Song) =>
  s.level === 'Beginner' ? 0.75 : s.level === 'Intermediate' ? 0.7 : 0.6
const cleanTransport = { position: 0, cycle: 0 }
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x))

export function useStudio(store: ProgressStore) {
  const course = useProgress(store)
  const mic = useBassInput()
  const { stop: stopMicrophone, status: micStatus } = mic
  const { update } = course
  const [invitation, setInvitation] = useState(() => sharedSong(window.location.search))
  const [base, setSong] = useState(
    () => invitation ?? songs.find((s) => s.id === course.progress.lastSong) ?? songs[0],
  )
  const leaveInvitation = useCallback(() => {
    setInvitation(undefined)
    const url = new URL(window.location.href)
    if (url.searchParams.has('play') || url.searchParams.has('library')) {
      url.searchParams.delete('play')
      url.searchParams.delete('library')
      try {
        window.history.replaceState(null, '', url.href)
      } catch {
        /* local file URLs can be read-only */
      }
    }
  }, [])
  const chapter = chapters[songs.indexOf(base)]
  const recordings = useRecordings(chapter)
  const blocks = useMemo(
    () => studyBlocks(chapter, recordings.cues, recordings.track, recordings.clipTempo),
    [chapter, recordings.track, recordings.cues, recordings.clipTempo],
  )
  const rehearsed = recordings.track
    ? (recordings.entry?.drilled ?? [])
    : (course.progress.phrases?.[base.id] ?? [])
  // Never switch the playing exercise beneath a learner when another
  // device syncs a newer resume position. Apply it when opening the song.
  const [day, setDay] = useState(() => resumeDay(course.progress, base.id))
  const study = chapter.days[day]
  const lessonId = dayKey(chapter, day)
  const history = course.progress.lessons[lessonId]
  const [alternate, setAlternate] = useState<Clip | null>(null)
  const clip = useMemo(() => alternate ?? sectionClip(chapter, day), [alternate, chapter, day])
  const song = clip.song
  const blockIndex = alternate?.blockIndex ?? -1
  const block = blocks[blockIndex]
  const nextBlock = blocks[blockIndex + 1]
  const thisDay =
    !block || (block.section >= 0 && (day === 6 || chapter.sections[block.section].day === day))
  const chain =
    !!block &&
    !!nextBlock &&
    (day === 6 ||
      block.section === nextBlock.section ||
      (thisDay && nextBlock.section >= 0 && chapter.sections[nextBlock.section].day === day))
  const [jamming, setJamming] = useState(day === 6 || !!invitation)
  const [jamPlaying, setJamPlaying] = useState(false)
  const jamMemory = useRef<JamMemory | null>(null)
  const [dayPlay, setDayPlay] = useState(0)
  const requestDayPlay = () => {
    leaveInvitation()
    jamMemory.current = null
    setDayPlay((d) => d + 1)
  }
  const [jamStart, setJamStart] = useState<number | null>(null)
  const [mode, setMode] = useState<Mode>('Listen')
  const [section, setSection] = useState<Segment>(0)
  const [overlay, setOverlay] = useState<Overlay>(() => {
    if (invitation) return null
    if (newLibraryLink(window.location.search)) return 'library'
    return new URLSearchParams(window.location.search).get('guide') === 'fingers' ? 'fingers' : null
  })
  const [pop, setPop] = useState<Popover>(null)
  const [listenSpeed, setListenSpeed] = useState(1)
  const [speed, setSpeed] = useState(() => rateDefault(song))
  const [loop, setLoop] = useState(false)
  const [metro, setMetro] = useState(false)
  const [names, setNames] = useState(false)
  const [neck, setNeck] = useState(false)
  const [mix, setMix] = useState(engine.defaultMix)
  const [playing, setPlaying] = useState(false)
  const [transport, setTransport] = useState(cleanTransport)
  const [step, setStep] = useState(0)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [issue, setIssue] = useState('')
  const [popTime, setPopTime] = useState(0)
  const run = useRef<Playback | null>(null)
  const jamHit = useRef<null | ((midi: number, when: number) => void)>(null)
  const frame = useRef(0),
    version = useRef(0),
    inputGuard = useRef(0)
  const sought = useRef(false)
  const phrase = useMemo(() => segmentOf(song, section), [song, section])
  const currentSpeed = mode === 'Listen' ? listenSpeed : speed
  const pulse = 60 / (song.bpm * currentSpeed)
  const input: Input = mic.on ? 'mic' : 'tap'
  const { position, cycle } = transport
  const hands = useMemo(() => planFingers(song.notes, phrase, cycle), [song, phrase, cycle])
  const challenge = mode === 'Challenge'
  const practice = mode === 'Practice'
  const note = phrase.notes[Math.min(step, phrase.notes.length - 1)]
  const count = position < 0 ? Math.ceil(-position / 4) : 0
  const scoreboard = run.current?.judge?.snapshot(cycle)
  const grades = scoreboard?.grades ?? noGrades
  const liveMix = { bass: challenge ? 0 : mix.bass, kit: mix.kit, click: metro ? mix.click : 0 }
  const looping = useRef(loop)
  looping.current = loop

  const stop = useCallback((reset = false) => {
    version.current++
    cancelAnimationFrame(frame.current)
    engine.stopTrack()
    engine.stopPreview()
    run.current = null
    setPlaying(false)
    if (reset) {
      setTransport(cleanTransport)
      sought.current = false
    }
  }, [])
  const clearState = useCallback(() => {
    stop(true)
    setFeedback(null)
    setNotice(null)
    setResult(null)
    setStep(0)
    setIssue('')
    setPop(null)
  }, [stop])
  const select = useCallback(
    (s: Song, dayIndex?: number) => {
      if (dayIndex !== undefined || s !== base || overlay === 'library' || overlay === 'result') {
        leaveInvitation()
        jamMemory.current = null
        setAlternate(null)
        setJamming((dayIndex ?? resumeDay(course.progress, s.id)) === 6)
        setJamPlaying(false)
        setJamStart(null)
        clearState()
        setSection(0)
        setMode('Listen')
        setSong(s)
        setDay(dayIndex ?? resumeDay(course.progress, s.id))
        setSpeed(rateDefault(s))
        setListenSpeed(1)
        setLoop(false)
        setNames(false)
        update({
          lastSong: s.id,
          ...(dayIndex !== undefined
            ? { chapterDays: { ...course.progress.chapterDays, [s.id]: dayIndex } }
            : {}),
        })
      }
      setOverlay(null)
      window.scrollTo({ top: 0, behavior: 'instant' })
    },
    [base, overlay, clearState, update, course.progress, leaveInvitation],
  )
  const open = useCallback(
    (target: Overlay) => {
      setPop(null)
      if (!target) {
        if (micStatus === 'requesting') stopMicrophone()
        if (overlay === 'result') {
          clearState()
        }
        if (
          overlay === 'tuner' ||
          overlay === 'guide' ||
          overlay === 'fingers' ||
          overlay === 'read' ||
          overlay === 'connect'
        ) {
          engine.stopPreview()
          inputGuard.current = performance.now() + 250
        }
        setOverlay(null)
        return
      }
      if (target !== 'mix' || challenge) {
        stop(challenge)
        if (challenge) setFeedback(null)
      }
      setOverlay(target)
    },
    [overlay, micStatus, stopMicrophone, stop, challenge, clearState],
  )
  const selectDay = useCallback(
    (d: number, continueJam = false) => {
      leaveInvitation()
      clearState()
      jamMemory.current = null
      setAlternate(null)
      setSection(0)
      setMode('Listen')
      setOverlay(null)
      setJamming(d === 6 || continueJam)
      setJamPlaying(false)
      setJamStart(null)
      setSpeed(rateDefault(base))
      setListenSpeed(1)
      setLoop(false)
      setDay(d)
      update({ lastSong: base.id, chapterDays: { ...course.progress.chapterDays, [base.id]: d } })
      window.scrollTo({ top: 0, behavior: 'instant' })
    },
    [clearState, base, course.progress.chapterDays, update, leaveInvitation],
  )
  function goJam() {
    if (!jamming) clearState()
    setMode('Listen')
    setJamming(true)
    setOverlay(null)
  }
  function useExcerpt(next: Clip | null, at: number | null = null, toPractice = false) {
    clearState()
    setJamStart(at)
    setJamming(false)
    setJamPlaying(false)
    setOverlay(null)
    setMode(toPractice ? 'Practice' : 'Listen')
    setSection(0)
    setAlternate(next)
    setListenSpeed(0.8)
    setLoop(false)
  }
  // A practice draft belongs to one source and timeline. Returning to a
  // different file or re-aligning its sections invalidates the draft.
  useEffect(() => {
    setAlternate(null)
    setJamStart(null)
    setSection(0)
    setStep(0)
  }, [recordings.cues, recordings.clipTempo])
  function chooseBlock(index: number, toPractice = true) {
    const item = blocks[index]
    if (!item) return
    const f = item.window
    const selected = recordings.track
      ? detectedClip(chapter, day, f, item.phrase)
      : sectionClip(chapter, day, f.first, f.count)
    if (!selected) return
    useExcerpt({ ...selected, blockIndex: index, label: item.label }, f.from, toPractice)
  }
  function chooseMode(next: Mode) {
    setJamming(false)
    setJamPlaying(false)
    if (jamming || next !== mode || overlay === 'result' || notice) {
      clearState()
      setMode(next)
      if (next === 'Challenge') {
        setSection(0)
        setLoop(false)
      }
    }
    setOverlay(null)
  }
  function part(next: Segment) {
    if (song.notes.length < 2) next = 0
    clearState()
    setSection(next)
    setOverlay(null)
  }
  function setTempo(v: number) {
    const value = clamp(Math.round(v * 100), 40, 125) / 100
    // Keep the same musical position when live tempo changes. Discard the
    // previously queued voices and reschedule the remaining notes.
    const state = run.current
    if (!challenge && state && value !== currentSpeed) {
      const at = clamp(
        (engine.heardTime() - state.zero) / state.seconds - state.cycle * phrase.ticks,
        0,
        phrase.ticks - 0.01,
      )
      const seconds = 15 / (song.bpm * value)
      engine.newTrack(liveMix)
      state.rate = value
      state.seconds = seconds
      state.zero = engine.clock() + 0.009 - at * seconds
      state.duration = phrase.ticks * seconds
      // Keep the plucking pattern continuous when the audio clock restarts.
      state.completedCycles += state.cycle
      state.cycle = 0
      state.queued = 1
      engine.queue(song, phrase, state.zero, seconds, at)
    } else if (playing && !state) stop()
    if (challenge) {
      stop(true)
      setFeedback(null)
    }
    if (mode === 'Listen') setListenSpeed(value)
    else setSpeed(value)
  }
  function toggleLoop() {
    if (run.current) run.current.loop = !loop
    setLoop(!loop)
  }
  function awardStage() {
    const amount = section === 0 && thisDay ? course.award(lessonId, mode) : 0
    if (practice && section === 0 && block && !rehearsed.includes(block.anchor)) {
      if (recordings.track) recordings.mark(block.anchor)
      else
        update({ phrases: { ...course.progress.phrases, [base.id]: [...rehearsed, block.anchor] } })
    }
    const title = section
      ? 'Section complete'
      : practice
        ? block
          ? 'Phrase complete!'
          : 'Every note played!'
        : 'Riff complete'
    setNotice({ title, amount })
  }
  function advance() {
    if (section > 0) {
      part(section === 1 ? 2 : 0)
      return
    }
    if (mode === 'Listen') chooseMode('Practice')
    else if (chain) chooseBlock(blockIndex + 1)
    else goJam()
  }
  function feedbackFor(label: string, right: boolean) {
    setFeedback({ right, label, time: performance.now() })
  }
  function pick(index: number) {
    if (challenge) return
    if (practice && step === phrase.notes.length) return
    const n = phrase.notes[index]
    if (!n) return
    if (!practice) {
      stop()
      setNotice(null)
      sought.current = index > 0
      setTransport({ position: n.tick, cycle: 0 })
    }
    inputGuard.current = performance.now() + 640
    engine.preview(n.midi, 0.49, n.technique)
  }
  function skip(direction: number) {
    const here = position
    const target =
      direction > 0
        ? phrase.notes.findIndex((n) => n.tick > here + 0.02)
        : phrase.notes.findLastIndex((n) => n.tick < here - 0.02)
    pick(target < 0 ? (direction > 0 ? 0 : phrase.notes.length - 1) : target)
  }
  function practiceHit(midi: number, source: Input) {
    if (!practice || step >= phrase.notes.length || overlay) return
    if (source === 'mic' && performance.now() < inputGuard.current) return
    if (source === 'tap') {
      inputGuard.current = performance.now() + 390
      engine.preview(midi, 0.31)
    }
    if (midi !== note.midi) {
      feedbackFor(`That’s ${midiName(midi)}. Try ${midiName(note.midi)}.`, false)
      return
    }
    feedbackFor(`Nice! ${midiName(midi)}`, true)
    setStep(step + 1)
    if (step + 1 === phrase.notes.length) {
      awardStage()
      engine.successSound()
    } else setTransport({ position: phrase.notes[step + 1].tick, cycle: 0 })
  }
  function hit(midi?: number, time?: number) {
    const state = run.current
    if (!state?.judge) return
    if ((midi === undefined) !== (state.judge.input === 'tap')) return
    if (midi === undefined) setPopTime(performance.now())
    const elapsed = (time ?? engine.heardTime()) - state.zero - state.lag
    const target = state.judge.hit(elapsed, midi)
    if (!target) {
      if (elapsed > 0 && elapsed < state.duration * passes) feedbackFor('Between notes', false)
      return
    }
    const g = target.grade!
    if (g.kind === 'wrong')
      feedbackFor(`${midiName(midi!)} • aim for ${midiName(target.note.midi)}`, false)
    else
      feedbackFor(
        g.kind === 'perfect' ? 'Perfect!' : g.delta < 0 ? 'A little early' : 'A little late',
        true,
      )
    if (midi === undefined)
      engine.preview(
        target.note.midi,
        Math.min(0.43, target.note.length * state.seconds),
        target.note.technique,
        mix.bass / 100,
      )
  }
  mic.handler.current = (value) => {
    if (!value.pitch || overlay) return
    if (jamming) {
      jamHit.current?.(value.pitch.midi, value.when)
      return
    }
    if (practice) practiceHit(value.pitch.midi, 'mic')
    if (challenge) hit(value.pitch.midi, value.when)
  }

  function finishChallenge(state: Playback) {
    const final = state.judge!.finish(state.rate)
    // Custom excerpts don't overwrite personal bests on the daily challenge.
    final.amount = block ? 0 : course.award(lessonId, 'Challenge', final)
    stop(true)
    setFeedback(null)
    setResult(final)
    setOverlay('result')
    if (final.score >= passScore) engine.successSound(true)
  }
  function nextFrame() {
    const state = run.current
    if (!state) return
    const now = engine.heardTime()
    const elapsed = now - state.zero
    const { duration, judge, seconds } = state
    const current = Math.max(0, Math.floor(elapsed / duration))
    if (judge) {
      judge.tick(elapsed - state.lag)
      if (
        elapsed >=
        passes * duration + Math.max(0.03, state.lag + (judge.input === 'mic' ? 0.14 : 0.02))
      ) {
        finishChallenge(state)
        return
      }
    } else if (current > state.cycle) {
      if (!state.paid && !sought.current) {
        awardStage()
        state.paid = true
      }
      sought.current = false
      if (!state.loop) {
        stop(true)
        return
      }
      state.cycle = current
    }
    if (!judge && state.loop && elapsed >= state.queued * duration - 0.19) {
      engine.queue(song, phrase, state.zero + state.queued * duration, seconds)
      state.queued++
    }
    const visible = judge ? Math.min(current, passes - 1) : current
    const t = Math.min(phrase.ticks - 0.01, (elapsed - visible * duration) / seconds)
    setTransport({ position: Math.max(-16, t), cycle: state.completedCycles + visible })
    frame.current = requestAnimationFrame(nextFrame)
  }
  async function start(rate = currentSpeed) {
    if (practice) return
    if (playing) {
      stop(challenge)
      if (challenge) setFeedback(null)
      return
    }
    const offset = challenge ? 0 : Math.max(0, position)
    stop()
    setIssue('')
    setFeedback(null)
    setNotice(null)
    setOverlay(null)
    setPop(null)
    setPlaying(true)
    const id = version.current
    try {
      await engine.audioReady()
      if (version.current !== id) return
      engine.newTrack(liveMix)
      const seconds = 15 / (song.bpm * rate)
      const duration = phrase.ticks * seconds
      const zero = engine.clock() + 0.045 + (challenge ? 16 * seconds : 0) - offset * seconds
      const judge = challenge ? new Judge(phrase, seconds, input) : undefined
      engine.queue(song, phrase, zero, seconds, offset)
      if (judge) {
        engine.countIn(zero, seconds, 4)
        for (let round = 1; round < passes; round++)
          engine.queue(song, phrase, zero + duration * round, seconds)
      }
      const lag = challenge && input === 'mic' ? course.progress.latency / 1000 : 0
      run.current = {
        zero,
        seconds,
        rate,
        cycle: 0,
        completedCycles: challenge ? 0 : cycle,
        judge,
        duration,
        queued: 1,
        loop: looping.current,
        lag,
      }
      nextFrame()
    } catch (e) {
      if (id !== version.current) return
      stop(true)
      setIssue(e instanceof Error ? e.message : 'Could not start audio. Try another browser.')
    }
  }
  function retry(rate = speed) {
    setResult(null)
    setSpeed(rate)
    void start(rate)
  }
  useEffect(() => {
    engine.adjustMix({ bass: challenge ? 0 : mix.bass, kit: mix.kit, click: metro ? mix.click : 0 })
  }, [mix, metro, challenge])
  useEffect(() => {
    if (!mic.on && run.current?.judge?.input === 'mic') {
      stop(true)
      setIssue('Microphone disconnected. Reconnect it or try tap mode.')
    }
  }, [mic.on])
  useEffect(() => {
    if (!feedback) return
    const time = setTimeout(() => setFeedback(null), practice ? 1600 : 750)
    return () => clearTimeout(time)
  }, [feedback, practice])
  useEffect(() => {
    const keyboard = (event: KeyboardEvent) => {
      if (
        jamming ||
        overlay ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLSelectElement
      )
        return
      if (event.key === 'Escape') {
        if (pop) setPop(null)
        else if (playing) stop(challenge)
        return
      }
      if (event.code === 'Space') {
        const focus = event.target
        if (
          focus instanceof HTMLButtonElement &&
          focus.matches(':focus-visible') &&
          !playing &&
          !focus.closest('.transport-mid') &&
          !focus.closest('.tap-pad')
        )
          return
        event.preventDefault()
        if (event.repeat) return
        if (challenge && playing && input === 'tap') hit()
        else if (practice) pick(step)
        else void start()
      } else if ((event.key === 'ArrowRight' || event.key === 'ArrowLeft') && mode === 'Listen') {
        event.preventDefault()
        skip(event.key === 'ArrowRight' ? 1 : -1)
      }
    }
    document.addEventListener('keydown', keyboard)
    return () => document.removeEventListener('keydown', keyboard)
  })
  useEffect(() => {
    void engine.preload()
    const hide = () => {
      if (document.hidden) stop(true)
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      version.current++
      cancelAnimationFrame(frame.current)
      engine.stopTrack()
      engine.stopPreview()
    }
  }, [])
  return {
    course,
    base,
    chapter,
    day,
    study,
    lessonId,
    history,
    alternate,
    clip,
    selectDay,
    useExcerpt,
    recordings,
    blocks,
    blockIndex,
    block,
    chooseBlock,
    chain,
    rehearsed,
    jamMemory,
    invitation,
    goJam,
    jamming,
    jamPlaying,
    setJamPlaying,
    jamStart,
    setJamStart,
    requestDayPlay,
    dayPlay,
    mic,
    jamHit,
    mode,
    song,
    phrase,
    hands,
    section,
    position: practice ? note.tick : position,
    cycle,
    currentSpeed,
    pulse,
    playing,
    play: () => void start(),
    stop,
    select,
    open,
    overlay,
    chooseMode,
    part,
    skip,
    pick,
    setTempo,
    pop,
    setPop,
    loop,
    toggleLoop,
    metro,
    setMetro,
    mix,
    setMix,
    notice,
    advance,
    practiceHit,
    step,
    feedback,
    note,
    count,
    hit,
    scoreboard,
    grades,
    result,
    challenge,
    practice,
    input,
    issue,
    retry,
    names,
    setNames,
    popTime,
    neck,
    setNeck,
  }
}
export type Studio = ReturnType<typeof useStudio>
