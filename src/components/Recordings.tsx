import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  AudioLines,
  Check,
  ChevronRight,
  Disc3,
  FileAudio,
  HardDrive,
  LoaderCircle,
  LockKeyhole,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Scissors,
  Trash2,
  Upload,
} from 'lucide-react'
import { Dialog } from './Layout'
import type { Studio } from '../useStudio'
import { secondsLabel } from '../chapters/score'
import { clamp, makeCues, cueAt, cueLimits, moveCue } from '../chapters/timeline'
import { demoRecording } from '../audio/tracks'
import { JamClock } from '../audio/jam'
import * as engine from '../music/engine'
import { Wave } from './PlayAlong'

function PickFile({
  name,
  file,
  set,
}: {
  name: string
  file?: File
  set: (f: File | undefined) => void
}) {
  const [over, setOver] = useState(false)
  return (
    <label
      className={'file-pick' + (over ? ' over' : '') + (file ? ' loaded' : '')}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        set(e.dataTransfer.files[0])
      }}
    >
      <input
        type="file"
        aria-label={name}
        accept="audio/*,.mp3,.wav,.flac,.m4a,.ogg,.aac,.opus"
        onChange={(e) => set(e.target.files?.[0])}
      />
      {file ? <FileAudio size={26} /> : <Upload size={25} />}
      <span>
        <b>{name}</b>
        <small>{file ? file.name : 'Choose an audio file or drop it here'}</small>
      </span>
      {file ? <Check size={18} /> : <ChevronRight size={18} />}
    </label>
  )
}
export function RecordingsDialog({ studio: s }: { studio: Studio }) {
  const lib = s.recordings
  const { entry } = lib
  const hasSaved = lib.files.includes(s.base.id)
  const [pair, setPair] = useState(false)
  const [file, setFile] = useState<File>()
  const [stem, setStem] = useState<File>()
  const [save, setSave] = useState(false)
  const [progress, setProgress] = useState<{ label: string; fraction: number } | null>(null)
  const [error, setError] = useState('')
  const [removing, setRemoving] = useState(false)
  const controller = useRef<AbortController | null>(null)
  const close = () => {
    controller.current?.abort()
    s.open(null)
  }
  const locked = progress?.label === 'Saving on this device'
  useEffect(() => () => controller.current?.abort(), [])
  async function read(restore = false, demo = false) {
    setError('')
    setRemoving(false)
    setProgress({ label: 'Reading audio', fraction: 0 })
    const token = (controller.current = new AbortController())
    try {
      const mix = demo ? await demoRecording(token.signal) : restore ? undefined : file
      await lib.load(
        mix,
        demo || restore ? undefined : pair ? stem : undefined,
        demo || restore ? false : save,
        token.signal,
        (label, fraction) => {
          if (!token.signal.aborted) setProgress({ label, fraction })
        },
        demo,
      )
      if (!token.signal.aborted) {
        s.setJamStart(null)
        s.goJam()
      }
    } catch (err) {
      if (!token.signal.aborted) {
        setProgress(null)
        setError(err instanceof Error ? err.message : 'Could not open this file. Try a local WAV or MP3.')
      }
    }
  }
  const content = progress ? (
    <div className="read-progress" role="status">
      <div className="reading">
        <Disc3 size={48} />
        <AudioLines size={38} />
      </div>
      <h3>{progress.label}</h3>
      <progress value={progress.fraction} max={1} aria-label="Audio analysis progress" />
      <p>{Math.round(100 * progress.fraction)}% · Processing on this device</p>
      <p className="micro-copy">Keep this tab open. Long recordings may take a minute or more.</p>
      {!locked && (
        <button
          className="link"
          onClick={() => {
            controller.current?.abort()
            setProgress(null)
          }}
        >
          Cancel analysis
        </button>
      )}
    </div>
  ) : (
    <>
      <p>
        Use a local recording of <strong>{s.base.title}</strong> that you have permission to edit. Audio
        stays on this device.
      </p>
      {(entry || hasSaved) && (
        <section className="stored-track">
          <button
            className="saved-source"
            onClick={() => {
              if (entry) {
                lib.select(true)
                s.goJam()
              } else void read(true)
            }}
          >
            <HardDrive size={20} />
            <span>
              <b>{entry?.track.title ?? 'Open saved recording'}</b>
              <small>
                {entry
                  ? entry.remembered
                    ? 'Saved on this device'
                    : 'Available this session'
                  : 'Load from this browser'}
              </small>
            </span>
            <ChevronRight size={17} />
          </button>
          <button aria-label="Remove recording" className="icon-button" onClick={() => setRemoving(true)}>
            <Trash2 size={18} />
          </button>
          {removing && (
            <div className="remove-file">
              <p>
                Remove this chapter’s recording, bass audio and edited times from the app? Your original
                file is untouched.
              </p>
              <div className="actions">
                <button className="secondary-button" onClick={() => setRemoving(false)}>
                  Keep
                </button>
                <button
                  className="solid-button"
                  onClick={async () => {
                    try {
                      await lib.remove()
                      setRemoving(false)
                    } catch {
                      setError('The browser could not remove the file. Close other tabs and try again.')
                    }
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
          )}
        </section>
      )}
      {hasSaved && entry && !entry.remembered && (
        <button className="link" onClick={() => void read(true)}>
          Reopen saved recording <ChevronRight size={16} />
        </button>
      )}
      <div className="choices file-kind">
        {['One recording', 'Two stems'].map((label, i) => (
          <button
            key={label}
            aria-pressed={pair === (i === 1)}
            onClick={() => {
              setPair(i === 1)
              setFile(undefined)
              setStem(undefined)
              setError('')
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="micro-copy">
        {pair
          ? 'Choose a backing track with no bass, then the matching bass-only file. Both should start and end together.'
          : 'Basscamp estimates the bass part from the full mix. A little bass or kick drum may leak through.'}
      </p>
      <PickFile name={pair ? 'Backing without bass' : 'Full recording'} file={file} set={setFile} />
      {pair && <PickFile name="Isolated bass" file={stem} set={setStem} />}
      <p className="micro-copy">
        MP3, WAV, FLAC or M4A · Up to 12 minutes, 220 MB each. Browser format support varies.
      </p>
      <label className="keep-track">
        <input type="checkbox" checked={save} onChange={(e) => setSave(e.currentTarget.checked)} />
        <span>
          {hasSaved
            ? 'Replace the saved recording for this chapter'
            : 'Save recording and bass on this device'}
        </span>
      </label>
      <p className="micro-copy">
        <LockKeyhole size={13} />{' '}
        {save
          ? 'Saved in this browser until removed. Large files use significant space.'
          : 'Session only. The last two opened recordings stay available while this tab is open.'}
      </p>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button
        className="solid-button wide"
        disabled={!file || (pair && !stem)}
        onClick={() => void read()}
      >
        {pair ? <FileAudio size={19} /> : <Scissors size={18} />}
        {pair ? 'Load stems' : 'Separate bass'}
        <ArrowRight size={17} />
      </button>
      {!file && !entry && !hasSaved && !pair && (
        <button className="try-demo" onClick={() => void read(false, true)}>
          <Disc3 />
          <span>
            <b>Try a demo mix</b>
            <small>Pocket Change · Original funk · 35 sec</small>
          </span>
          <ChevronRight size={18} />
        </button>
      )}
      <button
        className="link"
        onClick={() => {
          lib.select(false)
          s.goJam()
        }}
      >
        Use the practice band
      </button>
    </>
  )
  return (
    <Dialog
      title={progress ? 'Preparing your track' : entry || hasSaved ? 'Recordings' : 'Add a recording'}
      name="recordings-dialog"
      eyebrow="Play along"
      close={close}
    >
      {content}
    </Dialog>
  )
}

function precise(v: number) {
  return secondsLabel(v) + '.' + Math.floor(((v % 1) + 0.000001) * 10)
}
export function MarkerDialog({ studio: s }: { studio: Studio }) {
  const lib = s.recordings,
    track = lib.track!,
    c = s.chapter
  const [times, setTimes] = useState(lib.cues)
  const [index, setIndex] = useState(() =>
    Math.max(1, s.jamMemory.current ? cueAt(lib.cues, s.jamMemory.current.position) : s.study.first),
  )
  const [adjustRest, setAdjustRest] = useState(false)
  const [message, setMessage] = useState('')
  const [where, setWhere] = useState(lib.cues[index])
  const [play, setPlay] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const frame = useRef(0),
    version = useRef(0)
  const stop = () => {
    version.current++
    cancelAnimationFrame(frame.current)
    engine.stopTrack()
    setPlay(false)
  }
  const close = () => {
    stop()
    s.open(null)
  }
  useEffect(() => {
    const hidden = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', hidden)
    return () => {
      document.removeEventListener('visibilitychange', hidden)
      version.current++
      cancelAnimationFrame(frame.current)
      engine.stopTrack()
    }
  }, [])
  const listen = async (at?: number) => {
    if (play) {
      stop()
      if (at === undefined) return
    }
    const id = ++version.current
    setPlay(true)
    try {
      await engine.audioReady()
      if (id !== version.current) return
      const start = at ?? (where >= track.duration - 0.1 ? 0 : where)
      const run = new JamClock(
        {
          chapter: c,
          cues: times,
          track,
          range: { from: 0, to: track.duration },
          rate: 1,
          loop: false,
          count: false,
          levels: { bass: 100, band: 100, metro: false, volume: 80 },
        },
        start,
      )
      const tick = () => {
        if (id !== version.current) return
        const p = run.position()
        setWhere(p.seconds)
        if (p.done) stop()
        else frame.current = requestAnimationFrame(tick)
      }
      tick()
    } catch {
      stop()
      setError('Could not preview this audio.')
    }
  }
  const { low, high } = cueLimits(times, index, adjustRest)
  const canSet = where >= low && where <= high
  function edit(value: number) {
    const next = moveCue(times, index, value, adjustRest)
    setTimes(next)
    setWhere(next[index])
    setError('')
    setMessage('')
  }
  function jump(value: number) {
    stop()
    setMessage('')
    setWhere(clamp(value, 0, track.duration))
  }
  function mark() {
    if (!canSet || !play) return
    const next = moveCue(times, index, where, adjustRest)
    setTimes(next)
    setMessage(c.sections[index].name + ' starts at ' + precise(next[index]))
    if (index + 1 < c.sections.length) setIndex(index + 1)
    else stop()
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        !e.repeat &&
        e.key.toLowerCase() === 'm' &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.metaKey &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLSelectElement)
      ) {
        if (play) {
          e.preventDefault()
          mark()
        }
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  })
  return (
    <Dialog title="Edit section times" name="marker-dialog" eyebrow={s.base.title} close={close}>
      <p>
        Find a section’s first beat and set its start. While listening, press M on each change to mark
        several in a row.
      </p>
      <div className="cue-selector">
        <label>
          Section start
          <select
            value={index}
            onChange={(e) => {
              const i = +e.target.value
              setIndex(i)
              jump(times[i])
            }}
          >
            {c.sections.slice(1).map((sec) => (
              <option key={sec.index} value={sec.index}>
                {precise(times[sec.index])} · {sec.name}
              </option>
            ))}
          </select>
        </label>
        <div
          className="wave-box"
          style={{ '--elapsed': (where / track.duration) * 100 + '%' } as React.CSSProperties}
        >
          <Wave samples={track.peaks} from={0} to={1} />
          <span className="wave-needle" />
          {times.slice(1, -1).map((t, i) => (
            <i
              key={i}
              className={'section-divide' + (i + 1 === index ? ' selected' : '')}
              style={{ left: (t / track.duration) * 100 + '%' }}
            />
          ))}
          <input
            type="range"
            value={where}
            aria-label="Preview position"
            min={0}
            max={track.duration}
            step=".01"
            onChange={(e) => jump(+e.target.value)}
          />
        </div>
        <div className="cue-preview">
          <button className="icon-button" aria-label="Back one second" onClick={() => jump(where - 1)}>
            −1s
          </button>
          <button
            className="play-button"
            aria-label={play ? 'Pause audio preview' : 'Play audio preview'}
            onClick={() => void listen()}
          >
            {play ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
          </button>
          <button className="icon-button" aria-label="Forward one second" onClick={() => jump(where + 1)}>
            +1s
          </button>
          <b>{precise(where)}</b>
        </div>
        <button
          className="secondary-button wide set-marker"
          disabled={!canSet}
          onClick={() => {
            if (play) mark()
            else edit(where)
          }}
        >
          {play
            ? index < c.sections.length - 1
              ? 'Mark & continue'
              : 'Mark last section'
            : 'Set start at ' + precise(where)}
        </button>
        <p className="micro-copy" role="status">
          {message ||
            'Place it between ' +
              precise(times[index - 1]) +
              ' and ' +
              precise(adjustRest ? track.duration : times[index + 1]) +
              '.'}
        </p>
        <div className="cue-adjust">
          <button
            className="icon-button"
            aria-label="Start 0.1 seconds earlier"
            onClick={() => {
              stop()
              edit(times[index] - 0.1)
            }}
          >
            <Minus size={16} />
          </button>
          <input
            aria-label="Section start in seconds"
            type="number"
            step="0.1"
            min={low}
            max={high}
            key={'time' + index + '-' + times[index]}
            defaultValue={times[index].toFixed(2)}
            onBlur={(e) => {
              if (e.target.value && e.target.value !== times[index].toFixed(2)) {
                stop()
                edit(+e.target.value)
              }
              e.target.value = times[index].toFixed(2)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
            }}
          />
          <button
            className="icon-button"
            aria-label="Start 0.1 seconds later"
            onClick={() => {
              stop()
              edit(times[index] + 0.1)
            }}
          >
            <Plus size={16} />
          </button>
          <button className="link" onClick={() => void listen(Math.max(0, times[index] - 1.5))}>
            Hear lead-in
          </button>
        </div>
        <label className="keep-track ripple">
          <input
            type="checkbox"
            checked={adjustRest}
            onChange={(e) => {
              setAdjustRest(e.target.checked)
              setMessage('')
            }}
          />
          Adjust later times proportionally
        </label>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button
          className="secondary-button"
          onClick={() => {
            stop()
            const reset = makeCues(c, track.duration)
            setTimes(reset)
            setMessage('')
            setWhere(reset[index])
          }}
        >
          <RotateCcw size={16} />
          Reset all
        </button>
        <button
          className="solid-button"
          disabled={busy}
          onClick={async () => {
            stop()
            setBusy(true)
            try {
              await lib.editCues(times)
              close()
            } catch {
              setError('Could not save these section times.')
              setBusy(false)
            }
          }}
        >
          {busy ? <LoaderCircle size={18} /> : <Check size={18} />}Save times
        </button>
      </div>
    </Dialog>
  )
}
