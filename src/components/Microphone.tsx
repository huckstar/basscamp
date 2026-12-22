import { useEffect, useRef, useState } from 'react'
import { AudioLines, Check, Headphones, Mic, MicOff, Speaker, Volume2 } from 'lucide-react'
import { Dialog } from './Layout'
import { Alignment } from './Alignment'
import type { Studio } from '../useStudio'
import { midiName, frequency, tuning, strings } from '../music/course'
import { preview, stopPreview } from '../music/engine'
import type { Microphone } from '../music/mic'

function Meter({ mic }: { mic: Microphone }) {
  const volume = Math.min(100, Math.sqrt(mic.frame.level) * 195)
  return (
    <div className="input-meter">
      <Mic size={17} />
      <div className="meter-track" role="meter" aria-label="Input level" aria-valuenow={Math.round(volume)}>
        <span style={{ width: `${volume}%` }} />
      </div>
      <b>{mic.frame.pitch ? midiName(mic.frame.pitch.midi) : '—'}</b>
    </div>
  )
}
function Enable({ mic }: { mic: Microphone }) {
  const loading = mic.status === 'requesting'
  return (
    <>
      <button className="solid-button wide" disabled={loading} onClick={() => void mic.start()}>
        <Mic size={20} />
        {loading ? 'Waiting for permission…' : 'Enable microphone'}
      </button>
      {mic.error && (
        <p className="error" role="alert">
          {mic.error}
        </p>
      )}
      <p className="micro-copy">Audio is analyzed on this device. Nothing is recorded or uploaded.</p>
    </>
  )
}
export function Connect({ studio: s }: { studio: Studio }) {
  const mic = s.mic
  const [floor, setFloor] = useState(mic.threshold.current)
  const latency = s.course.progress.latency
  const [calibrate, setCalibrate] = useState(false)
  useEffect(() => {
    if (!mic.on) setCalibrate(false)
  }, [mic.on])
  if (mic.on && calibrate) return <Alignment studio={s} back={() => setCalibrate(false)} />
  return (
    <Dialog
      title={mic.on ? 'Microphone on' : 'Play with your bass'}
      name="mic-dialog"
      close={() => s.open(null)}
    >
      {mic.on ? (
        <>
          <p>Pluck one string at a time. Check for a green signal and a note name as you play.</p>
          <Meter mic={mic} />
          {mic.inputs.length > 0 && (
            <label className="field-label">
              Input device
              <select value={mic.device} onChange={(e) => void mic.start(e.target.value)}>
                {mic.inputs.map((item, i) => (
                  <option value={item.deviceId} key={item.deviceId}>
                    {item.label || 'Input ' + (i + 1)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="settings-group">
            <label className="slider-label">
              <span>Sensitivity</span>
              <b>{floor <= 0.001 ? 'High' : floor < 0.008 ? 'Normal' : 'Low'}</b>
              <input
                type="range"
                min="0"
                max="100"
                value={Math.round(50 - 25 * Math.log10(floor / 0.003))}
                onChange={(e) => {
                  mic.threshold.current = 0.003 * 10 ** ((50 - Number(e.target.value)) / 25)
                  setFloor(mic.threshold.current)
                }}
              />
            </label>
            <label className="slider-label">
              <span>Input delay</span>
              <b>{latency} ms</b>
              <input
                type="range"
                min="-100"
                step="5"
                max="350"
                value={latency}
                onChange={(e) => s.course.update({ latency: +e.target.value })}
              />
            </label>
            <p className="micro-copy">If every note scores late, raise the delay or try a quick check.</p>
            <button className="link check-delay" onClick={() => setCalibrate(true)}>
              <AudioLines size={17} />
              Check input delay
            </button>
          </div>
          <div className="actions">
            <button
              className="secondary-button"
              onClick={() => {
                mic.stop()
                s.open(null)
              }}
            >
              <MicOff size={18} />
              Turn off
            </button>
            <button className="solid-button" onClick={() => s.open(null)}>
              Done <Check size={18} />
            </button>
          </div>
          <button className="link" onClick={() => s.open('tuner')}>
            <AudioLines size={17} />
            Open tuner
          </button>
        </>
      ) : (
        <>
          <div className="info-row">
            <span>
              <AudioLines />
            </span>
            <div>
              <h3>Plug in or play out loud</h3>
              <p>Use a USB interface, or point your mic toward a bass amp. Pluck one note at a time.</p>
            </div>
          </div>
          <div className="info-row">
            <span>
              <Headphones />
            </span>
            <div>
              <h3>Put on headphones</h3>
              <p>Keep the backing track out of your mic. Wired headphones give the quickest response.</p>
            </div>
          </div>
          <p className="small-note">
            Practice waits for the right pitch. Challenge checks pitch and timing against the drums.
          </p>
          <Enable mic={mic} />
          <button
            className="link"
            onClick={() => {
              mic.stop()
              s.open(null)
            }}
          >
            Continue without a mic
          </button>
        </>
      )}
    </Dialog>
  )
}
export function Tuner({ studio: s }: { studio: Studio }) {
  const mic = s.mic
  const [manual, setManual] = useState<number | null>(null)
  const [audition, setAudition] = useState<number | null>(null)
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(
    () => () => {
      clearTimeout(timeout.current)
      stopPreview()
    },
    [],
  )
  const detected = mic.frame.pitch
  const exact = detected ? detected.midi + detected.cents / 100 : null
  const nearest =
    exact === null
      ? null
      : tuning.reduce<number>(
          (best, midi) => (Math.abs(midi - exact) < Math.abs(best - exact) ? midi : best),
          tuning[0],
        )
  const aim = manual ?? nearest
  const delta = exact === null || aim === null ? null : Math.round((exact - aim) * 100)
  const tuned = delta !== null && Math.abs(delta) <= 5
  const unheard = mic.on ? 'Pluck an open string' : 'Choose a reference note'
  const tip =
    delta === null
      ? unheard
      : tuned
        ? 'In tune'
        : Math.abs(delta) > 150
          ? 'Check the string'
          : delta > 0
            ? 'Sharp · tune down'
            : 'Flat · tune up'
  const speak = (midi: number) => {
    clearTimeout(timeout.current)
    if (midi === audition) {
      stopPreview()
      setAudition(null)
      return
    }
    setAudition(midi)
    preview(midi, 2.1, undefined, 0.85)
    timeout.current = setTimeout(() => setAudition(null), 2200)
  }
  return (
    <Dialog
      title="Bass tuner"
      name="tuner"
      eyebrow="Standard tuning · A = 440 Hz"
      close={() => s.open(null)}
    >
      <div className={'tuner-display' + (tuned ? ' in-tune' : '')}>
        <div className="tune-mark">
          {aim === null ? '—' : midiName(aim)}
          {tuned && <Check size={28} />}
        </div>
        <div className="gauge">
          {Array.from({ length: 21 }, (_, index) => (
            <i key={index} className={index === 10 ? 'mid' : ''} />
          ))}
          <span
            className="gauge-needle"
            style={{ left: Math.max(0, Math.min(100, 50 + (delta ?? 0))) + '%' }}
          />
        </div>
        <div className="gauge-labels">
          <span>−50</span>
          <span>{delta === null ? 'cents' : (delta > 0 ? '+' : '') + delta + ' cents'}</span>
          <span>+50</span>
        </div>
        <b>{tip}</b>
        <p>
          {detected
            ? midiName(detected.midi) + ' · ' + detected.frequency.toFixed(1) + ' Hz'
            : aim
              ? frequency(aim).toFixed(1) + ' Hz target'
              : 'E1 · A1 · D2 · G2'}
        </p>
      </div>
      <div className="tuner-title">
        <h3>Open strings</h3>
        <button
          className={manual === null ? 'auto on' : 'auto'}
          aria-pressed={manual === null}
          onClick={() => setManual(null)}
        >
          Auto
        </button>
      </div>
      <div className="string-select">
        {[3, 2, 1, 0].map((i) => (
          <button
            key={i}
            className={'s' + i + (aim === tuning[i] ? ' chosen' : '')}
            aria-pressed={manual === tuning[i]}
            onClick={() => {
              setManual(tuning[i])
              speak(tuning[i])
            }}
          >
            <span>
              {strings[i]} {audition === tuning[i] ? <Volume2 size={18} /> : <Speaker size={15} />}
            </span>
            <small>{frequency(tuning[i]).toFixed(1)} Hz</small>
          </button>
        ))}
      </div>
      <p className="micro-copy">
        Tap a string to hear it and lock the target. Auto finds the nearest open string.
      </p>
      {mic.on ? (
        <>
          <Meter mic={mic} />
          <div className="actions">
            <button className="secondary-button" onClick={mic.stop}>
              <MicOff size={18} />
              Turn off
            </button>
            <button className="solid-button" onClick={() => s.open(null)}>
              Back to lesson
            </button>
          </div>
        </>
      ) : (
        <Enable mic={mic} />
      )}
    </Dialog>
  )
}
