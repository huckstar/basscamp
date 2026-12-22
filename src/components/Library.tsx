import { useState } from 'react'
import { Bookmark, Check, Search, X, ArrowUpRight, Disc3 } from 'lucide-react'
import { completedDays } from '../progress'
import { chapters } from '../chapters/arrangements'
import { topics } from '../chapters/topics'
import { secondsLabel } from '../chapters/score'
import type { Studio } from '../useStudio'
import { songs, pad, type Song } from '../music/course'
import { Dialog, Difficulty } from './Layout'
import { Cover, Metronome } from './Artwork'

const tabs = ['All songs', 'Funk', 'Rock', 'Saved', 'Completed']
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
      Listen to the original <ArrowUpRight size={17} />
    </a>
  )
}
export function Library({ studio: s }: { studio: Studio }) {
  const { progress, update } = s.course
  const [filter, setFilter] = useState(tabs[0])
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState('All levels')
  const library = songs.filter((song) => {
    const chapter = chapters[songs.indexOf(song)]
    const matches = compare(
      [
        song.title,
        song.artist,
        song.skill,
        song.genre,
        ...chapter.days.map((d) => topics[d.topic].title),
      ].join(' '),
    ).includes(compare(query))
    const matchFilter =
      filter === tabs[0] ||
      (filter === 'Saved' && progress.saved.includes(song.id)) ||
      (filter === 'Completed' && completedDays(progress, song.id) === 7) ||
      song.genre.toLowerCase().includes(filter.toLowerCase())
    return matchFilter && matches && (level === 'All levels' || level === song.level)
  })
  function save(song: Song) {
    const saved = progress.saved.includes(song.id)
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
            aria-label="Search songs, artists or skills"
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
      <div className="filters">
        {tabs.map((tab) => (
          <button key={tab} aria-pressed={filter === tab} onClick={() => setFilter(tab)}>
            {tab === 'Saved' && <Bookmark size={15} />} {tab}
          </button>
        ))}
      </div>
      <div className="library-list">
        {library.map((song) => {
          const saved = progress.saved.includes(song.id),
            active = song === s.base
          return (
            <div key={song.id} className={'library-row' + (active ? ' here' : '')}>
              <button
                className="library-song"
                aria-current={active ? 'step' : undefined}
                onClick={() => s.select(song)}
              >
                <span className="library-index">
                  {completedDays(progress, song.id) === 7 ? (
                    <Check size={18} />
                  ) : (
                    pad(songs.indexOf(song) + 1)
                  )}
                </span>
                <Cover song={song} />
                <span className="lesson-label">
                  <strong>{song.title}</strong>
                  <span>
                    {song.artist} · {song.genre}
                  </span>
                </span>
                <span className="library-level">
                  <Difficulty level={song.level} />
                  <span>
                    {completedDays(progress, song.id)} / 7 days ·{' '}
                    {secondsLabel(chapters[songs.indexOf(song)].duration)}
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
                  : 'Try another title or level.'}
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
