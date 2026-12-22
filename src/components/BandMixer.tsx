import { useEffect, useRef, type CSSProperties } from 'react'
import { Drum, GuitarElectric, Piano, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { type Jam } from '../audio/useJam'
import { partNames, type Part } from '../audio/parts'
import { partPeak } from '../music/engine'
import type { Chapter } from '../chapters/score'

function PartIcon({ part }: { part: Part }) {
  const props = { size: 17, strokeWidth: 2, 'aria-hidden': true } as const
  if (part === 'drums') return <Drum {...props} />
  if (part === 'guitar') return <GuitarElectric {...props} />
  if (part === 'keys') return <Piano {...props} />
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      width="18"
      height="18"
    >
      {part === 'horns' ? (
        <>
          <path d="M2 10h11q5 0 8-5v13q-3-5-8-5H7c-4 0-4 5 0 5h5q3 0 3-3v-2M2 9v2" />
          <path d="M7 7v6m4-6v6M6 7h2m2 0h2" />
        </>
      ) : (
        <>
          <path d="m9 15 12-12m-9 5a3.5 3.5 0 0 0-5 1 3.8 3.8 0 0 1-3 4c-3 4 3 10 7 7a3.8 3.8 0 0 1 4-3 3.5 3.5 0 0 0 1-5M8 14l2 2M18 4l2 2" />
          <path d="m7 4 14 14" />
        </>
      )}
    </svg>
  )
}

function LevelMeter({ part, enabled }: { part: Part; enabled: boolean }) {
  const meter = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = meter.current
    if (!enabled || !el) return
    let frame = 0,
      previous = 0,
      peak = 0
    function draw(t: number) {
      if (t - previous >= 40) {
        peak = Math.max(peak * 0.71, partPeak(part))
        el!.style.setProperty('--level', peak.toFixed(2))
        previous = t
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      el.style.removeProperty('--level')
    }
  }, [part, enabled])
  return (
    <span ref={meter} className="band-meter" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  )
}

export function BandMixer({
  jam: j,
  chapter: c,
  reduced,
}: {
  jam: Jam
  chapter: Chapter
  reduced: boolean
}) {
  const { solo, chart, levels } = j
  const here = j.follow.bar.index
  const selectedPart = solo ?? (j.chosen === 'Bass solo' ? 'bass' : undefined)
  const active = (index: number) =>
    selectedPart === 'bass'
      ? c.bars[index].notes.length > 0
      : selectedPart && chart.bars[index].active.has(selectedPart)
  const nextBar =
    selectedPart && !active(here)
      ? (c.bars.find((b) => b.index > here && active(b.index)) ??
        c.bars.find((b) => active(b.index)))
      : undefined
  const noBand = !solo && (!levels.band || chart.players.every((p) => levels.strips?.[p] === 0))
  return (
    <>
      <div
        className="band-solo"
        role="group"
        aria-label="Solo a band instrument"
        style={{ '--players': chart.players.length } as CSSProperties}
      >
        <span>Solo</span>
        {chart.players.map((part) => {
          const selected = solo === part
          const quiet = solo ? !selected : !levels.band || levels.strips?.[part] === 0
          const title = partNames[part]
          return (
            <button
              type="button"
              key={part}
              aria-pressed={selected}
              aria-label={'Solo ' + title}
              title={
                selected ? 'Return to previous mix' : 'Hear ' + title.toLowerCase() + ' on its own'
              }
              onClick={() => j.audition(part)}
              className={quiet ? 'suppressed' : ''}
            >
              <PartIcon part={part} />
              {title}
              {quiet ? (
                <VolumeX size={14} aria-hidden="true" />
              ) : (
                <LevelMeter
                  part={part}
                  enabled={j.playing && !j.count && !j.preparing && !reduced && !!levels.volume}
                />
              )}
            </button>
          )
        })}
      </div>
      {selectedPart && nextBar && (
        <div className="solo-cue">
          <span>
            {solo ? partNames[solo] : 'Bass'} rest{!solo || solo === 'guitar' ? 's' : ''} here.
          </span>
          <button onClick={() => j.jumpToBlock(nextBar.time)}>
            Jump to {c.sections[nextBar.section].name} · bar {nextBar.index + 1}
          </button>
        </div>
      )}
      {!levels.volume && (
        <div className="solo-cue">
          <span>Volume is off.</span>
          <button onClick={() => j.changeLevels({ volume: 88 })}>Restore volume</button>
        </div>
      )}
      {noBand && !levels.bass && (
        <div className="solo-cue">
          <span>All instruments are muted.</span>
          <button onClick={() => j.preset('Full mix')}>Restore full mix</button>
        </div>
      )}
    </>
  )
}

function Fader({
  name,
  value,
  max,
  change,
}: {
  name: string
  value: number
  max: number
  change: (v: number) => void
}) {
  const prior = useRef(100)
  if (value > 0) prior.current = value
  return (
    <div className="band-fader">
      <button
        type="button"
        onClick={() => change(value ? 0 : prior.current)}
        aria-label={(value ? 'Mute ' : 'Unmute ') + name}
        title={(value ? 'Mute ' : 'Unmute ') + name}
        className={!value ? 'off' : ''}
      >
        {value ? <Volume2 size={17} /> : <VolumeX size={17} />}
      </button>
      <label>
        <span>{name}</span>
        <input
          type="range"
          aria-label={'Play-along ' + name}
          min={0}
          max={max}
          value={value}
          onChange={(e) => change(+e.currentTarget.value)}
        />
        <b>{value}%</b>
      </label>
    </div>
  )
}

export function MixFaders({ jam: j }: { jam: Jam }) {
  const { levels } = j
  return (
    <div className="jam-sliders" role="group" aria-label="Adjust mix">
      <Fader
        name="Bass"
        value={levels.bass}
        max={160}
        change={(bass) => j.changeLevels({ bass, solo: undefined })}
      />
      <Fader
        name="Band"
        value={levels.band}
        max={100}
        change={(band) => j.changeLevels({ band, solo: undefined })}
      />
      {!j.track && (
        <div className="band-channels">
          {j.chart.players.map((part) => (
            <Fader
              key={part}
              name={partNames[part]}
              value={levels.strips?.[part] ?? 100}
              max={150}
              change={(v) => j.setStrip(part, v)}
            />
          ))}
        </div>
      )}
      <Fader
        name="Volume"
        value={levels.volume}
        max={100}
        change={(volume) => j.changeLevels({ volume })}
      />
      <button
        className="reset-mix"
        onClick={() => {
          j.changeLevels({ volume: 88, bass: 100, band: 100, strips: {}, solo: undefined })
          j.setAdjusting(false)
        }}
      >
        Reset levels <RotateCcw size={14} />
      </button>
    </div>
  )
}
