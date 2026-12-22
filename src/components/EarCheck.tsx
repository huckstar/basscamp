import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, Headphones, Play, Square } from 'lucide-react'
import type { Studio } from '../useStudio'
import { listeningPair } from '../music/ear'
import * as engine from '../music/engine'
import { Dialog, Equalizer } from './Layout'
import { CatBadge } from './Mascot'

export function EarCheck({ studio: s }: { studio: Studio }) {
  const pair = useMemo(() => listeningPair(s.base), [s.base])
  const [correct] = useState(() => (Math.random() < 0.5 ? 'A' : 'B'))
  const [playing, setPlaying] = useState('')
  const [heard, setHeard] = useState<string[]>([])
  const [choice, setChoice] = useState('')
  const [amount, setAmount] = useState(0)
  const [error, setError] = useState('')
  const run = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const passed = choice === correct,
    ready = heard.length === 2
  const seconds = 15 / Math.min(104, s.base.bpm)
  function halt() {
    run.current++
    clearTimeout(timer.current)
    engine.stopTrack()
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) {
        halt()
        setPlaying('')
      }
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      halt()
      document.removeEventListener('visibilitychange', hide)
    }
  }, [])
  async function listen(take: string) {
    halt()
    if (take === playing) {
      setPlaying('')
      return
    }
    const token = run.current
    setPlaying(take)
    setError('')
    try {
      await engine.audioReady()
      if (run.current !== token) return
      const phrase = take === correct ? pair.original : pair.variation
      engine.newTrack({ bass: 90, kit: 34, click: s.base.meter === 7 ? 80 : 0 })
      const zero = engine.clock() + 0.035
      const arrangement = s.base.meter === 7 && phrase.ticks === 32 ? { ...s.base, meter: 8 } : s.base
      for (let i = 0; i < pair.rounds; i++)
        engine.queue(arrangement, phrase, zero + i * phrase.ticks * seconds, seconds)
      timer.current = setTimeout(
        () => {
          if (token !== run.current) return
          setHeard((v) => (v.includes(take) ? v : [...v, take]))
          setPlaying('')
        },
        phrase.ticks * seconds * pair.rounds * 1000 + 60,
      )
    } catch {
      setPlaying('')
      setError('Audio could not start. Check the sound settings on this device.')
    }
  }
  function choose(take: string) {
    if (!ready || passed) return
    halt()
    setPlaying('')
    setChoice(take)
    if (take === correct) {
      setAmount(s.course.award(s.base.id, 'Ear'))
      engine.successSound()
    }
  }
  return (
    <Dialog title="Ear check" eyebrow={s.base.title} name="ear-check" close={() => s.open(null)}>
      <div className="listen-question">
        <div className="avatar">
          <CatBadge />
        </div>
        <h3>{pair.question}</h3>
      </div>
      <p className="micro-copy">Listen to both takes. One matches the lesson.</p>
      <div className="takes">
        {['A', 'B'].map((key) => (
          <button
            className={'take' + (playing === key ? ' hearing' : '')}
            key={key}
            onClick={() => void listen(key)}
            aria-label={(playing === key ? 'Stop' : 'Play') + ' take ' + key}
          >
            <span className="take-icon">
              {playing === key ? (
                <Square fill="currentColor" size={16} />
              ) : (
                <Play fill="currentColor" size={16} />
              )}
            </span>
            <strong>Take {key}</strong>
            {playing === key ? (
              <Equalizer />
            ) : heard.includes(key) ? (
              <Check size={19} />
            ) : (
              <Headphones size={18} />
            )}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="actions">
        {['A', 'B'].map((key) => (
          <button
            key={key}
            onClick={() => choose(key)}
            disabled={!ready || passed}
            className={
              'secondary-button answer' + (key === choice ? (passed ? ' right' : ' incorrect') : '')
            }
          >
            {passed && key === correct ? <Check size={18} /> : null}Choose {key}
          </button>
        ))}
      </div>
      <div role="status">
        {choice && (
          <div className={'ear-hint' + (passed ? ' correct' : '')}>
            <h3>
              {passed ? 'Good ear!' + (amount ? ' +' + amount + ' XP' : '') : 'Try listening again'}
            </h3>
            <p>{passed ? pair.explanation : pair.clue}</p>
          </div>
        )}
      </div>
      {passed && (
        <button
          className="solid-button wide"
          onClick={() => {
            s.selectDay(0)
            s.chooseMode('Practice')
          }}
        >
          Practice this riff <ArrowRight size={17} />
        </button>
      )}
      {!passed && (
        <p className="micro-copy">
          {ready
            ? 'Choose the take you think matches.'
            : heard.length
              ? 'Now listen to the other take.'
              : 'Play both clips all the way through to choose an answer.'}
        </p>
      )}
    </Dialog>
  )
}
