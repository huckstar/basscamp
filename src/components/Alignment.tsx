import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, Play, RotateCcw } from 'lucide-react'
import { OffsetCheck, beatPeriod, leadBeats, calibrationBeats } from '../music/alignment'
import * as engine from '../music/engine'
import { Dialog } from './Layout'
import type { Studio } from '../useStudio'

export function Alignment({ studio: s, back }: { studio: Studio; back: () => void }) {
  const run = useRef<OffsetCheck | null>(null)
  const handle = useRef(0)
  const [stage, setStage] = useState<'ready' | 'playing' | 'result'>('ready')
  const [beat, setBeat] = useState(-leadBeats)
  const [error, setError] = useState('')
  const offset = s.course.progress.latency
  const frame = s.mic.frame
  const probe = run.current
  const result = stage === 'result' ? probe?.estimate() : null
  const hits = probe?.offsets.filter((x) => x !== null).length ?? 0
  const playing = stage === 'playing'

  useEffect(() => {
    if (playing && frame.attack && frame.pitch) run.current?.add(frame.when, frame.pitch.midi)
  }, [frame, playing])
  useEffect(
    () => () => {
      cancelAnimationFrame(handle.current)
      engine.stopTrack()
    },
    [],
  )

  function start() {
    try {
      engine.unlock()
      engine.newTrack({ bass: 0, click: 0, kit: 0 })
      setError('')
      const zero = engine.clock() + 0.12 + leadBeats * beatPeriod
      const test = new OffsetCheck(zero)
      run.current = test
      engine.syncClicks(zero, beatPeriod, leadBeats, calibrationBeats)
      setStage('playing')
      setBeat(-leadBeats)
      function update() {
        const t = engine.heardTime() - zero
        if (t > (calibrationBeats - 1) * beatPeriod + 0.6) {
          engine.stopTrack()
          setStage('result')
          return
        }
        setBeat(Math.max(-leadBeats, Math.floor(t / beatPeriod)))
        handle.current = requestAnimationFrame(update)
      }
      update()
    } catch {
      engine.stopTrack()
      setStage('ready')
      setError('Audio could not start. Check your headphones and try again.')
    }
  }

  return (
    <Dialog title="Check input delay" name="align" eyebrow="Microphone · 75 BPM" close={back}>
      <p>
        Use headphones. After four low clicks, pluck open E with each of six high clicks. Mute between
        notes.
      </p>
      <div className={'sync-display' + (playing && beat >= 0 ? ' cue' : '')}>
        {playing ? (
          <div key={beat} className="sync-bounce">
            <b>{beat < 0 ? -beat : 'E'}</b>
            <span>{beat < 0 ? 'Count in' : `Pluck · ${beat + 1} / ${calibrationBeats}`}</span>
          </div>
        ) : stage === 'ready' ? (
          <div>
            <b>E1</b>
            <span>Thickest string · Open</span>
          </div>
        ) : (
          <div>
            <b>{result ? result.delay + ' ms' : hits + ' / ' + calibrationBeats}</b>
            <span>{result ? 'Suggested input delay' : 'Open E notes heard'}</span>
          </div>
        )}
        <div className="sync-dots" aria-hidden="true">
          {Array.from({ length: calibrationBeats }, (_, i) => (
            <i key={i} className={probe?.offsets[i] != null ? 'hit' : playing && beat === i ? 'now' : ''}>
              {probe?.offsets[i] != null && <Check size={16} />}
            </i>
          ))}
        </div>
      </div>
      <div role="status">
        {stage === 'ready' && (
          <p className="micro-copy">
            Your current delay is {offset} ms. This estimates how your playing lines up with the sound you
            hear.
          </p>
        )}
        {playing && (
          <p className="micro-copy">
            {hits} / {calibrationBeats} open E notes heard
          </p>
        )}
        {stage === 'result' &&
          (result ? (
            <p className="micro-copy">
              {result.count} consistent plucks within {result.spread} ms. Your current delay is {offset} ms.
              This estimate includes your own timing.
            </p>
          ) : (
            <p className="micro-copy">
              We need four steady plucks. Tune the low E string, mute the other strings and try again. Your
              delay stays at {offset} ms.
            </p>
          ))}
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="actions">
        {result ? (
          <>
            <button className="secondary-button" onClick={start}>
              <RotateCcw size={16} />
              Retry
            </button>
            <button
              className="solid-button"
              onClick={() => {
                s.course.update({ latency: result.delay })
                back()
              }}
            >
              Use {result.delay} ms <Check size={18} />
            </button>
          </>
        ) : (
          <>
            <button className="secondary-button" onClick={back}>
              <ArrowLeft size={17} />
              {playing ? 'Cancel' : 'Back'}
            </button>
            {!playing && (
              <button className="solid-button" onClick={start}>
                <Play size={16} fill="currentColor" />
                {stage === 'ready' ? 'Start check' : 'Try again'}
              </button>
            )}
          </>
        )}
      </div>
    </Dialog>
  )
}
