import { memo, useEffect, useMemo, useState, type CSSProperties } from 'react'
import {
  ArrowRight,
  AudioLines,
  Link2,
  Check,
  ChevronDown,
  Disc3,
  FileMusic,
  FolderPlus,
  ListMusic,
  Mic,
  MicOff,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  SlidersHorizontal,
  SkipBack,
  SkipForward,
  Split,
  Timer,
  Volume2,
  X,
  Guitar,
  ChevronRight,
  CircleHelp,
} from 'lucide-react'
import { midiName } from '../music/course'
import { songLink } from '../chapters/share'
import { secondsLabel } from '../chapters/score'
import { clamp, type Scope } from '../chapters/timeline'
import { jamPresets, type MixPreset } from '../audio/jam'
import { useJam, type Jam } from '../audio/useJam'
import type { Studio } from '../useStudio'
import { Tab } from './Tab'
import { fretName } from './Fretboard'
import { BandMixer, MixFaders } from './BandMixer'
import { Metronome } from './Artwork'

export const Wave = memo(function Wave({
  samples,
  from,
  to,
}: {
  samples: Float32Array
  from: number
  to: number
}) {
  const path = useMemo(() => {
    const count = 184
    let d = ''
    for (let i = 0; i < count; i++) {
      const at = (from + (i * (to - from)) / count) * samples.length
      const end = Math.min(
        samples.length,
        Math.ceil((from + ((i + 1) * (to - from)) / count) * samples.length),
      )
      let peak = 0
      for (let t = Math.floor(at); t < end; t++) peak = Math.max(peak, samples[t] ?? 0)
      const h = Math.round(2 + peak * 26)
      d += 'M' + (i * 4 + 2) + ' ' + (30 - h) + 'v' + h * 2
    }
    return d
  }, [samples, from, to])
  return (
    <svg className="audio-wave" aria-hidden="true" viewBox="0 0 736 60" preserveAspectRatio="none">
      <path d={path} stroke="currentColor" fill="none" strokeWidth={2.7} strokeLinecap="round" />
    </svg>
  )
})

function showPlayer() {
  const controls = document.querySelector('.wave-player')
  if (controls && controls.getBoundingClientRect().top < 0)
    controls.scrollIntoView({ block: 'start', behavior: 'instant' })
}
function WavePlayer({ jam: j, s }: { jam: Jam; s: Studio }) {
  const { from, to } = j.range
  const progress = clamp((j.position - from) / (to - from), 0, 1)
  const { chapter: c } = s
  const section = c.sections[j.current]
  const [setting, setSetting] = useState(false)
  const head = j.preparing
    ? 'Loading instruments…'
    : j.count
      ? 'Count in · ' + j.count
      : j.clip
        ? 'Bar ' + j.follow.barNo
        : section.name
  const value = typeof j.scope === 'number' ? String(j.scope) : j.scope
  const adjust = (a: number, b: number) => {
    if (b - a >= 0.5 && Number.isFinite(a + b) && a >= 0 && b <= j.length)
      j.changeScope('range', { from: a, to: b })
  }
  return (
    <div className="wave-player">
      <div className="wave-top">
        <label className="range-choice">
          <ListMusic size={18} />
          <b>
            {j.scope === 'day'
              ? 'Today’s section'
              : j.scope === 'song'
                ? j.clip
                  ? 'Full clip'
                  : 'Full song'
                : j.scope === 'range'
                  ? 'A–B loop'
                  : c.sections[j.scope].name}
          </b>
          <ChevronDown size={17} />
          <select
            aria-label="Play-along section"
            value={value}
            onChange={(e) => {
              const v = e.currentTarget.value
              j.changeScope(/^\d+$/.test(v) ? Number(v) : (v as Scope))
            }}
          >
            {!j.clip && s.day !== 6 && (
              <option value="day">Today’s section · {s.study.title}</option>
            )}
            <option value="song">
              {j.clip ? 'Full clip' : 'Full song'} · {secondsLabel(j.length)}
            </option>
            {j.scope === 'range' && <option value="range">A–B loop</option>}
            {!j.clip && (
              <optgroup label="Song sections">
                {c.sections.map((sec, i) => (
                  <option key={i} value={i}>
                    {secondsLabel(j.cues[i])} · {sec.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </label>
        <button className="ab-toggle" aria-expanded={setting} onClick={() => setSetting(!setting)}>
          <Split size={16} />
          A–B
        </button>
        <span className="wave-clock">
          {secondsLabel(j.position)} <span>/ {secondsLabel(to)}</span>
        </span>
      </div>
      <div className="wave-box" style={{ '--elapsed': progress * 100 + '%' } as CSSProperties}>
        <Wave samples={j.waveform} from={from / j.length} to={to / j.length} />
        <div className="wave-complete">
          <Wave samples={j.waveform} from={from / j.length} to={to / j.length} />
        </div>
        {!j.clip &&
          j.cues.map((time, i) =>
            time <= from + 0.01 || time >= to - 0.01 ? null : (
              <i
                className="section-divide"
                key={i}
                style={{ left: ((time - from) / (to - from)) * 100 + '%' }}
              />
            ),
          )}
        <span className="wave-needle" />
        <input
          type="range"
          min={from}
          max={to}
          step={0.01}
          value={j.position}
          aria-label="Seek in recording"
          aria-valuetext={secondsLabel(j.position)}
          onPointerDown={j.beginScrub}
          onPointerUp={j.endScrub}
          onPointerCancel={j.endScrub}
          onChange={(e) => j.seek(+e.currentTarget.value)}
        />
      </div>
      <div className="wave-info">
        <b>
          <span className={'play-indicator' + (j.playing ? ' running' : '')} />
          {head}
        </b>
        <span>
          {j.track
            ? j.track.type === 'mix'
              ? 'Separated bass'
              : 'Imported stems'
            : `Bar ${j.follow.barNo} · ${j.follow.bar.chord} · ${j.follow.bar.meter}/4`}
        </span>
      </div>
      {setting && (
        <div className="loop-editor">
          <div>
            <b>Loop a passage</b>
            <button
              onClick={() => {
                j.changeScope('song')
                setSetting(false)
              }}
            >
              Reset <RotateCcw size={14} />
            </button>
          </div>
          <p>Move the playhead and set each end, or enter seconds.</p>
          <div className="loop-points">
            <button disabled={j.position > to - 0.5} onClick={() => adjust(j.position, to)}>
              Set A
            </button>
            <input
              aria-label="Loop start in seconds"
              type="number"
              step=".01"
              min="0"
              max={to - 0.5}
              defaultValue={from.toFixed(2)}
              key={'a' + from}
              onBlur={(e) => {
                const a = clamp(+e.currentTarget.value, 0, to - 0.5)
                adjust(a, to)
                e.currentTarget.value = a.toFixed(2)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
              }}
            />
            <button disabled={j.position < from + 0.5} onClick={() => adjust(from, j.position)}>
              Set B
            </button>
            <input
              aria-label="Loop end in seconds"
              type="number"
              step=".01"
              min={from + 0.5}
              max={j.length}
              defaultValue={to.toFixed(2)}
              key={'b' + to}
              onBlur={(e) => {
                const b = clamp(+e.currentTarget.value, from + 0.5, j.length)
                adjust(from, b)
                e.currentTarget.value = b.toFixed(2)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function Levels({ jam: j, s }: { jam: Jam; s: Studio }) {
  return (
    <>
      <div className="mix-presets" role="group" aria-label="Bass mix">
        {(Object.keys(jamPresets) as MixPreset[]).map((key) => (
          <button key={key} aria-pressed={j.chosen === key} onClick={() => j.preset(key)}>
            {key}
          </button>
        ))}
        <button
          title="Adjust levels"
          aria-expanded={j.adjusting}
          aria-label="Adjust levels"
          onClick={() => j.setAdjusting(!j.adjusting)}
        >
          <SlidersHorizontal size={17} />
        </button>
      </div>
      {!j.track && <BandMixer jam={j} chapter={s.chapter} reduced={s.course.progress.reduced} />}
      {j.adjusting && <MixFaders jam={j} />}
    </>
  )
}
function Transport({ jam: j }: { jam: Jam }) {
  return (
    <div className="transport jam-controls">
      <div className="transport-left">
        <label className="speed range-choice" title="Speed without changing pitch">
          {j.rate}×<ChevronDown size={16} />
          <select
            value={j.rate}
            aria-label="Play-along speed"
            onChange={(e) => j.tempo(+e.target.value)}
          >
            {[0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1, 1.1, 1.25].map((v) => (
              <option key={v} value={v}>
                {v}×
              </option>
            ))}
          </select>
        </label>
        <button
          className="icon-button"
          title="Repeat selection"
          aria-label="Repeat selection"
          aria-pressed={j.loop}
          onClick={j.repeat}
        >
          <Repeat />
        </button>
      </div>
      <div className="transport-mid">
        <button
          className="icon-button"
          aria-label={j.clip ? 'Previous clip phrase' : 'Previous song section'}
          title={j.clip ? 'Previous phrase' : 'Previous section'}
          onClick={() => j.nextSection(-1)}
        >
          <SkipBack fill="currentColor" />
        </button>
        <button
          className="play-button"
          aria-label={j.playing ? 'Pause play-along' : 'Start play-along'}
          title={j.playing ? 'Pause' : 'Play'}
          onClick={j.toggle}
        >
          {j.playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
        </button>
        <button
          className="icon-button"
          aria-label={j.clip ? 'Next clip phrase' : 'Next song section'}
          title={j.clip ? 'Next phrase' : 'Next section'}
          onClick={() => j.nextSection(1)}
        >
          <SkipForward fill="currentColor" />
        </button>
      </div>
      <div className="transport-right">
        <button
          className="icon-button"
          aria-label="Four-beat count-in"
          title="Four-beat count-in"
          aria-pressed={j.lead}
          onClick={() => j.setLead(!j.lead)}
        >
          <Timer />
        </button>
        <button
          className="icon-button"
          aria-label="Play-along metronome"
          title={
            j.clip
              ? 'Steady 4/4 click'
              : j.track
                ? 'Metronome follows section markers'
                : 'Metronome'
          }
          aria-pressed={j.levels.metro}
          onClick={() => j.changeLevels({ metro: !j.levels.metro })}
        >
          <Metronome size={22} />
        </button>
      </div>
    </div>
  )
}

function JamGuide({ jam: j, s }: { jam: Jam; s: Studio }) {
  const target = j.activeNote
  const actual = s.mic.on && s.mic.frame.pitch
  const active = target ? midiName(target.midi) : null
  return (
    <section className="jam-guide">
      <div className="jam-guide-head">
        <button
          className="fold-tab"
          onClick={() => j.setShowTab(!j.showTab)}
          aria-expanded={j.showTab}
        >
          <Guitar size={19} />
          {j.track ? 'Detected bass' : 'Follow the tab'}
          <ChevronDown size={16} />
        </button>
        <span className="current-cue">
          {target && j.count === 0
            ? `${active} · ${fretName(target)}`
            : j.count
              ? 'Get ready'
              : j.playing
                ? 'Rest'
                : j.track
                  ? 'Estimated pitches'
                  : 'Guide bass'}
        </span>
      </div>
      {j.showTab && (
        <>
          {j.phrase.notes.length ? (
            <Tab
              estimates={!!j.track}
              phrase={j.phrase}
              meter={j.follow.bar.meter}
              swing={!j.track && j.follow.bar.kit === 'swing'}
              position={j.tick}
              playing={j.playing}
              disabled={false}
              noteNames={s.names}
              pick={(i) => {
                const n = j.phrase.notes[i]
                j.seek(
                  j.follow.from + (n.tick / j.phrase.ticks) * (j.follow.to - j.follow.from),
                  false,
                )
                enginePreview(n.midi)
              }}
            />
          ) : (
            <p className="rest-notice">
              {j.track
                ? 'No clear bass pitches here. Listen in Bass solo to check.'
                : 'The bass rests here. Count through to the next entrance.'}
            </p>
          )}
          <div className="jam-guide-foot">
            {s.mic.on ? (
              <span className={actual && active && actual.midi === target?.midi ? 'match' : ''}>
                <Mic size={16} />
                {actual ? 'You · ' + midiName(actual.midi) : 'Listening'}
                {j.playing && !j.count ? ' · ' + j.liveHits + ' matched' : ''}
              </span>
            ) : (
              <span>{j.track ? 'Estimates · check by ear' : 'Tap a fret to hear it'}</span>
            )}
            <button onClick={j.useBar} disabled={j.blockIndex < 0}>
              Practice these notes <ArrowRight size={16} />
            </button>
          </div>
        </>
      )}
    </section>
  )
}
import { preview as enginePreview } from '../music/engine'
function TakeFeedback({ jam: j, s }: { jam: Jam; s: Studio }) {
  const result = j.summary
  if (!result) return null
  const { total, matched, played, timing, missed, wrong, review } = result
  const label =
    matched === 0
      ? ''
      : Math.abs(timing) < 28
        ? 'Right on the beat'
        : Math.abs(timing) + ' ms ' + (timing < 0 ? 'early' : 'late') + ' on average'
  const trouble = review === null ? null : s.blocks[review]
  return (
    <div className="take-feedback" role="status">
      <div>
        <Mic size={18} />
        <strong>{played ? matched + ' of ' + total + ' pitches matched' : 'No notes heard'}</strong>
        {matched === total && <Check size={17} />}
      </div>
      {played ? (
        <p>
          {[
            label,
            wrong ? wrong + ' different ' + (wrong === 1 ? 'pitch' : 'pitches') : '',
            missed ? missed + ' missed' : '',
            result.extra ? result.extra + ' extra' : '',
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      ) : (
        <p>Try the tuner, check input volume and use headphones.</p>
      )}
      {j.track && <p>Compared with estimated pitches. Check the bass solo by ear.</p>}
      {played > 0 && trouble && review !== null && (
        <button onClick={() => s.chooseBlock(review)}>
          Practice {trouble.label} <ArrowRight size={16} />
        </button>
      )}
    </div>
  )
}
function ShareSong({ id }: { id: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle')
  const link = songLink(id)
  useEffect(() => {
    if (state !== 'copied') return
    const timer = window.setTimeout(() => setState('idle'), 2800)
    return () => clearTimeout(timer)
  }, [state])
  async function share() {
    if (state === 'manual') {
      setState('idle')
      return
    }
    try {
      await navigator.clipboard.writeText(link)
      setState('copied')
    } catch {
      setState('manual')
    }
  }
  return (
    <>
      <button
        className="share-song"
        type="button"
        title="Copy a link to this chapter’s full practice band. Your audio and progress stay private."
        onClick={share}
      >
        {state === 'copied' ? <Check size={16} /> : <Link2 size={16} />}
        <span role="status">
          {state === 'copied' ? 'Link copied' : state === 'manual' ? 'Hide link' : 'Copy song link'}
        </span>
      </button>
      {state === 'manual' && (
        <label className="song-link">
          Share this chapter
          <input
            readOnly
            aria-label="Song link"
            value={link}
            onFocus={(e) => e.currentTarget.select()}
            onClick={(e) => e.currentTarget.select()}
          />
        </label>
      )}
    </>
  )
}

export function PlayAlong({ studio: s }: { studio: Studio }) {
  const j = useJam(s)
  const [info, setInfo] = useState(false)
  const { track } = j
  const mic = s.mic
  const { entry } = s.recordings
  const current = s.chapter.sections[j.current]
  const dayBlocks = s.blocks.filter(
    (b) => j.clip || s.day === 6 || s.chapter.sections[b.section].day === s.day,
  )
  const learned = dayBlocks.filter((b) => s.rehearsed.includes(b.anchor))
  const next = dayBlocks.find((b) => !s.rehearsed.includes(b.anchor)) ?? dayBlocks[0]
  return (
    <div className="player-inside play-along">
      <div className="source-row">
        <button
          className="track-name"
          onClick={() => (entry ? s.recordings.select(!track) : setInfo(!info))}
          title={track?.title ?? 'Basscamp practice arrangement'}
        >
          <span>{track ? <FileMusic size={22} /> : <Disc3 size={23} />}</span>
          <span>
            <strong>{track ? track.title : 'Practice band'}</strong>
            <small>
              {entry
                ? track
                  ? 'Switch to practice band'
                  : 'Switch to my recording'
                : 'Instrumental'}
            </small>
          </span>
        </button>
        <button className="add-track" onClick={() => s.open('recording')}>
          <FolderPlus size={17} />
          {entry
            ? 'Recordings'
            : s.recordings.files.includes(s.base.id)
              ? 'Open recording'
              : 'Add recording'}
        </button>
        <button
          className={'mic-button' + (mic.on ? ' listening' : '')}
          title="Microphone settings"
          aria-label={mic.on ? 'Mic on' : 'Mic off'}
          onClick={() => s.open('connect')}
        >
          {mic.on ? <Mic size={17} /> : <MicOff size={17} />}
          <span>{mic.on ? 'Mic on' : 'Mic off'}</span>
        </button>
      </div>
      {s.recordings.warning && <p className="local-warning">{s.recordings.warning}</p>}
      <Levels jam={j} s={s} />
      {!track && j.fallback && !j.preparing && (
        <div className="local-warning" role="status">
          Some samples took too long to load. Synth sounds cover missing parts until the samples are
          ready.
        </div>
      )}
      <WavePlayer jam={j} s={s} />
      <Transport jam={j} />
      <div className="jam-tools">
        <button onClick={() => setInfo(!info)} aria-expanded={info}>
          <CircleHelp size={15} />
          How it works
        </button>
        {!track && <ShareSong id={s.base.id} />}
        {track && !j.clip && (
          <button onClick={() => s.open('markers')}>
            <AudioLines size={15} />
            Edit section times
          </button>
        )}
        <button onClick={() => j.seek(j.range.from)}>
          <RotateCcw size={14} />
          Restart
        </button>
      </div>
      {j.clip && (
        <div className="clip-status">
          <div>
            <b>{track?.demo ? 'Demo mix' : 'Clip mode'}</b> · 4/4
            <label>
              <input
                type="number"
                min={35}
                max={240}
                defaultValue={j.clipTempo}
                key={j.clipTempo}
                aria-label="Clip BPM"
                onBlur={(e) => {
                  const bpm = clamp(Math.round(+e.target.value || j.clipTempo), 35, 240)
                  if (bpm !== j.clipTempo) void s.recordings.setClipTempo(bpm)
                  e.target.value = String(bpm)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur()
                }}
              />{' '}
              BPM
            </label>
          </div>
          <p>
            {track?.demo ? (
              <>
                This is an original 16-bar funk groove. Try Bass solo, then No bass.{' '}
                <button onClick={() => s.recordings.select(false)}>Return to {s.base.title}</button>
              </>
            ) : (
              <>
                Use a short clip for extra practice. For chapter credit,{' '}
                <button onClick={() => void s.recordings.setClipTempo(0)}>
                  fit to the song map
                </button>{' '}
                or use the practice band.
              </>
            )}
          </p>
        </div>
      )}
      {info && (
        <div className="jam-info">
          <button type="button" onClick={() => setInfo(false)} aria-label="Hide play-along help">
            <X size={18} />
          </button>
          <strong>From the groove to the full song</strong>
          <p>
            The practice band plays an instrumental arrangement of the whole song. For the original
            performance and vocals, add a recording you have permission to use.
          </p>
          <p>
            Bass up brings the line forward. No bass leaves the rest of the band playing. In the
            practice band, tap an instrument to hear it solo, then tap it again to return. Use the
            sliders to mute or balance parts. Full mix resets the instruments.
          </p>
          <p>
            Choose a section, repeat it, or set A and B at the playhead. The timer adds four clicks
            before playback. Space plays or pauses. Arrow keys jump five seconds.
          </p>
          <p>
            Play today’s passage from the start for 10 XP, or finish each of its sections
            separately. Day 7 needs a full-song pass. Clips and A–B loops are for extra practice.
          </p>
          <p>
            With a mic, use headphones. After a pass you’ll see which notes you matched since the
            last start or tempo change. Play-along credit tracks participation. Use Challenge for a
            score.
          </p>
          {track && (
            <p>
              Separation and pitch hints are estimates. Some sound can bleed through. Edit section
              times to match your file. Out-of-range notes move by an octave. The click follows the
              estimated map.
            </p>
          )}
        </div>
      )}
      {j.error && (
        <p className="error" role="alert">
          {j.error}
        </p>
      )}
      {j.partCount && (
        <div className="jam-win" role="status">
          <Check size={18} />
          <b>{j.partCount}</b>
          <button
            onClick={() => {
              const index = s.chapter.sections.findIndex(
                (sec) => sec.day === s.day && !s.history?.passages?.includes(sec.index),
              )
              if (index >= 0) j.changeScope(index)
            }}
          >
            Next section <ChevronRight size={16} />
          </button>
        </div>
      )}
      {j.completed !== null && (
        <div className="jam-win" role="status">
          <Check size={20} />
          <b>
            {s.day === 6 ? 'Full song played!' : 'Pass complete!'}{' '}
            {j.completed > 0 ? '+' + j.completed + ' XP' : ''}
          </b>
          <button onClick={() => s.open('plan')}>
            Day progress <ChevronRight size={16} />
          </button>
        </div>
      )}
      <TakeFeedback s={s} jam={j} />
      <JamGuide s={s} jam={j} />
      <div className="song-map">
        {next && (
          <div className="study-all">
            <span>
              <b>
                {j.clip
                  ? 'Practice by phrase'
                  : s.day === 6
                    ? 'All song phrases'
                    : 'Today’s phrases'}
              </b>
              <small>
                {learned.length} of {dayBlocks.length} played · Rests skipped
              </small>
            </span>
            <button onClick={() => s.chooseBlock(s.blocks.indexOf(next))}>
              {learned.length === dayBlocks.length
                ? 'Review'
                : learned.length
                  ? 'Continue'
                  : 'Start practice'}{' '}
              <ArrowRight size={16} />
            </button>
          </div>
        )}
        {j.clip ? (
          <div className="map-title">
            <h3>Clip phrases</h3>
            <span>{secondsLabel(j.length)}</span>
          </div>
        ) : (
          <>
            <div className="map-title">
              <h3>Song map</h3>
              <span>
                {s.chapter.sections.length} sections · {secondsLabel(j.length)}
              </span>
            </div>
            {track && (
              <p>
                Section times are estimates.{' '}
                <button onClick={() => s.open('markers')}>Adjust to your version</button>
              </p>
            )}
            {s.base.id === 'super' && (
              <p>The practice band plays in E. Stevie Wonder’s recording is a semitone lower.</p>
            )}
            <div className="map-choices">
              {s.day !== 6 && (
                <button
                  className={j.scope === 'day' ? 'selected' : ''}
                  onClick={() => {
                    j.changeScope('day')
                    showPlayer()
                  }}
                >
                  Day {s.day + 1} · {s.study.title}
                </button>
              )}
              <button
                className={j.scope === 'song' ? 'selected' : ''}
                onClick={() => {
                  j.changeScope('song')
                  showPlayer()
                }}
              >
                Full song
              </button>
            </div>
          </>
        )}
        {j.clip ? (
          <div className="map-list clip-list">
            {s.blocks.map((b, i) => (
              <button
                key={i}
                className={i === j.blockIndex ? 'current' : ''}
                onClick={() => {
                  j.jumpToBlock(b.window.from)
                  showPlayer()
                }}
              >
                <span className="map-time">{secondsLabel(b.window.from)}</span>
                <b>{b.label.slice(7)}</b>
                {s.rehearsed.includes(b.anchor) ? (
                  <Check size={16} />
                ) : (
                  <small>{b.phrase.notes.length} notes</small>
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className="map-list">
            {s.chapter.sections.map((section, i) => (
              <button
                key={i}
                className={section === current ? 'current' : ''}
                aria-pressed={j.scope === i}
                onClick={() => {
                  j.changeScope(i)
                  showPlayer()
                }}
              >
                <span className="map-time">{secondsLabel(j.cues[i])}</span>
                <b>{section.name}</b>
                {s.history?.passages?.includes(i) && <Check size={15} aria-label="Played" />}
                {section === current && j.playing ? (
                  <Volume2 size={16} />
                ) : (
                  <small>Day {section.day + 1}</small>
                )}
              </button>
            ))}
          </div>
        )}
        {track && !j.clip && (
          <button
            className="link clip-link"
            onClick={() => void s.recordings.setClipTempo(s.base.bpm)}
          >
            Use as a short clip
          </button>
        )}
      </div>
    </div>
  )
}
