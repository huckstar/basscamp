import Separator from './separate.worker?worker&inline'
import {
  audioWindow,
  blockSize,
  joinBlock,
  overlap,
  sampleRate,
  type Channels,
  type Detected,
  type Request,
  type Reply,
} from './isolate'

export type Recording = {
  title: string
  type: 'mix' | 'pair'
  demo?: boolean
  // For a mix, body is the unmodified recording. For a pair it is the backing.
  body: Channels
  bass: Channels
  notes: Detected[]
  duration: number
  peaks: Float32Array
}
export type Stored = {
  title: string
  file: File
  stem?: File
  estimated?: Int16Array[]
  notes: Detected[]
  markers: number[]
  clipTempo?: number
  drilled?: number[]
}
type Progress = (stage: string, progress: number) => void
const abort = () => new DOMException('Cancelled', 'AbortError')
const MAX_SECONDS = 12 * 60

async function modelAsset(file: string, signal: AbortSignal) {
  const embedded = window.basscampSounds?.[file]
  if (embedded) {
    const binary = atob(embedded)
    const data = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) data[i] = binary.charCodeAt(i)
    return data.buffer
  }
  const response = await fetch(import.meta.env.BASE_URL + 'models/' + file, { signal })
  if (!response.ok)
    throw new Error('The bass model could not load. Check your connection or open the offline edition.')
  return response.arrayBuffer()
}

export async function demoRecording(signal: AbortSignal) {
  const audio = window.basscampSounds?.pocket
  let bytes: ArrayBuffer
  if (audio) {
    const decoded = atob(audio)
    const data = new Uint8Array(decoded.length)
    for (let i = 0; i < data.length; i++) data[i] = decoded.charCodeAt(i)
    bytes = data.buffer
  } else {
    const r = await fetch(import.meta.env.BASE_URL + 'audio/pocket.mp3', { signal })
    if (!r.ok) throw new Error('The demo could not load. Check your connection or try the offline app.')
    bytes = await r.arrayBuffer()
  }
  return new File([bytes], 'Pocket Change · Demo.mp3', { type: 'audio/mpeg' })
}

async function decode(file: File, signal: AbortSignal): Promise<Channels> {
  if (!file.size || file.size > 220 * 1024 * 1024) throw new Error('Choose a nonempty file under 220 MB.')
  const decoder = new OfflineAudioContext(2, 1, sampleRate)
  const data = await file.arrayBuffer()
  if (signal.aborted) throw abort()
  const audio = await decoder.decodeAudioData(data).catch(() => {
    throw new Error(
      'Could not read this file. Try an unprotected WAV, MP3, FLAC or M4A that your browser can play.',
    )
  })
  if (signal.aborted) throw abort()
  if (audio.duration > MAX_SECONDS || audio.duration < 1)
    throw new Error('Choose audio between one second and twelve minutes long.')
  const channels: Channels = []
  for (let i = 0; i < Math.min(audio.numberOfChannels, 2); i++) {
    const x = audio.getChannelData(i)
    for (let j = 0; j < x.length; j++) if (!Number.isFinite(x[j])) x[j] = 0
    channels.push(x)
  }
  return channels
}

export function waveform(channels: Channels, points = 1600) {
  const result = new Float32Array(points)
  const samples = channels[0],
    step = samples.length / points
  let peak = 0.001
  for (let i = 0; i < points; i++) {
    let power = 0,
      high = 0,
      n = 0
    const stride = Math.max(1, Math.floor(step / 320))
    for (let t = Math.floor(i * step); t < Math.floor((i + 1) * step); t += stride) {
      const v = Math.abs(samples[t])
      high = Math.max(high, v)
      power += v * v
      n++
    }
    result[i] = 0.32 * high + 0.68 * Math.sqrt(power / Math.max(1, n))
    peak = Math.max(peak, result[i])
  }
  return result.map((v) => Math.sqrt(v / peak))
}
const reportAborted = (s: AbortSignal) => {
  if (s.aborted) throw abort()
}

async function analyze(input: Channels, solo: boolean, signal: AbortSignal, progress: Progress) {
  const assets = solo
    ? null
    : { wasm: await modelAsset('kernel.wasm', signal), weights: await modelAsset('umx-bass.bin', signal) }
  reportAborted(signal)
  const worker = new Separator()
  const length = input[0].length
  const dest = solo ? input : input.map(() => new Float32Array(length))
  const stage = solo ? 'Finding bass notes' : 'Separating bass'
  return new Promise<{ bass: Channels; notes: Detected[] }>((resolve, reject) => {
    const cancel = () => reject(abort())
    signal.addEventListener('abort', cancel, { once: true })
    const post = (msg: Request, transfer: Transferable[] = []) => worker.postMessage(msg, transfer)
    let offset = 0
    worker.onerror = () =>
      reject(new Error('This browser could not start audio analysis. Try a current desktop browser.'))
    worker.onmessage = ({ data }: MessageEvent<Reply>) => {
      try {
        if (data.type === 'error') {
          reject(new Error(data.message))
          return
        }
        if (data.type === 'output') {
          if (!solo) data.bass.forEach((x, ch) => joinBlock(dest[ch], x, offset))
          offset += data.bass[0].length
          progress(stage, 0.06 + (0.92 * offset) / length)
          if (data.notes) {
            resolve({ bass: dest, notes: data.notes })
            return
          }
          offset -= overlap
        }
        reportAborted(signal)
        const count = Math.min(length - offset, blockSize)
        const channels = input.map((x) =>
          solo ? x.slice(offset, offset + count) : audioWindow(x, offset, count),
        )
        post(
          { type: 'block', channels, offset, count, final: offset + count === length },
          channels.map((x) => x.buffer),
        )
      } catch (error) {
        reject(error)
      }
    }
    post({ type: 'load', assets }, assets ? [assets.wasm, assets.weights] : [])
  }).finally(() => worker.terminate())
}

function alignPair(body: Channels, bass: Channels) {
  const size = body[0].length
  if (Math.abs(bass[0].length - size) > sampleRate * 0.3)
    throw new Error(
      'Use two synchronized stems with the same start and duration. Their lengths differ by more than 0.3 seconds.',
    )
  return bass.map((x) => {
    if (x.length === size) return x
    const fixed = new Float32Array(size)
    fixed.set(x.subarray(0, size))
    return fixed
  })
}

export async function processRecording(
  file: File,
  stem: File | undefined,
  signal: AbortSignal,
  progress: Progress,
  saved?: Stored,
): Promise<Recording> {
  progress('Opening audio', 0.01)
  const body = await decode(file, signal)
  const duration = body[0].length / sampleRate
  const solo = stem ? alignPair(body, await decode(stem, signal)) : undefined
  progress(stem ? 'Reading stems' : 'Loading the bass model', 0.05)
  const { bass, notes } = saved
    ? {
        bass: solo ?? saved.estimated!.map((x) => Float32Array.from(x, (v) => v / 32767)),
        notes: saved.notes,
      }
    : await analyze(solo ?? body, !!stem, signal, progress)
  reportAborted(signal)
  if (!bass.length || bass[0].length !== body[0].length)
    throw new Error('The saved audio changed. Please import the file again.')
  return {
    title: file.name,
    type: stem ? 'pair' : 'mix',
    body,
    bass,
    duration,
    notes,
    peaks: waveform(body),
  }
}

type Edits = { markers: number[]; drilled: number[]; clipTempo: number }

// Keep tiny practice checkpoints separate from the audio. A single phrase
// update must not reread and rewrite a multi-minute recording.
function storage<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore, edits: IDBObjectStore) => () => T,
) {
  return new Promise<T>((resolve, reject) => {
    const db = indexedDB.open('basscamp-recordings-v1', 2)
    db.onupgradeneeded = () => {
      for (const name of ['tracks', 'edits'])
        if (!db.result.objectStoreNames.contains(name)) db.result.createObjectStore(name)
    }
    db.onerror = () => reject(db.error)
    db.onblocked = () => reject(new Error('The audio library is open elsewhere.'))
    db.onsuccess = () => {
      try {
        const transaction = db.result.transaction(['tracks', 'edits'], mode)
        const result = run(transaction.objectStore('tracks'), transaction.objectStore('edits'))
        transaction.oncomplete = () => {
          resolve(result())
          db.result.close()
        }
        transaction.onabort = () => {
          reject(transaction.error)
          db.result.close()
        }
      } catch (error) {
        db.result.close()
        reject(error)
      }
    }
  })
}
export const listFiles = () =>
  storage('readonly', (store) => {
    const job = store.getAllKeys()
    return () => job.result
  })
export const readFile = (id: string): Promise<Stored | undefined> =>
  storage('readonly', (store, edits) => {
    const file = store.get(id),
      status = edits.get(id)
    return () => (file.result ? { ...file.result, ...status.result } : undefined)
  })
export const forget = (id: string) =>
  storage('readwrite', (store, edits) => {
    store.delete(id)
    edits.delete(id)
    return () => undefined
  })
export const storeTrack = (id: string, saved: Stored) =>
  storage('readwrite', (store, edits) => {
    edits.delete(id)
    store.put(saved, id)
    return () => undefined
  })
export const saveEdits = (id: string, state: Edits) =>
  storage('readwrite', (_, edits) => {
    edits.put(state, id)
    return () => undefined
  })
export function saveData(
  track: Recording,
  file: File,
  stem: File | undefined,
  markers: number[],
): Stored {
  const estimated = stem
    ? undefined
    : track.bass.map((x) => Int16Array.from(x, (v) => Math.round(Math.min(1, Math.max(-1, v)) * 32767)))
  return { file, stem, title: file.name, estimated, notes: track.notes, markers }
}
