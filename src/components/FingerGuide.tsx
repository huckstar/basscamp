import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Hand, Play, SkipBack, SkipForward, Square } from 'lucide-react'
import { beatLabel, midiName, strings, type Phrase } from '../music/course'
import {
  drills,
  fingerNames,
  handAt,
  planFingers,
  rhythmDrill,
  shapeDrill,
  slowTempo,
  type Drill,
  type HandCue,
  type Shape,
  strokes,
  strokeKey,
} from '../music/fingers'
import * as engine from '../music/engine'
import type { Studio } from '../useStudio'
import { Dialog } from './Layout'
import { fretName } from './Fretboard'

function describe(cue: HandCue, rest: boolean) {
  const { note, finger, stroke } = cue
  if (rest) return { fret: 'Mute', pluck: 'Rest', move: 'Pluck', left: '–', right: '–' }
  const { name, move, mark } = strokes[stroke]
  return {
    fret: finger ? fingerNames[finger] : 'Open ' + strings[note.string],
    pluck: name,
    move,
    left: String(finger),
    right: mark,
  }
}

export function FingerReadout({ cue, rest = false }: { cue: HandCue; rest?: boolean }) {
  const { fret, pluck, move, left, right } = describe(cue, rest)
  return (
    <span className="finger-readout">
      <span>
        <small>Fret hand</small>
        <b>{left}</b>
        <strong>{fret}</strong>
      </span>
      <span>
        <small>{move === 'Pluck' ? 'Pluck hand' : move}</small>
        <b>{right}</b>
        <strong>{pluck}</strong>
      </span>
    </span>
  )
}

export function FingerStrip({ studio: s }: { studio: Studio }) {
  const cues = s.hands
  const { index, rest } = handAt(cues, s.position, s.phrase.ticks)
  if (!cues.length) return null
  return (
    <button
      className="finger-strip"
      onClick={() => s.open('fingers')}
      aria-haspopup="dialog"
      aria-label="Finger guide"
      aria-describedby="finger-current"
    >
      <span id="finger-current">
        <FingerReadout cue={cues[index]} rest={s.playing && rest} />
      </span>
      <span className="finger-open">
        <Hand size={17} /> Finger guide
      </span>
    </button>
  )
}

function explain(cues: HandCue[], index: number) {
  const { note, finger, stroke, shift } = cues[index]
  const prev = cues[index - 1]?.note
  const next = cues[index + 1]
  const name = fingerNames[finger].toLowerCase()
  if (stroke === 'slide')
    return (
      'Keep your ' +
      name +
      ' finger on the string. Slide from fret ' +
      prev.fret +
      ' to ' +
      note.fret +
      ' in one motion without plucking again.'
    )
  if (stroke === 'pull')
    return (
      'Pull the higher fingertip slightly across the string as you lift it. Let ' +
      (finger ? 'fret ' + note.fret : 'the open string') +
      ' sound without a second pluck.'
    )
  if (stroke === 'hammer') {
    const base =
      'Drop your ' +
      name +
      ' finger firmly just behind fret ' +
      note.fret +
      '. The fretting hand sounds this note.'
    return next?.stroke === 'pull' && next.finger
      ? base + ' Keep the lower finger down for the pull-off.'
      : base
  }
  if (stroke === 'slap')
    return 'Bounce the side of your thumb off the string near the end of the neck. Stay loose and let the string ring.'
  if (stroke === 'pop')
    return 'Hook the very tip of your index finger under the string. Lift a little and release it against the frets.'
  if (next?.stroke === 'slide')
    return (
      'Pluck once here. Keep your fingertip down and move your hand to fret ' +
      next.note.fret +
      ' for the slide.'
    )
  if (next?.stroke === 'hammer')
    return (
      'Pluck once. Get your ' +
      fingerNames[next.finger].toLowerCase() +
      ' finger ready to land just behind fret ' +
      next.note.fret +
      ' for the hammer-on.'
    )
  if (next?.stroke === 'pull' && next.finger)
    return 'Hold fret ' + next.note.fret + ' underneath this note so it can ring when you pull off.'
  if (shift)
    return (
      'Move your whole hand, thumb included. Let your ' +
      name +
      ' finger land just behind fret ' +
      note.fret +
      ' without stretching.'
    )
  if (prev && prev.string === note.string && prev.fret === note.fret)
    return (
      (finger ? 'Keep the same fretting finger in place.' : 'Leave the string open.') +
      ' Switch plucking fingers for each new note. Aim for even volume.'
    )
  if (!finger)
    return (
      'Zero means open. Leave the ' +
      strings[note.string] +
      ' string free and pluck it toward your palm. Lightly touch the other strings to keep them quiet.'
    )
  if (prev && prev.fret === note.fret)
    return (
      'Move the same fingertip across to the ' +
      strings[note.string] +
      ' string. Silence the previous string as you move.'
    )
  return (
    'Curve your ' +
    name +
    ' finger just behind fret ' +
    note.fret +
    '. Keep your thumb loose behind the neck and use only enough pressure for a clear note.'
  )
}

// Back view. The drawing is mirrored for the hand on the neck, while
// the labels stay readable and attached to the same fingertips.
const tips = [
  [24, 76],
  [58, 35],
  [84, 24],
  [110, 32],
  [136, 52],
]
function HandArt({ fret, active, flip }: { fret: boolean; active: number; flip: boolean }) {
  const labels = fret ? ['', '1', '2', '3', '4'] : ['T', 'i', 'm', '', '']
  const mirrored = flip ? !fret : fret
  return (
    <svg className="hand-art" viewBox="0 0 170 152" aria-hidden="true">
      <g
        transform={mirrored ? 'translate(170 0) scale(-1 1)' : undefined}
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path
          fill="#ffc899"
          d="M61 150 L61 133 Q44 124 37 111 L14 83 C5 70 20 58 31 67 L46 82 L46 34 C46 17 70 17 70 34 L70 62 L72 23 C72 6 96 6 96 23 L96 59 L98 31 C98 14 122 14 122 31 L122 68 L124 51 C124 35 148 35 148 51 L148 93 Q148 119 129 134 L129 151 Z"
        />
        <path
          fill="#ef946d"
          stroke="none"
          d="M147 70 L147 93 Q147 119 127 134 H111 Q137 117 141 90 L144 67 Z"
        />
        <path
          d="M46 82 Q55 86 58 95 M54 60 h7 M80 53 h7 M106 57 h7 M133 73 h6 M80 119 q12 4 28 0"
          fill="none"
          strokeWidth="1.8"
        />
        <rect
          x="54"
          y="133"
          width="82"
          height="29"
          rx="7"
          fill={fret ? 'var(--lilac)' : 'var(--yellow)'}
        />
        <path
          d="M65 142 v10 M76 142 v10 M87 142 v10 M98 142 v10 M109 142 v10 M120 142 v10"
          strokeWidth="1.6"
        />
      </g>
      {tips.map(
        ([x, y], i) =>
          labels[i] && (
            <g key={i} transform={'translate(' + (mirrored ? 170 - x : x) + ' ' + y + ')'}>
              {i === active && (
                <g className="hand-halo">
                  <circle r="15" fill="var(--paper)" stroke="currentColor" strokeWidth="2" />
                  <circle r="12.4" fill="currentColor" />
                </g>
              )}
              <text
                y="5.4"
                textAnchor="middle"
                fontWeight="900"
                fontSize={i === active ? 17 : 15}
                fill={i === active ? 'white' : '#68422a'}
              >
                {labels[i]}
              </text>
            </g>
          ),
      )}
    </svg>
  )
}

function Hands({ cue, rest, flip }: { cue: HandCue; rest: boolean; flip: boolean }) {
  const { fret, pluck, move } = describe(cue, rest)
  const right = { i: 1, m: 2, pop: 1, slap: 0, hammer: -1, slide: -1, pull: -1 }[cue.stroke]
  return (
    <div className={'finger-hands' + (flip ? ' mirrored' : '')}>
      <div>
        <small>Fretting hand</small>
        <strong>{rest || !cue.finger ? fret : cue.finger + ' · ' + fret}</strong>
        <HandArt fret active={rest || !cue.finger ? -1 : cue.finger} flip={flip} />
      </div>
      <div>
        <small>Plucking hand</small>
        <strong>{right < 0 && !rest ? pluck : rest ? 'Rest' : move + ' · ' + pluck}</strong>
        <HandArt fret={false} active={rest ? -1 : right} flip={flip} />
      </div>
    </div>
  )
}

type Topic = 'This riff' | 'Hand setup' | 'Rhythm'
const topics: Topic[] = ['This riff', 'Hand setup', 'Rhythm']
type Step = { tick: number; index: number; rest: boolean }

function stepsFor(cues: HandCue[], spacing?: number): Step[] {
  if (!spacing) return cues.map(({ note }, index) => ({ tick: note.tick, index, rest: false }))
  return Array.from({ length: 16 / spacing }, (_, i) => {
    const tick = i * spacing
    const index = cues.findIndex(({ note }) => note.tick === tick)
    return { tick, index: Math.max(index, 0), rest: index < 0 }
  })
}

function StepRow({
  topic,
  flip,
  steps,
  cues,
  current,
  choose,
}: {
  topic: Topic
  flip: boolean
  steps: Step[]
  cues: HandCue[]
  current: number
  choose: (step: number) => void
}) {
  const row = useRef<HTMLDivElement>(null)
  const revealCurrent = useCallback(() => {
    const el = row.current
    if (!el?.clientWidth || el.scrollWidth <= el.clientWidth) return
    const child = el.querySelector<HTMLButtonElement>('[aria-current]')
    if (!child) return
    const left = child.offsetLeft
    if (left < el.scrollLeft || left + child.offsetWidth > el.scrollLeft + el.clientWidth) {
      el.scrollLeft = left - (el.clientWidth - child.offsetWidth) / 2
    }
  }, [])
  useLayoutEffect(revealCurrent, [current, steps, revealCurrent])
  useEffect(() => {
    // The native dialog is initially hidden, so rows have no dimensions
    // on mount. Recheck after showModal and after a phone rotates.
    const observer = new ResizeObserver(revealCurrent)
    observer.observe(row.current!)
    return () => observer.disconnect()
  }, [revealCurrent])
  const rhythm = topic === 'Rhythm'
  return (
    <div
      className={
        'finger-steps' +
        (rhythm
          ? ' rhythm-cells'
          : topic === 'Hand setup'
            ? ' shape-cells' + (flip ? ' mirrored' : '')
            : '')
      }
      ref={row}
      role="group"
      aria-label={rhythm ? 'Count and pluck' : 'Notes to try'}
      onKeyDown={(e) => {
        if (e.altKey || e.metaKey || e.ctrlKey) return
        const direction = topic === 'Hand setup' && flip ? -1 : 1
        const next =
          e.key === 'ArrowRight'
            ? current + direction
            : e.key === 'ArrowLeft'
              ? current - direction
              : e.key === 'Home'
                ? 0
                : e.key === 'End'
                  ? steps.length - 1
                  : -1
        if (!steps[next]) return
        e.preventDefault()
        choose(next)
        ;(row.current?.children[next] as HTMLButtonElement)?.focus({ preventScroll: true })
      }}
    >
      {steps.map(({ index, rest, tick }, j) => {
        const cue = cues[index]
        const { note, stroke } = cue
        const { fret, pluck, move } = describe(cue, rest)
        const count = beatLabel(tick, 4)
        const name = rhythm ? 'Count ' + count : 'Note ' + (j + 1) + ', ' + fretName(note)
        return (
          <button
            key={j}
            aria-current={current === j ? 'step' : undefined}
            tabIndex={current === j ? 0 : -1}
            className={rest ? 'silent-step' : ''}
            aria-label={name + (rest ? ', rest' : ', ' + fret + ', ' + move + ', ' + pluck)}
            onClick={() => choose(j)}
          >
            <span>
              {rhythm
                ? count.split(' ').at(-1)
                : topic === 'Hand setup'
                  ? 'Fret ' + note.fret
                  : strings[note.string] + note.fret}
            </span>
            <b>{rest ? '–' : topic === 'Hand setup' ? cue.finger : strokes[stroke].mark}</b>
          </button>
        )
      })}
    </div>
  )
}

function useSlowDemo(
  song: Studio['song'],
  phrase: Phrase,
  steps: Step[],
  bpm: number,
  meter: number,
  initial: number,
) {
  const frame = useRef(0)
  const sequence = useRef(0)
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(initial)
  const [gap, setGap] = useState(false)
  const [error, setError] = useState(false)

  const clear = useCallback(() => {
    sequence.current++
    cancelAnimationFrame(frame.current)
    engine.stopTrack()
    engine.stopPreview()
  }, [])
  function stop() {
    clear()
    setGap(false)
    setPlaying(false)
    setError(false)
  }
  useEffect(() => {
    function onHidden() {
      if (document.hidden) {
        clear()
        setGap(false)
        setPlaying(false)
      }
    }
    document.addEventListener('visibilitychange', onHidden)
    return () => {
      document.removeEventListener('visibilitychange', onHidden)
      clear()
    }
  }, [clear])

  function choose(step: number, sound = true) {
    stop()
    setCurrent(step)
    if (!sound || steps[step].rest) return
    const note = phrase.notes[steps[step].index]
    try {
      engine.preview(note.midi, 0.52, note.technique)
    } catch {
      setError(true)
    }
  }

  async function start() {
    stop()
    const id = sequence.current
    setPlaying(true)
    setCurrent(0)
    try {
      await engine.audioReady()
      if (sequence.current !== id) return
      const seconds = 15 / bpm
      const zero = engine.clock() + 0.07
      engine.newTrack({ bass: 88, kit: 0, click: 60 })
      engine.queue({ ...song, meter }, phrase, zero, seconds, 0, false)
      const update = () => {
        if (sequence.current !== id) return
        const tick = (engine.heardTime() - zero) / seconds
        if (tick >= phrase.ticks) {
          setCurrent(steps.length - 1)
          stop()
          return
        }
        const at = Math.max(
          0,
          steps.findLastIndex((step) => step.tick <= tick),
        )
        setCurrent(at)
        const note = phrase.notes[steps[at].index]
        const end = note.tick + note.length
        const until = steps[at + 1]?.tick ?? phrase.ticks
        setGap(tick >= 0 && (tick < steps[at].tick || (tick >= end && until - end >= 1.5)))
        frame.current = requestAnimationFrame(update)
      }
      update()
    } catch {
      if (sequence.current !== id) return
      stop()
      setError(true)
    }
  }
  return { current, gap, playing, start, stop, choose, error }
}

const mirrorPreference = 'basscamp-mirror-hands'
function readMirrorPreference() {
  try {
    return localStorage.getItem(mirrorPreference) === 'true'
  } catch {
    return false
  }
}

export function FingerGuide({ studio: s }: { studio: Studio }) {
  const [topic, setTopic] = useState<Topic>('This riff')
  const [drill, setDrill] = useState<Drill>('eighths')
  const [shape, setShape] = useState<Shape>('wide')
  const [flip, setFlip] = useState(readMirrorPreference)
  function mirrorHands(mirrored: boolean) {
    setFlip(mirrored)
    try {
      localStorage.setItem(mirrorPreference, String(mirrored))
    } catch {
      // The guide also works when device storage is disabled.
    }
  }
  const riff = topic === 'This riff'
  const setup = topic === 'Hand setup'
  const phrase = useMemo(
    () => (riff ? s.phrase : setup ? shapeDrill(shape) : rhythmDrill(drill)),
    [s.phrase, riff, setup, drill, shape],
  )
  const cues = useMemo(() => (riff ? s.hands : planFingers(phrase.notes)), [s.hands, phrase, riff])
  const steps = useMemo(
    () => stepsFor(cues, topic === 'Rhythm' ? drills[drill].spacing : undefined),
    [cues, topic, drill],
  )
  const tempo = riff ? slowTempo(s.song) : 60
  const meter = riff ? s.song.meter : 4
  const initial = handAt(s.hands, s.position, s.phrase.ticks).index
  const demo = useSlowDemo(s.song, phrase, steps, tempo, meter, initial)
  const step = steps[demo.current]
  const cue = cues[step.index]
  const rest = step.rest || demo.gap
  const tick = step.tick + phrase.start
  const count = beatLabel(tick, meter)
  const currentNote = rest ? 'Rest' : fretName(cue.note)
  const position = riff
    ? 'Bar ' + (1 + Math.floor(tick / (meter * 4))) + ' · Beat ' + count
    : setup
      ? 'Note ' + (step.index + 1) + ' of ' + steps.length
      : 'Count ' + count
  const tip = riff
    ? demo.gap
      ? 'Silence the string with a light touch. Keep counting until the next note.'
      : demo.playing
        ? 'Follow the highlighted fingers. Tap any note to pause and see how to play it.'
        : explain(cues, step.index)
    : setup
      ? shape === 'compact'
        ? 'Frets 1–3 are wide. Try index, middle, then pinky. Rest your thumb behind the neck and shift if you feel a stretch.'
        : 'Tab numbers tell you the fret. The dots show which finger to use. Curve your fingertips and press just behind each metal fret wire.'
      : drills[drill].tip
  function switchTopic(next: Topic) {
    demo.choose(next === 'This riff' ? initial : 0, false)
    setTopic(next)
  }
  useEffect(
    () => () => {
      const url = new URL(window.location.href)
      if (url.searchParams.get('guide') !== 'fingers' || url.protocol === 'file:') return
      url.searchParams.delete('guide')
      try {
        window.history.replaceState(null, '', url.href)
      } catch {
        /* Embedded browser */
      }
    },
    [],
  )
  return (
    <Dialog
      title="Finger guide"
      name="finger-guide"
      eyebrow={s.song.title}
      close={() => s.open(null)}
    >
      <div className="finger-topics" role="group" aria-label="Finger lessons">
        {topics.map((item) => (
          <button key={item} aria-pressed={topic === item} onClick={() => switchTopic(item)}>
            {item}
          </button>
        ))}
      </div>
      {topic === 'Rhythm' && (
        <div className="finger-choices" role="group" aria-label="Rhythm pattern">
          {(Object.keys(drills) as Drill[]).map((key) => (
            <button
              key={key}
              aria-pressed={drill === key}
              onClick={() => {
                demo.choose(0, false)
                setDrill(key)
              }}
            >
              {drills[key].title}
            </button>
          ))}
        </div>
      )}
      {setup && (
        <div className="finger-choices" role="group" aria-label="Fret range">
          {(['wide', 'compact'] as const).map((key) => (
            <button
              key={key}
              aria-pressed={shape === key}
              onClick={() => {
                demo.choose(0, false)
                setShape(key)
              }}
            >
              {key === 'wide' ? 'Frets 5–8' : 'Frets 1–3'}
            </button>
          ))}
        </div>
      )}
      <div className="finger-now" aria-live={demo.playing ? 'off' : 'polite'} aria-atomic="true">
        <div>
          <strong>
            {currentNote}
            {!rest && cue.finger > 0 && ' · ' + midiName(cue.note.midi, false)}
          </strong>
          <span>{position}</span>
        </div>
        <Hands cue={cue} rest={rest} flip={flip} />
      </div>
      <div className="finger-caption">
        {riff
          ? 'String & fret · Plucking pattern'
          : setup
            ? 'A string · Play one finger at a time'
            : 'Count · Plucking pattern'}
      </div>
      <StepRow
        topic={topic}
        flip={flip}
        steps={steps}
        cues={cues}
        current={demo.current}
        choose={demo.choose}
      />
      <div className="finger-controls">
        <button
          className="secondary-button"
          aria-label="Previous step"
          disabled={!demo.current}
          onClick={() => demo.choose(demo.current - 1)}
        >
          <SkipBack size={19} />
        </button>
        <button
          className="solid-button"
          onClick={() => (demo.playing ? demo.stop() : void demo.start())}
        >
          {demo.playing ? (
            <Square fill="currentColor" size={15} />
          ) : (
            <Play fill="currentColor" size={16} />
          )}
          {demo.playing ? 'Stop' : 'Play slowly'}
          <small>{tempo} BPM</small>
        </button>
        <button
          className="secondary-button"
          aria-label="Next step"
          disabled={demo.current >= steps.length - 1}
          onClick={() => demo.choose(demo.current + 1)}
        >
          <SkipForward size={19} />
        </button>
      </div>
      {demo.error && (
        <p className="error" role="alert">
          Audio could not start. Tap a note to try again.
        </p>
      )}
      <div className={'finger-coach' + (riff ? ' riff-coach' : '')}>
        <strong>
          {riff
            ? demo.gap
              ? 'Rest'
              : strokes[cue.stroke].move +
                (cue.shift && cue.stroke !== 'slide' ? ' after a shift' : '')
            : setup
              ? 'On the neck'
              : 'On the open E string'}
        </strong>
        <p>{tip}</p>
      </div>
      {setup && (
        <p className="finger-extra">
          Rest one thumb lightly behind the neck and the other on the pickup or a thicker string.
          Pluck toward your palm with a relaxed wrist.
        </p>
      )}
      <div className="finger-foot">
        <span>{setup ? '1 index · 2 middle · 3 ring · 4 pinky' : strokeKey(cues)}</span>
        <label>
          <input type="checkbox" checked={flip} onChange={(e) => mirrorHands(e.target.checked)} />{' '}
          Left-handed
        </label>
      </div>
    </Dialog>
  )
}
