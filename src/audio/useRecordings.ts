import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Chapter } from '../chapters/score'
import { isValidCues, makeCues } from '../chapters/timeline'
import {
  forget,
  listFiles,
  processRecording,
  readFile,
  saveData,
  saveEdits,
  storeTrack,
  type Recording,
} from './tracks'

type Entry = {
  id: string
  track: Recording
  markers: number[]
  remembered: boolean
  active: boolean
  clipTempo: number
  drilled: number[]
}
export function useRecordings(chapter: Chapter) {
  const id = chapter.song.id
  const [files, setFiles] = useState<string[]>([])
  const [entries, setEntries] = useState<Entry[]>([])
  const [warning, setWarning] = useState('')
  const version = useRef(0)
  const entry = entries.find((e) => e.id === id)
  const track = entry?.active ? entry.track : undefined
  const clipTempo = entry?.active ? entry.clipTempo : 0
  const cues = useMemo(() => (entry?.active ? entry.markers : makeCues(chapter)), [entry, chapter])
  const refresh = useCallback(() => {
    void listFiles()
      .then((keys) => setFiles(keys.map(String)))
      .catch(() => {})
  }, [])
  useEffect(refresh, [refresh])
  useEffect(() => {
    setWarning('')
  }, [id])
  const update = (patch: Partial<Entry>) =>
    setEntries((all) => all.map((e) => (e.id === id ? { ...e, ...patch } : e)))
  const load = async (
    file: File | undefined,
    stem: File | undefined,
    remember: boolean,
    signal: AbortSignal,
    progress: (msg: string, p: number) => void,
    demo = false,
  ) => {
    setWarning('')
    const key = ++version.current
    const prior = file ? undefined : await readFile(id)
    if (!file && !prior)
      throw new Error('This file is no longer stored in this browser. Please choose it again.')
    const source = file ?? prior!.file,
      bass = stem ?? prior?.stem
    const audio = await processRecording(source, bass, signal, progress, prior)
    if (signal.aborted || key !== version.current) return
    if (demo) {
      audio.demo = true
      audio.title = 'Pocket Change'
    }
    const tempo = demo
      ? 110
      : audio.duration < Math.min(0.55 * chapter.duration, 90)
        ? chapter.song.bpm
        : 0
    const markers =
      prior && isValidCues(chapter, prior.markers, audio.duration)
        ? prior.markers
        : makeCues(chapter, audio.duration)
    let remembered = !!prior
    if (remember && !prior) {
      progress('Saving on this device', 0.99)
      try {
        await storeTrack(id, { ...saveData(audio, source, bass, markers), clipTempo: tempo })
        remembered = true
        refresh()
      } catch {
        setWarning(
          'Audio is ready for this session. This browser could not save a copy. Check local storage space or permissions.',
        )
      }
    }
    if (signal.aborted || key !== version.current) return
    // Keep a bounded number of decoded files in memory. Saved tracks can
    // always be reopened on demand without a second neural pass.
    setEntries((all) => [
      ...all.filter((e) => e.id !== id).slice(-1),
      {
        id,
        track: audio,
        markers,
        remembered,
        active: true,
        clipTempo: prior?.clipTempo ?? tempo,
        drilled: prior?.drilled ?? [],
      },
    ])
  }
  async function editCues(markers: number[], newTempo = clipTempo) {
    if (!entry || !isValidCues(chapter, markers, entry.track.duration))
      throw new Error('The section starts must be in order.')
    const drilled = entry.clipTempo === newTempo ? entry.drilled : []
    update({ markers, clipTempo: newTempo, drilled })
    if (entry.remembered) {
      try {
        await saveEdits(id, { markers, clipTempo: newTempo, drilled })
      } catch {
        setWarning('Markers changed for this session. The browser could not save them.')
      }
    }
  }
  async function remove() {
    if (entry?.remembered || (!entry && files.includes(id))) await forget(id)
    setEntries((all) => all.filter((e) => e.id !== id))
    setWarning('')
    refresh()
  }
  function mark(index: number) {
    if (!entry || entry.drilled.includes(index)) return
    const drilled = [...entry.drilled, index]
    update({ drilled })
    if (entry.remembered) {
      void saveEdits(id, { markers: entry.markers, clipTempo: entry.clipTempo, drilled }).catch(() =>
        setWarning('Phrase progress for this file is available until you reload.'),
      )
    }
  }
  return {
    entry,
    track,
    cues,
    clipTempo,
    setClipTempo: (n: number) => editCues(cues, n),
    mark,
    load,
    files,
    remove,
    warning,
    editCues,
    select: (active: boolean) => update({ active }),
  }
}
export type Recordings = ReturnType<typeof useRecordings>
