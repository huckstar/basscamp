import { Check, ChevronDown, Clock3, Volume2, X } from 'lucide-react'
import { beatLabel, midiName, type Song } from '../music/course'
import { preview } from '../music/engine'
import { passes, type Target, type Result } from '../music/judge'
import { fretName } from './Fretboard'

/** Time here is expressed as the count the player reads on the tab. */
export function location(target: Target, song: Song) {
  const { tick } = target.note
  const bar = Math.floor(tick / (4 * song.meter)) + 1
  const label = 'beat ' + beatLabel(tick, song.meter)
  return song.ticks > 4 * song.meter ? 'bar ' + bar + ', ' + label : label
}

function description(t: Target) {
  const grade = t.grade!
  const millis = Math.round(grade.delta * 1000)
  const timing =
    millis === 0 ? 'right on time' : Math.abs(millis) + ' ms ' + (millis < 0 ? 'early' : 'late')
  if (grade.kind === 'miss') return 'Missed'
  if (grade.kind === 'wrong') return 'Heard ' + midiName(grade.detected!) + ' · ' + timing
  return (grade.kind === 'perfect' ? 'Perfect' : 'Close') + ' · ' + timing
}

export function TakeReview({
  song,
  result,
  target,
  setTarget,
}: {
  song: Song
  result: Result
  target: Target
  setTarget: (t: Target) => void
}) {
  const { note } = target
  const play = (t: Target) => {
    setTarget(t)
    preview(t.note.midi, 0.59, t.note.technique)
  }
  return (
    <details className="take-review">
      <summary>
        Review each note <ChevronDown size={18} />
      </summary>
      <div className="review-body">
        <p>Choose a note to hear the target.</p>
        {Array.from({ length: passes }, (_, i) => {
          const row = result.targets.filter((t) => t.round === i)
          const hits = row.filter((t) => t.grade!.kind === 'perfect' || t.grade!.kind === 'good').length
          return (
            <div className="review-row" key={i}>
              <div>
                <b>Round {i + 1}</b>
                <span>
                  {hits} / {row.length} hits
                </span>
              </div>
              <div className="review-notes">
                {row.map((t) => {
                  const kind = t.grade!.kind
                  const Mark = kind === 'perfect' ? Check : kind === 'good' ? Clock3 : X
                  const label = `Round ${i + 1}, note ${t.index + 1}, ${midiName(t.note.midi)}, ${description(t)}`
                  return (
                    <button
                      type="button"
                      className={kind}
                      key={t.index}
                      aria-pressed={t === target}
                      aria-label={label}
                      title={label}
                      onClick={() => play(t)}
                    >
                      <Mark size={15} strokeWidth={2.7} />
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
        <div className="inspect-note">
          <button onClick={() => play(target)} aria-label="Hear target note" title="Hear target note">
            <Volume2 size={20} />
          </button>
          <div aria-live="polite" aria-atomic="true">
            <small>
              Round {target.round + 1} · {location(target, song)}
            </small>
            <b>
              {midiName(note.midi)} · {fretName(note)}
            </b>
            <span>{description(target)}</span>
          </div>
        </div>
        <p className="micro-copy">
          Perfect hits earn full credit. Close hits earn 78%.{' '}
          {result.extras
            ? `This take also had ${result.extras} extra ${result.extras === 1 ? 'hit' : 'hits'}, which lowered your score.`
            : 'Extra hits lower the score.'}
        </p>
      </div>
    </details>
  )
}
