import { createRoot } from 'react-dom/client'
import { useStudio } from './useStudio'
import { Header, Hero, Sidebar } from './components/Layout'
import { Player } from './components/Player'
import { Dialogs } from './components/Dialogs'
import './style.css'
import './player.css'
import './overlays.css'
import './responsive.css'
import './chapter.css'
import './jam.css'
import { DayStrip } from './components/Plan'

function App() {
  const studio = useStudio()
  const { base: song, course, open, overlay, playing, pulse, jamPlaying } = studio
  return (
    <div className={course.progress.reduced ? 'reduce-motion' : ''}>
      <Header overlay={overlay} open={open} course={course} />
      <main className="dashboard container">
        <div className="workspace">
          <div className="chapter-hero paper">
            <Hero song={song} playing={playing || jamPlaying} pulse={pulse} />
            <DayStrip studio={studio} />
          </div>
          <Player studio={studio} />
        </div>
        <Sidebar
          chapter={studio.chapter}
          day={studio.day}
          course={course}
          select={studio.selectDay}
          open={open}
          playing={playing || jamPlaying}
        />
      </main>
      <Dialogs studio={studio} />
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
