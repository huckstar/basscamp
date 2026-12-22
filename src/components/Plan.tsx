import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Disc3,
  Drum,
  Guitar,
  Headphones,
  BookOpen,
  Trophy,
} from 'lucide-react'
import { topics } from '../chapters/topics'
import { secondsLabel } from '../chapters/score'
import { completedDays, finishedDay } from '../progress'
import type { Studio } from '../useStudio'
import { Dialog } from './Layout'
import { DayArt } from './DayArt'

function goalSteps(s: Studio) {
  const { first, last, topic } = s.study
  const names = s.chapter.sections.slice(first, last + 1).map((sec) => sec.name)
  const time = s.recordings.clipTempo
    ? s.study.end - s.study.start
    : s.recordings.cues[last + 1] - s.recordings.cues[first]
  const song = s.day === 6
  return [
    {
      icon: BookOpen,
      title: 'Learn the concept',
      caption: topics[topic].title,
      done: !!s.history?.Lesson,
      xp: 5,
      action: () => s.open('lesson'),
    },
    {
      icon: Guitar,
      title: 'Practice the notes',
      caption: 'Play the daily riff on bass or tap the fretboard',
      done: !!s.history?.Practice,
      xp: 10,
      action: () => s.useExcerpt(null, null, true),
    },
    {
      icon: Disc3,
      title: song ? 'Play the full song' : 'Play along',
      caption:
        (song ? 'All ' + names.length + ' sections' : names.join(' → ')) + ' · ' + secondsLabel(time),
      done: !!s.history?.Jam,
      xp: 10,
      action: () => {
        if (s.recordings.clipTempo) s.recordings.select(false)
        s.setJamStart(null)
        s.goJam()
        s.requestDayPlay()
      },
    },
  ]
}
export function DayStrip({ studio: s }: { studio: Studio }) {
  const steps = goalSteps(s)
  const count = steps.filter((item) => item.done).length
  const next = steps.find((item) => !item.done)
  const label = !next
    ? 'Day complete'
    : !count || !steps[0].done
      ? 'Start lesson'
      : !steps[1].done
        ? 'Practice'
        : 'Play along'
  return (
    <div className="day-strip">
      <button
        className="day-overview"
        onClick={() => s.open('plan')}
        aria-label={`Day ${s.day + 1} plan, ${s.study.title}, ${count} of 3 steps done`}
      >
        <span className="day-wheel">
          <svg viewBox="0 0 40 40" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <circle
                key={i}
                cx="20"
                cy="20"
                r="17"
                pathLength="100"
                strokeDasharray="27.5 72.5"
                fill="none"
                strokeWidth="4"
                transform={`rotate(${-84 + 120 * i} 20 20)`}
                strokeLinecap="round"
                stroke={steps[i].done ? '#198459' : '#d8d4ca'}
              />
            ))}
          </svg>
          {count === 3 ? <Check strokeWidth={3} /> : <BookOpen />}
        </span>
        <span className="day-copy">
          <small>
            Day {s.day + 1} · {s.study.title} <ChevronDown size={14} />
          </small>
          <strong>{topics[s.study.topic].title}</strong>
        </span>
      </button>
      <button
        className="day-start"
        onClick={() => {
          if (next) next.action()
          else s.open('plan')
        }}
      >
        {label}
        {next ? <ArrowRight size={17} /> : <Check size={17} />}
      </button>
    </div>
  )
}
export function PlanDialog({ studio: s }: { studio: Studio }) {
  const steps = goalSteps(s)
  const count = steps.filter((item) => item.done).length
  const progress = s.course.progress
  const completed = completedDays(progress, s.base.id)
  const next =
    s.chapter.days.find((d) => d.index > s.day && !finishedDay(progress, s.base.id, d.index)) ??
    s.chapter.days.find((d) => !finishedDay(progress, s.base.id, d.index))
  return (
    <Dialog
      title={'Day ' + (s.day + 1) + ' · ' + s.study.title}
      name="day-plan"
      eyebrow={s.base.title}
      close={() => s.open(null)}
    >
      <div className="day-picker" aria-label="Choose a day">
        {s.chapter.days.map((day, i) => (
          <button
            key={i}
            aria-label={'Day ' + (i + 1) + ', ' + day.title}
            aria-pressed={s.day === i}
            className={finishedDay(progress, s.base.id, i) ? 'done' : ''}
            onClick={() => {
              if (i !== s.day) s.selectDay(i)
              else s.open(null)
            }}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <p>
        Go at your own pace. Complete the three steps for this day, or choose any part of the song to
        practice.
      </p>
      <div className="plan-title">
        <DayArt day={s.day} />
        <h3>{completed === 7 ? 'Chapter complete!' : count === 3 ? 'Day complete!' : 'Today’s steps'}</h3>
        <b>{count} / 3</b>
      </div>
      <div className="steps-list">
        {steps.map((item, i) => (
          <button key={i} onClick={item.action}>
            <span className={'step-symbol' + (item.done ? ' done' : '')}>
              {item.done ? <Check aria-label="Complete" strokeWidth={3} /> : <item.icon />}
            </span>
            <span>
              <b>{item.title}</b>
              <small>{item.caption}</small>
            </span>
            <strong>{item.done ? 'Done' : item.xp + ' XP'}</strong>
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
      <h3 className="section-title">Extra practice</h3>
      <div className="plan-bonus">
        <button onClick={() => s.open('rhythm')}>
          <Drum size={17} /> Tap the beat {s.history?.Rhythm && <Check size={15} />}
        </button>
        <button
          onClick={() => {
            s.useExcerpt(null)
            s.chooseMode('Challenge')
          }}
        >
          <Trophy size={17} /> Challenge {s.history?.Challenge && <Check size={15} />}
        </button>
        <button onClick={() => s.open('ear')}>
          <Headphones size={17} /> Opening riff ear check{' '}
          {s.course.progress.lessons[s.base.id]?.Ear && <Check size={15} />}
        </button>
      </div>
      {count === 3 ? (
        <button
          className="solid-button wide"
          onClick={() => {
            if (next) s.selectDay(next.index)
            else s.open('library')
          }}
        >
          {next ? 'Day ' + (next.index + 1) + ' · ' + next.title : 'Choose another song'}{' '}
          <ArrowRight size={17} />
        </button>
      ) : (
        <button className="link" onClick={() => s.open('recording')}>
          Add or manage a recording <ArrowRight size={16} />
        </button>
      )}
    </Dialog>
  )
}
