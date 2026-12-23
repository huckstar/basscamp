import { useState, useEffect, useMemo, useRef, type CSSProperties } from 'react'
import {
  ArrowRight,
  Check,
  CircleHelp,
  Drum,
  Guitar,
  Hand,
  Headphones,
  Lightbulb,
  Play,
  RotateCcw,
  Square,
  X,
} from 'lucide-react'
import type { Studio } from '../useStudio'
import { lessonFor } from '../chapters/topics'
import { barPhrase, type Bar } from '../chapters/score'
import { Judge, passes, type Judgement, type Result } from '../music/judge'
import { passScore } from '../progress'
import { midiName } from '../music/course'
import { planFingers, strokeKey, strokes, type HandCue } from '../music/fingers'
import * as engine from '../music/engine'
import { Dialog } from './Layout'

type Playback = 'listen' | 'tap' | null
type Run = { judge: Judge; zero: number }
type RhythmProps = {
  bar: Bar
  position: number
  running: boolean
  grades?: Record<number, Judgement>
  hands?: HandCue[]
}
function RhythmGrid({ bar, position, running, grades, hands }: RhythmProps) {
  // In a shuffle the "&" is the last triplet subdivision. Draw it at its
  // real location on the audio clock rather than lining it up halfway.
  const swing = bar.kit === 'swing'
  const subdivisions = swing ? ['', 'trip', '&'] : ['', 'e', '&', 'a']
  const desc = bar.notes
    .map(
      (n, index) =>
        midiName(n.midi) +
        (hands ? ' (' + strokes[hands[index].stroke].mark + ')' : '') +
        ' on beat ' +
        (Math.floor(n.tick / 4) + 1) +
        ' ' +
        subdivisions[Math.round(((n.tick % 4) * subdivisions.length) / 4)],
    )
    .join(', ')
  return (
    <div
      className={'beat-grid' + (swing ? ' swung' : '')}
      role="img"
      aria-label={'One bar. ' + desc}
      style={{ '--meter': bar.meter } as CSSProperties}
    >
      {Array.from({ length: bar.meter }, (_, beat) => (
        <div
          key={beat}
          className={'one-beat' + (running && Math.floor(position / 4) === beat ? ' now' : '')}
        >
          {subdivisions.map((text, i) => {
            const at = 4 * (beat + i / subdivisions.length)
            const index = bar.notes.findIndex((n) => Math.abs(n.tick - at) < 0.1)
            const grade = grades?.[index]?.kind
            const live = running && position >= at && position < at + 4 / subdivisions.length
            return (
              <span
                key={i}
                className={[index >= 0 ? 'attack' : '', grade, live ? 'sounding' : ''].join(' ')}
              >
                <b>{text || beat + 1}</b>
                <i>
                  {grade === 'miss' ? <X /> : grade ? <Check /> :
                    hands && index >= 0 ? strokes[hands[index].stroke].mark : null}
                </i>
              </span>
            )
          })}
        </div>
      ))}
    </div>
  )
}
export function LessonDialog({ studio: s }: { studio: Studio }) {
  const { chapter, study, day, course } = s
  const section = chapter.sections[study.section]
  const lesson = lessonFor(chapter, day)
  const index = section.first + study.bar
  const bar = chapter.bars[index]
  const hands = useMemo(() => planFingers(bar.notes), [bar])
  const phrase = useMemo(() => barPhrase(chapter, index, 1), [chapter, index])
  const [step, setStep] = useState(s.overlay === 'rhythm' ? 1 : 0)
  const [order] = useState(() => {
    const list = [0, 1, 2]
    for (let i = list.length - 1; i > 0; i--) {
      const pick = Math.floor(Math.random() * (i + 1))
      ;[list[i], list[pick]] = [list[pick], list[i]]
    }
    return list
  })
  const [choice, setChoice] = useState<number>()
  const [amount, setAmount] = useState(0)
  const [tempo, setTempo] = useState(Math.min(bar.bpm, bar.notes.length >= 10 ? 58 : 76))
  const [play, setPlay] = useState<Playback>(null)
  const [tick, setTick] = useState(0)
  const [round, setRound] = useState(0)
  const [take, setTake] = useState<Result | null>(null)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')
  const task = useRef<Run | null>(null)
  const frame = useRef(0),
    version = useRef(0),
    timer = useRef(0)
  const seconds = 15 / tempo
  const stop = () => {
    version.current++
    cancelAnimationFrame(frame.current)
    clearTimeout(timer.current)
    engine.stopTrack()
    engine.stopPreview()
    task.current = null
    setPlay(null)
    setTick(0)
    setRound(0)
    setFeedback('')
  }
  const change = (next: number) => {
    stop()
    setStep(next)
    if (next !== 1) setTake(null)
    document.querySelector('dialog')?.scrollTo({ top: 0 })
  }
  function tap() {
    const run = task.current
    if (!run) return
    const time = engine.heardTime() - run.zero
    const hit = run.judge.hit(time)
    if (time < -run.judge.window) return
    if (hit)
      engine.preview(hit.note.midi, Math.min(0.27, hit.note.length * seconds), hit.note.technique, 0.72)
    setFeedback(
      hit?.grade?.kind === 'perfect'
        ? 'On time!'
        : hit?.grade
          ? hit.grade.delta < 0
            ? 'Early'
            : 'Late'
          : 'Between notes',
    )
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setFeedback(''), 380)
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!task.current || e.code !== 'Space' || e.ctrlKey || e.metaKey || e.altKey) return
      e.preventDefault()
      if (!e.repeat) tap()
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  })
  useEffect(() => {
    const visibility = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', visibility)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      cancelAnimationFrame(frame.current)
      clearTimeout(timer.current)
      version.current++
      engine.stopTrack()
      engine.stopPreview()
    }
  }, [])
  async function run(mode: NonNullable<Playback>) {
    stop()
    setTake(null)
    setError('')
    if (mode === play) return
    const token = version.current
    setPlay(mode)
    try {
      await engine.audioReady()
      if (token !== version.current) return
      const tapping = mode === 'tap'
      engine.newTrack({ bass: tapping ? 0 : 90, kit: tapping ? 26 : 43, click: 70 })
      const countIn = tapping ? 16 : 0
      const zero = engine.clock() + 0.065 + countIn * seconds
      const judge = tapping ? new Judge(phrase, seconds, 'tap') : null
      if (judge) {
        engine.countIn(zero, seconds, 4)
        task.current = { judge, zero }
      }
      const rounds = tapping ? passes : 2
      const duration = phrase.ticks * seconds
      const example = { ...s.base, kit: bar.kit, meter: bar.meter }
      for (let n = 0; n < rounds; n++) engine.queue(example, phrase, zero + n * duration, seconds)
      const animate = () => {
        if (token !== version.current) return
        const elapsed = engine.heardTime() - zero
        judge?.tick(elapsed)
        if (elapsed >= rounds * duration + 0.035) {
          stop()
          if (judge) {
            const result = judge.finish(tempo / bar.bpm)
            if (result.score >= passScore) {
              result.amount = course.award(s.lessonId, 'Rhythm')
              engine.successSound()
            }
            setTake(result)
          }
          return
        }
        const cycle = Math.min(rounds - 1, Math.max(0, Math.floor(elapsed / duration)))
        setTick(
          Math.max(-countIn, Math.min(phrase.ticks - 0.001, (elapsed - cycle * duration) / seconds)),
        )
        setRound(cycle)
        frame.current = requestAnimationFrame(animate)
      }
      animate()
    } catch {
      stop()
      setError('Could not start the audio. Check your output and try again.')
    }
  }
  const check = (answer: number) => {
    if (choice === 0) return
    setChoice(answer)
    if (answer === 0) {
      setAmount(course.award(s.lessonId, 'Lesson'))
      engine.successSound()
    }
  }
  const feedbackAfter =
    take &&
    (take.score >= passScore
      ? 'In the pocket!'
      : take.extras > 2
        ? 'Let the empty dots go by.'
        : take.misses > 1
          ? 'Try a slower tempo and count the dots out loud.'
          : take.tendency < 0
            ? 'Relax and let the beat arrive.'
            : 'Aim for the start of the dot.')
  const count = tick < 0 ? Math.ceil(-tick / 4) : 0
  const status = task.current?.judge.snapshot(round)
  return (
    <Dialog
      title={lesson.title}
      name="daily-lesson"
      eyebrow={'Day ' + (day + 1) + ' · ' + study.title}
      close={() => s.open(null)}
    >
      <div className="lesson-stages">
        {['Learn', 'Tap it', 'Quick check'].map((label, i) => (
          <button key={label} aria-pressed={i === step} onClick={() => change(i)}>
            <b>
              {(i === 2 && choice === 0) || (i === 1 && s.history?.Rhythm) ? <Check size={14} /> : i + 1}
            </b>
            {label}
          </button>
        ))}
      </div>
      {step === 0 && (
        <>
          <p className="explanation">{lesson.explain}</p>
          <div className="application">
            <Lightbulb size={22} fill="#ffdb58" />
            <div>
              <h3>Try it on bass</h3>
              <p>{lesson.tryIt}</p>
            </div>
          </div>
        </>
      )}
      {step === 1 && (
        <p className="explanation">
          After four clicks, tap every filled dot for two rounds. Let the empty dots pass. A score of{' '}
          {passScore}% earns 5 XP.
        </p>
      )}
      {step !== 2 && (
        <>
          <div className="rhythm-example">
            <div className="rhythm-title">
              <b>
                <Drum size={19} />
                {section.name} · Bar {study.bar + 1}
              </b>
              <label>
                {bar.meter}/4 <span>·</span>
                <select
                  value={tempo}
                  aria-label="Rhythm exercise tempo"
                  disabled={!!play}
                  onChange={(e) => setTempo(+e.target.value)}
                >
                  {[...new Set([48, 58, 66, 76, 90, bar.bpm])]
                    .sort((a, b) => a - b)
                    .map((v) => (
                      <option key={v} value={v}>
                        {v} BPM
                      </option>
                    ))}
                </select>
              </label>
            </div>
            <RhythmGrid
              bar={bar}
              position={tick}
              running={!!play}
              grades={status?.grades}
              hands={step === 0 ? hands : undefined}
            />
            {step === 0 && <p className="stroke-key">{strokeKey(hands)}</p>}
            <div className="rhythm-foot">
              <span>
                {play
                  ? count
                    ? `Start in ${count}`
                    : `Round ${round + 1} / 2`
                  : bar.kit === 'swing'
                    ? 'Count in triplets'
                    : 'Count “1 e & a”'}
              </span>
              <button
                className="demo-button"
                disabled={play === 'tap'}
                onClick={() => void run('listen')}
              >
                {play === 'listen' ? <Square size={15} fill="currentColor" /> : <Headphones size={16} />}
                {play === 'listen' ? 'Stop example' : 'Hear example'}
              </button>
            </div>
          </div>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </>
      )}
      {step === 0 && (
        <>
          <h3 className="section-title">In this song</h3>
          <p>{study.action}</p>
          {day === 6 && (
            <div className="form-route" aria-label="Song order">
              {chapter.sections.map((item, i) => (
                <span key={i}>
                  <b>{i + 1}</b>
                  {item.name}
                </span>
              ))}
            </div>
          )}
          <div className="actions">
            <button className="secondary-button" onClick={() => change(2)}>
              Quick check
            </button>
            <button className="solid-button" onClick={() => change(1)}>
              <Hand size={18} />
              Try tapping <ArrowRight size={16} />
            </button>
          </div>
        </>
      )}
      {step === 1 && (
        <>
          {play === 'tap' ? (
            <>
              <div className="tap-score">
                <span>
                  {status?.hits ?? 0} / {phrase.notes.length * passes} hits
                </span>
                <strong>{count ? 'Count in' : feedback || 'Follow the dots'}</strong>
                <button onClick={stop}>Stop</button>
              </div>
              <button
                className="tap-pad"
                onPointerDown={(e) => {
                  e.preventDefault()
                  tap()
                }}
                onClick={(e) => {
                  if (e.detail === 0) tap()
                }}
              >
                {count || (
                  <>
                    Tap <kbd>Space</kbd>
                  </>
                )}
              </button>
            </>
          ) : (
            <>
              {take && (
                <div role="status" className={'tap-result' + (take.score >= passScore ? ' passed' : '')}>
                  <strong>
                    {take.score}% {take.amount ? '· +5 XP' : ''}
                  </strong>
                  <span>{feedbackAfter}</span>
                  <small>
                    {take.perfect + take.good} of {take.targets.length} hits · {take.misses} missed ·{' '}
                    {take.extras} extra
                  </small>
                </div>
              )}
              <button className="solid-button wide" disabled={!!play} onClick={() => void run('tap')}>
                {take ? <RotateCcw size={16} /> : <Play size={16} fill="currentColor" />}
                {take ? 'Try again' : 'Start tapping'}
              </button>
            </>
          )}
          <button className="link" onClick={() => change(2)}>
            {take ? 'Quick check' : 'Skip to quick check'}
            <ArrowRight size={16} />
          </button>
        </>
      )}
      {step === 2 && (
        <>
          <div className="daily-q">
            <CircleHelp size={26} />
            <h3>{lesson.question}</h3>
          </div>
          <div className="lesson-answers">
            {order.map((answer, i) => (
              <button
                key={i}
                aria-pressed={choice === answer}
                disabled={choice === 0 && answer !== 0}
                className={answer === choice ? (answer === 0 ? 'correct' : 'incorrect') : ''}
                onClick={() => check(answer)}
              >
                <b>{String.fromCharCode(65 + i)}</b>
                <span>{lesson.options[answer]}</span>
                {choice === answer ? answer === 0 ? <Check size={20} /> : <X size={20} /> : null}
              </button>
            ))}
          </div>
          <div role="status">
            {choice !== undefined && (
              <div className={'quiz-feedback' + (choice === 0 ? ' right' : '')}>
                <strong>
                  {choice === 0 ? 'That’s it!' + (amount ? ' +5 XP' : '') : 'Give it another go.'}
                </strong>
                <p>{choice === 0 ? lesson.why : lesson.explain}</p>
              </div>
            )}
          </div>
          {choice === 0 ? (
            <div className="actions">
              <button className="secondary-button" onClick={() => s.open('plan')}>
                Day plan
              </button>
              <button className="solid-button" onClick={() => s.useExcerpt(null, null, true)}>
                <Guitar size={18} />
                Practice the notes <ArrowRight size={16} />
              </button>
            </div>
          ) : (
            <button className="link" onClick={() => change(0)}>
              Review the lesson
            </button>
          )}
        </>
      )}
    </Dialog>
  )
}
