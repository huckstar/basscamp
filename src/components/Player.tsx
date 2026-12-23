import { useEffect, useRef } from 'react'
import {
  ArrowRight,
  Check,
  ChevronDown,
  CircleHelp,
  Guitar,
  Headphones,
  Lightbulb,
  Disc3,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Mic,
  MicOff,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  SlidersVertical,
  Square,
  Trophy,
} from 'lucide-react'
import type { Studio } from '../useStudio'
import { type Mode, passScore } from '../progress'
import { midiName, type Segment } from '../music/course'
import { Tab } from './Tab'
import { FingerStrip } from './FingerGuide'
import { NeckDemo, Practice, fretName } from './Fretboard'
import { Metronome } from './Artwork'
import { Equalizer } from './Layout'
import { PlayAlong } from './PlayAlong'

const modes: Mode[] = ['Listen', 'Practice', 'Challenge']
const icons = { Listen: Headphones, Practice: Guitar, Challenge: Trophy }
const speeds = [0.5, 0.6, 0.75, 0.9, 1, 1.25]
function Rate({ studio: s }: { studio: Studio }) {
  const disabled = s.challenge && s.playing
  return (
    <div className="pop-anchor">
      <button
        className="speed"
        aria-label={`Playback speed, ${s.currentSpeed} times`}
        aria-haspopup="true"
        aria-expanded={s.pop === 'speed'}
        title="Playback speed"
        disabled={disabled}
        onClick={() => s.setPop(s.pop === 'speed' ? null : 'speed')}
      >
        {s.currentSpeed}× <ChevronDown size={16} />
      </button>
      {s.pop === 'speed' && (
        <div className="popup speed-popup">
          <div className="pop-title">Tempo · {Math.round(60 / s.pulse)} BPM</div>
          <div className="rates">
            {speeds.map((v) => (
              <button
                key={v}
                onClick={() => {
                  s.setTempo(v)
                  s.setPop(null)
                }}
                className={s.currentSpeed === v ? 'marked' : ''}
              >
                {v}×
              </button>
            ))}
          </div>
          <input
            type="range"
            min={40}
            max={125}
            value={Math.round(s.currentSpeed * 100)}
            step={5}
            aria-label="Speed percent"
            onChange={(e) => s.setTempo(+e.target.value / 100)}
          />
        </div>
      )}
    </div>
  )
}
function Parts({ studio: s }: { studio: Studio }) {
  const labels = [s.song.section, ...s.song.parts]
  if (s.song.notes.length < 2)
    return (
      <strong className="part-select static">
        <span>{labels[0]}</span>
      </strong>
    )
  return (
    <div className="pop-anchor">
      {s.challenge ? (
        <strong className="part-select static">{s.mic.on ? 'Bass challenge' : 'Rhythm challenge'}</strong>
      ) : (
        <button
          className="part-select"
          aria-expanded={s.pop === 'part'}
          aria-haspopup="true"
          onClick={() => s.setPop(s.pop === 'part' ? null : 'part')}
        >
          <span>{labels[s.section]}</span>
          <ChevronDown size={20} />
        </button>
      )}
      {s.pop === 'part' && (
        <div className="popup parts-popup">
          <div className="pop-title">Choose a section</div>
          {labels.map((name, index) => (
            <button key={name} onClick={() => s.part(index as Segment)}>
              <span>
                <b>{name}</b>
                <small>{index === 0 ? 'Full riff' : 'Part ' + index + ' of 2'}</small>
              </span>
              {s.section === index && <Check size={17} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Rack({ studio: s }: { studio: Studio }) {
  const mic = s.mic
  return (
    <div className="rack">
      <Parts studio={s} />
      <button
        className="help"
        onClick={() => s.open('read')}
        title="How to play"
        aria-label="How to play"
      >
        <CircleHelp size={19} />
      </button>
      {s.mode === 'Listen' && (
        <button
          className="board-toggle"
          title={s.neck ? 'Show tab' : 'Show fretboard'}
          aria-label={s.neck ? 'Show tab' : 'Show fretboard'}
          aria-pressed={s.neck}
          onClick={() => s.setNeck(!s.neck)}
        >
          <svg
            viewBox="0 0 24 20"
            height="18"
            width="21"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.85"
            strokeLinecap="round"
            aria-hidden="true"
          >
            {s.neck ? (
              <>
                <path d="M2 3H22M2 10H22M2 17H22" />
                <circle cx="7" cy="10" r="2.5" fill="#fffefa" />
                <circle cx="17" cy="3" r="2.5" fill="#fffefa" />
              </>
            ) : (
              <>
                <path d="M2 3H22V17H2ZM2 10H22M8 3V17M16 3V17" />
                <circle cx="12" cy="6.5" r="1.1" fill="currentColor" strokeWidth=".6" />
              </>
            )}
          </svg>
          <span>{s.neck ? 'Tab' : 'Fretboard'}</span>
        </button>
      )}
      <button
        className={'mic-button' + (mic.on ? ' listening' : '')}
        disabled={s.challenge && s.playing}
        title="Microphone settings"
        aria-label={
          mic.on
            ? 'Mic on' +
              (mic.frame.pitch ? ', ' + midiName(mic.frame.pitch.midi) : '') +
              ', microphone settings'
            : undefined
        }
        onClick={() => s.open('connect')}
      >
        {mic.on ? (
          <>
            <Mic size={17} />
            {mic.frame.pitch ? midiName(mic.frame.pitch.midi) : 'Mic on'}
            <Equalizer play={mic.frame.level > mic.threshold.current} />
          </>
        ) : (
          <>
            <MicOff size={17} />
            Mic off
          </>
        )}
      </button>
    </div>
  )
}
function Transport({ studio: s }: { studio: Studio }) {
  const label = s.playing ? 'Pause' : 'Play riff'
  return (
    <div className={'transport' + (s.challenge ? ' challenge-controls' : '')}>
      <div className="transport-left">
        <Rate studio={s} />
        {!s.challenge && (
          <button
            className="icon-button"
            aria-label="Loop"
            title="Loop"
            aria-pressed={s.loop}
            onClick={s.toggleLoop}
          >
            <Repeat />
          </button>
        )}
      </div>
      <div className="transport-mid">
        {s.challenge ? (
          <button className="solid-button start-run" onClick={s.play}>
            {s.playing ? (
              <>
                <Square size={16} fill="currentColor" />
                Stop
              </>
            ) : (
              <>
                <Play size={18} fill="currentColor" />
                Start challenge
              </>
            )}
          </button>
        ) : (
          <>
            <button
              className="icon-button"
              title="Previous note (left arrow)"
              aria-label="Previous note"
              onClick={() => s.skip(-1)}
            >
              <SkipBack fill="currentColor" />
            </button>
            <button
              className="play-button"
              aria-label={label}
              title={label + ' (Space)'}
              onClick={s.play}
            >
              {s.playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
            </button>
            <button
              className="icon-button"
              title="Next note (right arrow)"
              aria-label="Next note"
              onClick={() => s.skip(1)}
            >
              <SkipForward fill="currentColor" />
            </button>
          </>
        )}
      </div>
      <div className="transport-right">
        <button
          className="icon-button"
          aria-label="Metronome"
          title="Metronome"
          aria-pressed={s.metro}
          onClick={() => s.setMetro(!s.metro)}
        >
          <Metronome size={24} />
        </button>
        <button
          className="icon-button"
          title="Sound and tab settings"
          aria-label="Sound and tab settings"
          disabled={s.playing && s.challenge}
          onClick={() => s.open('mix')}
        >
          <SlidersVertical />
        </button>
      </div>
    </div>
  )
}
function ChallengeStatus({ studio: s }: { studio: Studio }) {
  const bass = s.input === 'mic'
  const instruction = bass
    ? 'Play your bass with the drums. Use headphones.'
    : 'Tap the pad or press Space for each note.'
  return (
    <div className="challenge-status">
      {!s.playing ? (
        <p>
          {instruction} <strong>Two rounds · {passScore}% to pass</strong>
        </p>
      ) : (
        <>
          <div className="run-stats">
            <span>Round {s.cycle + 1} / 2</span>
            <strong className={s.feedback?.right === false ? 'negative' : s.feedback ? 'positive' : ''}>
              {s.count ? 'Count in' : (s.feedback?.label ?? (bass ? 'Play along' : 'Feel the beat'))}
            </strong>
            <span>
              {s.scoreboard?.hits ?? 0} / {s.scoreboard?.total ?? 0} hits
            </span>
          </div>
          {bass ? (
            <div className="mic-pad">
              {s.count || (
                <>
                  <Equalizer play={s.mic.frame.level > 0.003} />
                  {s.mic.frame.pitch ? midiName(s.mic.frame.pitch.midi) : 'Listening…'}
                </>
              )}
            </div>
          ) : (
            <button
              className="tap-pad"
              key={s.popTime}
              onPointerDown={(e) => {
                e.preventDefault()
                s.hit()
              }}
              onClick={(e) => {
                if (e.detail === 0) s.hit()
              }}
            >
              {s.count || (
                <>
                  Tap <kbd>Space</kbd>
                </>
              )}
            </button>
          )}
        </>
      )}
    </div>
  )
}
export function Player({ studio: s }: { studio: Studio }) {
  const ref = useRef<HTMLElement>(null)
  const mode = s.jamming ? 'Play along' : s.mode
  const lastMode = useRef(mode)
  useEffect(() => {
    if (mode !== lastMode.current && ref.current) {
      lastMode.current = mode
      const rect = ref.current.getBoundingClientRect()
      if (rect.bottom > window.innerHeight - 14 || rect.top < 0)
        ref.current.scrollIntoView({
          block: rect.height > window.innerHeight - 32 ? 'start' : 'nearest',
          behavior: 'instant',
        })
    }
  }, [mode])
  useEffect(() => {
    if (!s.pop) return
    const close = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest('.pop-anchor')) s.setPop(null)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [s.pop, s.setPop])
  const stats = s.alternate ? undefined : s.history
  const current = s.phrase.notes.find((n) => Math.abs(n.tick - s.position) < 0.001)
  const notice = s.notice
  return (
    <>
      <section className="player paper" ref={ref} aria-label="Interactive bass lesson">
        <div className="mode-row" role="group" aria-label="Lesson step">
          {modes.map((name) => {
            const Icon = icons[name]
            return (
              <button
                key={name}
                className={'mode' + (name === mode ? ' selected' : '')}
                aria-pressed={name === mode}
                onClick={() => s.chooseMode(name)}
              >
                <Icon /> {name}
                {stats?.[name] && (
                  <span className="stage-check" title="Completed">
                    <Check size={14} />
                  </span>
                )}
              </button>
            )
          })}
          <button
            className={'mode' + (s.jamming ? ' selected' : '')}
            aria-pressed={s.jamming}
            onClick={s.goJam}
          >
            <Disc3 /> Play along{' '}
            {stats?.Jam && (
              <span className="stage-check" title="Completed">
                <Check size={14} />
              </span>
            )}
          </button>
        </div>
        {s.jamming ? (
          <PlayAlong key={s.lessonId + '-' + s.dayPlay} studio={s} />
        ) : (
          <div className="player-inside">
            {s.alternate && s.block && (
              <div className="excerpt-info">
                <button
                  aria-label="Previous phrase"
                  disabled={s.blockIndex === 0}
                  onClick={() => s.chooseBlock(s.blockIndex - 1, s.practice)}
                >
                  <ChevronLeft size={18} />
                </button>
                <span>
                  <small>
                    {s.alternate.detected ? 'Detected' : 'Song map'} · {s.blockIndex + 1} /{' '}
                    {s.blocks.length}
                    {s.rehearsed.includes(s.block.anchor) ? ' · Done' : ''}
                  </small>
                  <b>{s.clip.label}</b>
                </span>
                <button
                  aria-label="Next phrase"
                  disabled={s.blockIndex === s.blocks.length - 1}
                  onClick={() => s.chooseBlock(s.blockIndex + 1, s.practice)}
                >
                  <ChevronRight size={18} />
                </button>
                <button onClick={() => s.useExcerpt(null)}>
                  <RotateCcw size={14} />
                  Daily riff
                </button>
              </div>
            )}
            <Rack studio={s} />
            {s.neck && mode === 'Listen' ? (
              <NeckDemo studio={s} />
            ) : (
              <Tab
                phrase={s.phrase}
                meter={s.song.meter}
                swing={s.song.kit === 'swing'}
                position={s.position}
                pick={s.pick}
                playing={s.playing}
                disabled={s.challenge}
                grades={s.grades}
                noteNames={s.names}
              />
            )}
            {!s.challenge && (!s.practice || s.step < s.phrase.notes.length) && (
              <FingerStrip studio={s} />
            )}
            {s.challenge && <ChallengeStatus studio={s} />}
            {s.practice ? <Practice studio={s} /> : <Transport studio={s} />}
            {s.issue && (
              <p className="error" role="alert">
                {s.issue}
              </p>
            )}
          </div>
        )}
      </section>
      {s.jamming ? null : notice && mode === 'Listen' ? (
        <div className="notice" role="status">
          <div>
            <span className="round-check">
              <Check size={20} />
            </span>
            <strong>{notice.title}</strong>
            {notice.amount > 0 && <b>+{notice.amount} XP</b>}
          </div>
          {s.section === 0 && !s.alternate && !s.day && (
            <button className="ear-cta" onClick={() => s.open('ear')}>
              <Headphones size={17} />
              Ear check
            </button>
          )}
          <button onClick={s.advance}>
            {s.section === 0 ? 'Practice' : s.section === 1 ? 'Next part' : 'Full riff'}
            <ArrowRight size={18} />
          </button>
        </div>
      ) : (
        <div className="tip">
          <Lightbulb size={23} fill="#ffdb58" />
          {mode === 'Listen' && !s.playing && s.position > 0 && current ? (
            <span>
              <strong>{midiName(current.midi)}</strong> {fretName(current)}
              {current.technique ? ' • ' + current.technique : ''}
            </span>
          ) : (
            <span>
              <strong>Pro tip</strong> {s.song.tip}
            </span>
          )}
          <button onClick={() => s.open('guide')}>
            Riff guide <ArrowRight size={16} />
          </button>
        </div>
      )}
    </>
  )
}
