// Browser-side Open-Unmix UMX-HQ, bass target only. All audio is 44.1 kHz.
// A worker processes one overlapping block at a time so memory usage of
// the network is independent of song duration.
export const sampleRate = 44100
export const hop = 1024
export const contextSize = 52 * hop
export const blockSize = 396 * hop
export const overlap = 8 * hop
export type Channels = Float32Array<ArrayBuffer>[]
export type Assets = { wasm: ArrayBuffer; weights: ArrayBuffer }
export type Request =
  | { type: 'load'; assets: Assets | null }
  | { type: 'block'; channels: Channels; count: number; offset: number; final: boolean }
export type Detected = { time: number; end: number; midi: number }
export type Reply =
  | { type: 'ready' }
  | { type: 'output'; bass: Channels; notes?: Detected[] }
  | { type: 'error'; message: string }

interface Kernel {
  memory: WebAssembly.Memory
  cosines: () => number
  sines: () => number
  initialize: () => number
  model_bytes: () => number
  model_size: () => number
  source: (index: number) => number
  target: (index: number) => number
  analyze: (frames: number) => void
  predict: (frames: number) => void
  synthesize: (frames: number, sharpen: number) => void
}

export async function loadSeparator({ wasm, weights }: Assets) {
  const { instance } = await WebAssembly.instantiate(wasm)
  const api = instance.exports as unknown as Kernel
  const buf = api.memory.buffer
  if (weights.byteLength !== api.model_size())
    throw new Error('Incomplete bass model. Reload the page to try again.')
  const cos = new Float32Array(buf, api.cosines(), 2048)
  const sin = new Float32Array(buf, api.sines(), 2048)
  for (let i = 0; i < 2048; i++) {
    cos[i] = Math.cos((i * Math.PI) / 2048)
    sin[i] = Math.sin((i * Math.PI) / 2048)
  }
  new Uint8Array(buf, api.model_bytes(), weights.byteLength).set(new Uint8Array(weights))
  if (!api.initialize()) throw new Error('Could not initialize the bass model.')
  return (channels: Channels, count: number): Channels => {
    if (count > blockSize || count < 1 || !channels.length) throw new Error('Invalid audio block.')
    const frames = Math.ceil(count / hop) + (2 * contextSize) / hop - 3
    const length = (frames + 3) * hop
    for (let i = 0; i < 2; i++) {
      const channel = channels[i] ?? channels[0]
      if (channel.length !== length) throw new Error('Incomplete audio block.')
      new Float32Array(buf, api.source(i), length).set(channel)
    }
    api.analyze(frames)
    api.predict(frames)
    api.synthesize(frames, 0.8)
    return channels.map((_, i) => new Float32Array(buf, api.target(i) + 4 * contextSize, count).slice())
  }
}

export function audioWindow(input: Float32Array, offset: number, count: number) {
  const n = Math.ceil(count / hop) * hop + 2 * contextSize
  const result = new Float32Array(n)
  let src = offset - contextSize
  const left = Math.max(-src, 0)
  const right = Math.min(n, input.length - src)
  result.set(input.subarray(Math.max(0, src), Math.min(src + n, input.length)), left)
  // Reflect audio over both ends so short clips work too.
  const half = input.length - 1
  for (let i = 0; i < n; i = i === left - 1 ? right : i + 1) {
    if (i >= left && i < right) {
      i = right - 1
      continue
    }
    const j = Math.abs(src + i) % (2 * half)
    result[i] = input[j > half ? 2 * half - j : j]
  }
  return result
}

export function joinBlock(out: Float32Array, block: Float32Array, offset: number) {
  const fade = offset ? Math.min(overlap, block.length) : 0
  for (let i = 0; i < fade; i++) {
    const t = 0.5 - 0.5 * Math.cos((Math.PI * i) / fade)
    out[offset + i] = out[offset + i] * (1 - t) + block[i] * t
  }
  out.set(block.subarray(fade), offset + fade)
}
