import { useEffect, useRef, useState } from 'react'
import { Bookmark, Check, Search, X, Disc3, Play, Square, Sparkles } from 'lucide-react'
import { completedDays } from '../progress'
import { chapters } from '../chapters/arrangements'
import { topics } from '../chapters/topics'
import { newLibraryLink, showNewLibraryLink } from '../chapters/share'
import { secondsLabel } from '../chapters/score'
import type { Studio } from '../useStudio'
import { songs, pad, type Song } from '../music/course'
import { modern } from '../music/modern'
import { useAudition } from '../music/useAudition'
import { Dialog, Difficulty, Equalizer } from './Layout'
import { Cover, Metronome } from './Artwork'

const newSongs = new Set(modern.map((song) => song.id))
const tabs = ['All songs', 'New songs', 'Funk', 'Rock', 'Pop', 'Saved', 'Completed']
const compare = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z0-9]/g, '')

export function Original({ song }: { song: Song }) {
  return (
    <a
      className="external"
      href={'https://www.youtube.com/watch?v=' + song.video}
      target="_blank"
      rel="noreferrer"
    >
      <Disc3 size={18} />
      Listen to the original
    </a>
  )
}

export function Library({ studio: s }: { studio: Studio }) {
  const { progress, update } = s.course
  const [filter, setFilter] = useState(() =>
    newLibraryLink(location.search) ? 'New songs' : tabs[0],
  )
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState('All levels')
  const { playing, toggle, stop, error } = useAudition()
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (filter !== 'New songs') return
    showNewLibraryLink(true)
    return () => showNewLibraryLink(false)
  }, [filter])
  useEffect(() => {
    if (list.current) list.current.scrollTop = 0
    stop()
  }, [query, filter, level, stop])
  const library = chapters.filter((chapter) => {
    const song = chapter.song
    const matches = compare(
      [
        song.title,
        song.artist,
        song.skill,
        song.genre,
        String(song.year),
        song.level,
        ...chapter.days.map((d) => topics[d.topic].title),
      ].join(' '),
    ).includes(compare(query))
    const matchFilter =
      filter === tabs[0] ||
      (filter === 'New songs' && newSongs.has(song.id)) ||
      (filter === 'Saved' && progress.saved.includes(song.id)) ||
      (filter === 'Completed' && completedDays(progress, song.id) === 7) ||
      song.genre.toLowerCase().includes(filter.toLowerCase())
    return matchFilter && matches && (level === 'All levels' || level === song.level)
  })
  if (filter === 'New songs') library.sort((a, b) => b.song.year - a.song.year)
  function save(song: Song) {
    const saved = progress.saved.includes(song.id)
    if (saved && filter === 'Saved' && playing === song.id) stop()
    update({
      saved: saved ? progress.saved.filter((id) => id !== song.id) : [...progress.saved, song.id],
    })
  }
  return (
    <Dialog title="Song library" close={() => s.open(null)} name="library">
      <div className="library-search">
        <label className="search-input">
          <Search size={19} />
          <input
            placeholder="Search songs"
            aria-label="Search songs, artists, years or skills"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button aria-label="Clear search" onClick={() => setQuery('')}>
              <X size={18} />
            </button>
          )}
        </label>
        <select aria-label="Difficulty" value={level} onChange={(e) => setLevel(e.target.value)}>
          {['All levels', 'Beginner', 'Intermediate', 'Advanced'].map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </div>
      <div className="filters" role="group" aria-label="Song collections">
        {tabs.map((tab) => (
          <button
            key={tab}
            className={tab === 'New songs' ? 'new-songs' : ''}
            aria-pressed={filter === tab}
            onClick={() => setFilter(tab)}
          >
            {tab === 'Saved' && <Bookmark size={15} />}{' '}
            {tab === 'New songs' && <Sparkles size={15} aria-hidden="true" />} {tab}
          </button>
        ))}
      </div>
      <div className="library-hint">
        <span aria-live="polite">
          {library.length} {library.length === 1 ? 'song' : 'songs'}
          {filter === 'New songs' ? ' · Newest first' : ''}
        </span>
        {error ? (
          <span role="alert">Audio unavailable. Try again.</span>
        ) : (
          <span>
            <Play size={12} fill="currentColor" aria-hidden="true" />
            Tap a cover to preview
          </span>
        )}
      </div>
      <div className="library-list" ref={list}>
        {library.map((chapter) => {
          const { song } = chapter
          const saved = progress.saved.includes(song.id),
            active = song === s.base,
            on = playing === song.id
          const days = completedDays(progress, song.id)
          const previewName = (on ? 'Stop preview of ' : 'Preview ') + song.title
          return (
            <div
              key={song.id}
              className={'library-row' + (active ? ' here' : '') + (on ? ' previewing' : '')}
            >
              <span className="library-index">
                {days === 7 ? (
                  <Check size={18} aria-label="Completed" />
                ) : (
                  pad(songs.indexOf(song) + 1)
                )}
              </span>
              <button
                className="listen-cover"
                type="button"
                title={previewName}
                aria-label={previewName}
                aria-pressed={on}
                onClick={() => void toggle(chapter)}
              >
                <Cover song={song} />
                <span className="cover-control">
                  {on ? (
                    <Square size={10} fill="currentColor" />
                  ) : (
                    <Play size={11} fill="currentColor" />
                  )}
                </span>
              </button>
              <button
                className="library-song"
                aria-current={active ? 'step' : undefined}
                onClick={() => s.select(song)}
              >
                <span className="lesson-label">
                  <strong>{song.title}</strong>
                  <span>
                    {song.artist} · {song.year}
                    <span className="library-genre"> · {song.genre}</span>
                  </span>
                  <span className="library-skill">
                    {on ? (
                      <>
                        <Equalizer />
                        Playing preview
                      </>
                    ) : (
                      song.skill
                    )}
                  </span>
                </span>
                <span className="library-level">
                  <Difficulty level={song.level} />
                  <span>
                    {days} / 7 days · {secondsLabel(chapter.duration)}
                  </span>
                </span>
                <span className="bpm">
                  <Metronome size={16} />
                  {song.bpm} BPM
                </span>
              </button>
              <button
                className="save"
                title={saved ? 'Remove from saved' : 'Save song'}
                aria-label={(saved ? 'Unsave ' : 'Save ') + song.title}
                onClick={() => save(song)}
                aria-pressed={saved}
              >
                <Bookmark size={21} fill={saved ? '#ffdb58' : 'none'} />
              </button>
            </div>
          )
        })}
        {!library.length && (
          <div className="empty">
            <h3>
              {filter === 'Saved' && !progress.saved.length
                ? 'Build your setlist'
                : filter === 'Completed' && !s.course.stats.chapters
                  ? 'No completed songs yet'
                  : 'No matches'}
            </h3>
            <p>
              {filter === 'Saved' && !progress.saved.length
                ? 'Use the bookmark beside a song to save it here.'
                : filter === 'Completed' && !s.course.stats.chapters
                  ? 'Finish all seven days to add a song here.'
                  : 'Try another song, year or level.'}
            </p>
            <button
              className="secondary-button"
              onClick={() => {
                setFilter(tabs[0])
                setLevel('All levels')
                setQuery('')
              }}
            >
              Show all songs
            </button>
          </div>
        )}
      </div>
    </Dialog>
  )
}
