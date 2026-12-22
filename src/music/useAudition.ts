import { useCallback, useEffect, useRef, useState } from 'react'
import { barPhrase, type Chapter } from '../chapters/score'
import * as engine from './engine'

// Start on a pitched passage, even when a song opens with a drum count.
// Favor the melody over the repeated-note warmup in Dean Town.
export function audition(c: Chapter) {
  const study = c.days[c.song.id === 'dean-town' ? 1 : 0]
  const start = c.sections[study.section].first + study.bar
  const bar = c.bars[start]
  const phrase = barPhrase(c, start, bar.meter === 7 ? 2 : 4)
  return { phrase, song: { ...c.song, meter: bar.meter, kit: bar.kit }, seconds: 15 / bar.bpm }
}

// The library owns the audio bus only while a preview is playing. Stop any
// pending decode, timer or playback on close, filter changes and tab switches.
export function useAudition() {
  const [playing, setPlaying] = useState('')
  const [error, setError] = useState(false)
  const sequence = useRef(0)
  const timer = useRef<number | undefined>(undefined)
  const stop = useCallback(() => {
    sequence.current++
    if (timer.current !== undefined) {
      window.clearTimeout(timer.current)
      timer.current = undefined
      engine.stopTrack()
    }
    setPlaying('')
    setError(false)
  }, [])
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      stop()
    }
  }, [stop])
  const toggle = async (c: Chapter) => {
    stop()
    if (playing === c.song.id) return
    const request = sequence.current
    setPlaying(c.song.id)
    try {
      await engine.audioReady()
      if (sequence.current !== request) return
      const { phrase, song, seconds } = audition(c)
      engine.newTrack({ bass: 88, kit: 40, click: 0 })
      const zero = engine.clock() + 0.045
      engine.queue(song, phrase, zero, seconds)
      timer.current = window.setTimeout(stop, 1000 * (phrase.ticks * seconds + 0.16))
    } catch {
      if (sequence.current === request) {
        engine.stopTrack()
        stop()
        setError(true)
      }
    }
  }
  return { playing, stop, toggle, error }
}
