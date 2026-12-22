import { RotateCcw, Volume2, Check, ArrowRight } from 'lucide-react'
import { memo, useCallback, useLayoutEffect, useRef, type CSSProperties } from 'react'
import { beatLabel, midiName, strings, tuning, type Note } from '../music/course'
import { preview } from '../music/engine'
import type { Studio } from '../useStudio'

export function fretName(n: Note) {
  return n.fret === 0 ? `Open ${strings[n.string]} string` : `${strings[n.string]} string, fret ${n.fret}`
}

type BoardProps = {
  target: Note
  play: (midi: number) => void
  notes?: Note[]
  next?: Note
  sounding?: boolean
  rest?: boolean
  played?: string
}
function positionWindow(target: Note, notes: Note[]) {
  const low = Math.min(...notes.map((n) => n.fret))
  const high = Math.max(...notes.map((n) => n.fret))
  // Keep the diagram steady when changing notes in a riff, including jumps.
  // Give every exercise at least seven fret positions.
  const first = notes.length
    ? Math.min(Math.max(0, low - 1), 6)
    : Math.max(0, Math.min(6, target.fret - 3))
  const last = notes.length ? Math.min(12, Math.max(first + 6, high)) : first + 6
  return Array.from({ length: last - first + 1 }, (_, i) => first + i)
}
// The playhead moves on every animation frame. Repaint the physical neck
// only on note changes, keeping click handlers up to date between notes.
export function Fretboard({ play, ...props }: BoardProps) {
  const current = useRef(play)
  useLayoutEffect(() => {
    current.current = play
  }, [play])
  const pluck = useCallback((midi: number) => current.current(midi), [])
  return <Neck {...props} play={pluck} />
}
const Neck = memo(function Neck({
  target,
  play,
  notes = [],
  next,
  sounding = false,
  rest = false,
  played = '',
}: BoardProps) {
  const frets = positionWindow(target, notes)
  // Preserve the full neck on wide screens. For high-position riffs with
  // an open pedal tone, show a neck break on small screens to keep the
  // unused low frets from squeezing the playable targets.
  const high = frets.length === 13 && notes.every((n) => n.fret === 0 || n.fret >= 5)
  const hidden = (fret: number) => (high && fret > 0 && fret < 5 ? ' lower-fret' : '')
  return (
    <div className={'fretboard-wrap' + (frets.length > 9 ? ' all-frets' : '') + (rest ? ' at-rest' : '')}>
      <div
        className={'fretboard' + (high ? ' high-position' : '')}
        style={{ '--cols': frets.length } as CSSProperties}
      >
        <span />
        {frets.map((fret) => (
          <span key={fret} className={'fret-num' + hidden(fret)}>
            {fret === 0 ? '0' : fret}
          </span>
        ))}
        {strings.map((str, s) => (
          <div className="fret-row" key={str}>
            <span className="fret-title">{str}</span>
            {frets.map((fret) => {
              const isTarget = target.fret === fret && target.string === s
              const upcoming = next?.fret === fret && next.string === s && !isTarget
              const midi = tuning[s] + fret
              return (
                <button
                  key={fret}
                  style={{ '--string': s } as CSSProperties}
                  className={
                    'fret-cell s' +
                    s +
                    hidden(fret) +
                    (isTarget ? ' target' : '') +
                    (fret === 0 ? ' nut' : '') +
                    (upcoming ? ' upcoming' : '') +
                    (target.string === s && sounding ? ' resonant' : '')
                  }
                  onClick={() => play(midi)}
                  aria-label={`${str} string ${fret ? 'fret ' + fret : 'open'}, ${midiName(midi)}${isTarget ? ', target' : ''}`}
                  title={midiName(midi)}
                >
                  <b key={isTarget ? played : undefined}>
                    {isTarget || upcoming ? midiName(midi, false) : ''}
                  </b>
                </button>
              )
            })}
          </div>
        ))}
        <span />
        {frets.map((fret) => (
          <span className={'marker' + hidden(fret)} key={fret}>
            {[3, 5, 7, 9].includes(fret) ? '•' : fret === 12 ? '••' : ''}
          </span>
        ))}
      </div>
    </div>
  )
})

export function Practice({ studio: s }: { studio: Studio }) {
  const { note, step, phrase, practiceHit, feedback, notice } = s
  const finished = step >= phrase.notes.length
  const articulation = {
    hammer: 'Hammer on',
    slide: 'Slide up',
    pull: 'Pull off',
    pop: 'Pop',
    slap: 'Slap',
  }
  return (
    <div className="practice-area">
      {finished ? (
        <div className="practice-win">
          <span className="round-check">
            <Check size={26} />
          </span>
          <div>
            <h3>{notice?.title ?? 'Nice work!'}</h3>
            <p>
              {step} / {step} notes {notice?.amount ? '• +' + notice.amount + ' XP' : ''}
            </p>
          </div>
          <button
            className="icon-button"
            title="Practice again"
            aria-label="Practice again"
            onClick={() => s.part(s.section)}
          >
            <RotateCcw size={20} />
          </button>
          <button className="solid-button" onClick={s.advance}>
            {s.section === 0
              ? s.chain
                ? 'Next phrase'
                : 'Play along'
              : s.section === 1
                ? 'Next part'
                : 'Full riff'}
            <ArrowRight size={18} />
          </button>
        </div>
      ) : (
        <>
          <div className="practice-top">
            <span className={'target-note s' + note.string}>{midiName(note.midi, false)}</span>
            <div className="practice-text">
              <h3>
                {fretName(note)} {note.technique && <small>· {articulation[note.technique]}</small>}
              </h3>
              <p
                className={feedback?.right === false ? 'negative' : feedback ? 'positive' : ''}
                aria-live="polite"
              >
                {feedback?.label ??
                  (s.mic.on
                    ? 'Play on your bass. I’ll wait for you.'
                    : 'Tap the highlighted fret or connect your mic.')}
              </p>
            </div>
            <button
              className="hear"
              onClick={() => s.pick(step)}
              title="Hear this note"
              aria-label="Hear this note"
            >
              <Volume2 size={18} />
              <span>Hear</span>
            </button>
            <span className="counter">
              {step + 1} / {phrase.notes.length}
            </span>
          </div>
          <Fretboard
            target={note}
            notes={phrase.notes}
            played={String(step)}
            play={(midi) => practiceHit(midi, 'tap')}
          />
          <div className="practice-end">
            <button className="muted-button" onClick={() => s.part(s.section)}>
              <RotateCcw size={15} /> Restart
            </button>
            <div className="step-dots">
              {phrase.notes.map((_, i) => (
                <i key={i} className={i < step ? 'done' : i === step ? 'here' : ''} />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export function NeckDemo({ studio: s }: { studio: Studio }) {
  const { notes, ticks, start } = s.phrase
  const index = Math.max(
    0,
    notes.findLastIndex((n) => n.tick <= s.position + 0.0001),
  )
  const current = notes[index]
  const next = notes[index + 1] ?? (s.loop ? notes[0] : undefined)
  const rest = s.playing && (s.position < current.tick || s.position >= current.tick + current.length)
  const playNote = (midi: number) => {
    const match = notes.findIndex((n) => n.midi === midi)
    if (match >= 0) s.pick(match)
    else {
      s.stop()
      preview(midi, 0.62)
    }
  }
  return (
    <div className="neck-demo">
      <div className="neck-status">
        <strong>{rest ? 'Mute' : midiName(current.midi) + ' · ' + fretName(current)}</strong>
        {next && <span>Next · {midiName(next.midi)}</span>}
      </div>
      <Fretboard
        target={current}
        notes={notes}
        next={next}
        play={playNote}
        rest={rest}
        played={s.cycle + '-' + index}
        sounding={s.playing && !rest}
      />
      <div className="beat-meter">
        {Array.from({ length: ticks / 4 }, (_, i) => {
          const complete = s.position >= i * 4 + 4,
            progress = Math.min(1, Math.max(0, (s.position - 4 * i) / 4))
          return (
            <span key={i} className={complete ? 'done' : progress > 0 ? 'now' : ''}>
              <b style={{ width: progress * 100 + '%' }} />
              <i>{beatLabel(i * 4 + start, s.song.meter)}</i>
            </span>
          )
        })}
      </div>
    </div>
  )
}
