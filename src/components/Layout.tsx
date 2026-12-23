import { memo, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  Check,
  ChevronDown,
  CloudCheck,
  CloudOff,
  CloudUpload,
  ChevronRight,
  LibraryBig,
  ListMusic,
  X,
} from 'lucide-react'
import { supported } from '../cloud/connection'
import { songs, type Song, pad } from '../music/course'
import { completedDays, finishedDay, type CourseProgress } from '../progress'
import { topics } from '../chapters/topics'
import type { Chapter } from '../chapters/score'
import { DayArt } from './DayArt'
import { CatBadge, Mascot } from './Mascot'
import { Logo, Bolt, Fire, GoalStar, Metronome } from './Artwork'

export type Overlay =
  | 'library'
  | 'tuner'
  | 'profile'
  | 'signin'
  | 'goal'
  | 'guide'
  | 'fingers'
  | 'read'
  | 'connect'
  | 'mix'
  | 'result'
  | 'ear'
  | 'lesson'
  | 'rhythm'
  | 'recording'
  | 'markers'
  | 'plan'
  | null
export const Header = memo(function Header({
  overlay,
  open,
  course,
}: {
  overlay: Overlay
  open: (o: Overlay) => void
  course: CourseProgress
}) {
  const { streak, total } = course.stats
  const { account, status } = course.cloud
  const pending = ['pending', 'syncing'].includes(status)
  const failed = ['offline', 'error', 'expired', 'limit'].includes(status)
  const Badge = failed ? CloudOff : pending ? CloudUpload : CloudCheck
  return (
    <header className="page-header">
      <div className="container header-wrap">
        <button onClick={() => open(null)} className="logo-button" aria-label="Basscamp home">
          <Logo />
        </button>
        <nav aria-label="Main">
          <button
            className="nav-item"
            aria-current={overlay !== 'library' && overlay !== 'tuner' ? 'page' : undefined}
            onClick={() => open(null)}
          >
            <BookOpen />
            Learn
          </button>
          <button
            className="nav-item"
            aria-current={overlay === 'library' ? 'page' : undefined}
            onClick={() => open('library')}
          >
            <LibraryBig />
            Song library
          </button>
          <button
            className="nav-item"
            aria-current={overlay === 'tuner' ? 'page' : undefined}
            onClick={() => open('tuner')}
          >
            <AudioLines />
            Tuner
          </button>
        </nav>
        <div className="header-end">
          <button
            className="stats-link"
            onClick={() => open('goal')}
            aria-label={`Practice streak ${streak} days. ${total} XP. Daily goal`}
          >
            <span title="Day streak">
              <Fire />
              {streak}
            </span>
            <span title="Total XP">
              <Bolt />
              {total} XP
            </span>
          </button>
          <div className="head-divider" />
          {supported() && !account && (
            <button className="header-login" onClick={() => open('signin')}>
              Sign in
            </button>
          )}
          <button
            className="account-button"
            title="My progress and settings"
            aria-label="My progress and settings"
            onClick={() => open('profile')}
          >
            <span className="avatar">
              <CatBadge />
            </span>
            {account && (
              <span
                className={'cloud-badge' + (failed ? ' warn' : pending ? ' saving' : '')}
                title={
                  failed ? 'Check progress sync' : pending ? 'Syncing progress' : 'Progress synced'
                }
              >
                <Badge size={15} />
              </span>
            )}
            <ChevronDown size={17} strokeWidth={2.6} />
          </button>
        </div>
      </div>
    </header>
  )
})

export function Difficulty({ level }: { level: Song['level'] }) {
  const count = { Beginner: 1, Intermediate: 2, Advanced: 3 }[level]
  return (
    <span className="level">
      <span className="bars" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <i key={i} className={i <= count ? 'filled' : ''} />
        ))}
      </span>
      {level}
    </span>
  )
}
export const Hero = memo(function Hero({
  song,
  playing,
  pulse,
}: {
  song: Song
  playing: boolean
  pulse: number
}) {
  const width = Math.max(...song.lines.map((line) => line?.length ?? 0))
  const wide =
    width >= 15 ||
    song.lines.some((line) => line && line.length > 10 && line === line.toUpperCase())
  return (
    <div
      className="hero"
      style={{ backgroundColor: song.color, '--burst': song.burst } as CSSProperties}
    >
      <Mascot playing={playing} pulse={pulse} />
      <div className="hero-info" key={song.id}>
        <div className="lesson-tags">
          <span className="number-tag">Chapter {pad(songs.indexOf(song) + 1)}</span>
          <Difficulty level={song.level} />
        </div>
        <h1 className={wide ? 'wide' : width > 12 ? 'long' : ''}>
          {song.lines.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </h1>
        <div
          className={
            'song-meta' +
            (song.artist.length > 15 ? ' long' : song.artist.length >= 9 ? ' medium' : '')
          }
        >
          <span>{song.artist}</span>
          <i />
          <span>{song.genre}</span>
          <i />
          <span>
            <Metronome size={17} />
            {song.bpm} BPM
          </span>
        </div>
      </div>
    </div>
  )
})

export function Equalizer({ play = true }: { play?: boolean }) {
  return (
    <span aria-hidden="true" className={'equalizer' + (play ? ' animate' : '')}>
      {[1, 2, 3, 4, 5].map((i) => (
        <b key={i} />
      ))}
    </span>
  )
}
type SidebarProps = {
  course: CourseProgress
  chapter: Chapter
  day: number
  select: (d: number) => void
  open: (o: Overlay) => void
  playing: boolean
}
export const Sidebar = memo(function Sidebar({
  course,
  chapter,
  day,
  select,
  open,
  playing,
}: SidebarProps) {
  const { progress, stats } = course
  const { song, days } = chapter
  return (
    <aside className="sidebar">
      <section className="path paper chapter-path">
        <header className="path-title">
          <h2>Chapter plan</h2>
          <span className="path-count" title="Days completed">
            {completedDays(progress, song.id)} / 7 days
          </span>
        </header>
        <div className="song-list">
          {days.map((study, i) => {
            const current = i === day
            const complete = finishedDay(progress, song.id, i)
            return (
              <button
                key={i}
                className={
                  'lesson-row' + (current ? ' current' : '') + (complete ? ' studied' : '')
                }
                onClick={() => (current ? open('plan') : select(i))}
                aria-current={current ? 'step' : undefined}
                aria-label={`Day ${i + 1}, ${study.title}, ${topics[study.topic].title}${complete ? ', completed' : ''}`}
              >
                <span className="path-node">
                  {complete ? <Check size={14} strokeWidth={3.2} /> : i + 1}
                </span>
                <DayArt day={i} />
                <span className="lesson-label">
                  <strong>{study.title}</strong>
                  <span>{topics[study.topic].title}</span>
                </span>
                {current ? (
                  <Equalizer play={playing} />
                ) : (
                  <ChevronRight size={19} className="path-chevron" />
                )}
              </button>
            )
          })}
        </div>
        <button className="view-all" onClick={() => open('library')}>
          <ListMusic size={20} />
          All songs
          <ArrowRight size={19} />
        </button>
      </section>
      <button
        className="daily paper"
        onClick={() => open('goal')}
        aria-label={`Daily goal, ${stats.today} of ${progress.goal} XP, change goal`}
      >
        <span className="daily-copy">
          <span className="daily-heading">
            {stats.today >= progress.goal ? 'Goal reached!' : 'Daily goal'}
          </span>
          <span className="progress-bar">
            <span style={{ width: Math.min(100, (stats.today / progress.goal) * 100) + '%' }} />
          </span>
          <span className="daily-count">
            {stats.today} / {progress.goal} XP
          </span>
        </span>
        <GoalStar />
      </button>
    </aside>
  )
})

type DialogProps = {
  title: string
  children: ReactNode
  close: () => void
  name?: string
  eyebrow?: string
}
export function Dialog({ title, children, close, name, eyebrow }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    const prev = document.body.style.overflow
    el.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = prev
    }
  }, [])
  return (
    <dialog
      className={'dialog paper ' + (name ?? '')}
      ref={ref}
      aria-labelledby="modal-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect()
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            close()
        }
      }}
    >
      <div className="dialog-head">
        <div>
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          <h2 id="modal-title">{title}</h2>
        </div>
        <button className="icon-button close" aria-label="Close" onClick={close}>
          <X size={23} />
        </button>
      </div>
      {children}
    </dialog>
  )
}
