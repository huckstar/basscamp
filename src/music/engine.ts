import { frequency, type Kit, type Note, type Phrase, type Song } from './course'

import { parts, type Part, type PartMix } from '../audio/parts'

const samples = [28, 31, 34, 37, 40, 43, 46, 49, 52, 55, 58]
const data = new Map<number, ArrayBuffer>()
const loaded = new Map<number, AudioBuffer>()
type Drum = 'hat' | 'kick' | 'snare' | 'open' | 'clock' | 'accent'
const drums = new Map<Drum, AudioBuffer>()
let ctx: AudioContext | undefined
let output: GainNode
let scratch: GainNode | undefined
let downloading: Promise<void> | undefined
let decoding: Promise<void> | undefined
let sequence = 0
type BandStrip = { gain: GainNode; meter?: AnalyserNode }
type TrackBus = {
  master: GainNode
  bass: GainNode
  kit: GainNode
  click: GainNode
  band?: Record<Part, BandStrip>
}
let bus: TrackBus | undefined

export type Mix = { bass: number; kit: number; click: number }
export const defaultMix: Mix = { bass: 85, kit: 62, click: 65 }

declare global {
  interface Window {
    basscampSounds?: Record<string, string>
  }
}

export function preload() {
  if (!downloading)
    downloading = Promise.all(
      samples.map(async (n) => {
        try {
          const embedded = window.basscampSounds?.[n]
          if (embedded) data.set(n, Uint8Array.from(atob(embedded), (x) => x.charCodeAt(0)).buffer)
          else {
            const response = await fetch(`${import.meta.env.BASE_URL}audio/${n}.mp3`)
            if (response.ok) data.set(n, await response.arrayBuffer())
          }
        } catch {
          /* The synthesized voice also works if a sample is unavailable. */
        }
      }),
    ).then(() => {})
  return downloading
}

// Synthesize the rhythm section just once, at the device sample rate.
// Noise goes through simple high-pass filters to keep the low register clear.
function drum(context: AudioContext, type: Drum) {
  const rate = context.sampleRate
  const sec = { hat: 0.105, open: 0.355, snare: 0.245, kick: 0.35, clock: 0.06, accent: 0.075 }[
    type
  ]
  const buffer = context.createBuffer(1, Math.round(sec * rate), rate)
  const y = buffer.getChannelData(0)
  const tau = Math.PI * 2
  let last = 0,
    lp = 0,
    seed = 47
  for (let i = 0; i < y.length; i++) {
    const t = i / rate
    seed = (seed * 16807) % 2147483647
    const rand = seed / 1073741824 - 1
    const high = rand - last
    lp += 0.43 * (rand - lp)
    last = rand
    let sound = 0
    if (type === 'kick') {
      const pitch = tau * (55 * t + 1.61 * (1 - Math.exp(-t * 85)))
      sound =
        0.87 * Math.sin(pitch) * Math.exp(-t * 12) +
        0.16 * rand * Math.exp(-t * 290) +
        0.14 * Math.sin(pitch * 2) * Math.exp(-t * 29)
    } else if (type === 'snare') {
      sound =
        0.43 * (rand - lp * 0.58) * Math.exp(-t * 17) +
        0.41 * Math.sin(tau * (177 * t + 0.5 * (1 - Math.exp(-t * 50)))) * Math.exp(-t * 27) +
        0.16 * Math.sin(tau * 332 * t) * Math.exp(-t * 26)
    } else if (type === 'hat' || type === 'open') {
      const metal =
        Math.sin(tau * 7123 * t) * Math.sin(tau * 2621 * t) + 0.6 * Math.sin(tau * 5311 * t)
      sound = (high * 0.154 + metal * 0.037) * Math.exp(-t * (type === 'hat' ? 52 : 14))
    } else {
      const hz = type === 'accent' ? 1560 : 1040
      sound =
        (0.48 * Math.sin(tau * hz * t) + 0.1 * Math.sin(tau * hz * 1.64 * t)) * Math.exp(-t * 62)
    }
    y[i] = sound * Math.min(1, t * 1100, (sec - t) * 120)
  }
  return buffer
}

function context() {
  if (!ctx) {
    const Context =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Context)
      throw new Error(
        'Web Audio is unavailable in this browser. Try a current version of Chrome, Firefox or Safari.',
      )
    ctx = new Context({ latencyHint: 'interactive' })
    output = ctx.createGain()
    output.gain.value = 0.79
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -9
    compressor.knee.value = 8
    compressor.ratio.value = 6
    compressor.attack.value = 0.005
    compressor.release.value = 0.12
    output.connect(compressor).connect(ctx.destination)
    for (const d of ['kick', 'snare', 'hat', 'open', 'clock', 'accent'] as const)
      drums.set(d, drum(ctx, d))
  }
  return ctx
}

export function unlock() {
  const c = context()
  if (c.state !== 'running') void c.resume().catch(() => {})
  if (!decoding)
    decoding = preload().then(async () => {
      await Promise.all(
        [...data].map(async ([m, bytes]) => {
          try {
            loaded.set(m, await c.decodeAudioData(bytes.slice(0)))
          } catch {
            /* use synthesis */
          }
        }),
      )
      data.clear()
    })
  return c
}

export async function audioReady() {
  const c = unlock()
  await Promise.race([decoding, new Promise((resolve) => setTimeout(resolve, 220))])
  if (c.state !== 'running') await c.resume()
  return c
}
export function clock() {
  return context().currentTime
}
export function heardTime() {
  const c = context()
  return c.currentTime - Math.min(0.35, (c.outputLatency || 0) + (c.baseLatency || 0))
}

function gainNode(out: AudioNode, value: number) {
  const node = context().createGain()
  node.gain.value = value
  node.connect(out)
  return node
}

// A quiet, tuned fundamental under the sampled instrument keeps low E
// audible across headphones, phone speakers and different sample rates.
function notePlay(
  midi: number,
  when: number,
  duration: number,
  out: AudioNode,
  volume = 1,
  fx?: Note['technique'],
  from?: number,
  elapsed = 0,
) {
  const c = context()
  const env = gainNode(out, 0)
  const legato = fx === 'pull' || fx === 'hammer' || fx === 'slide'
  const length = Math.max(0.053, duration)
  const end = when + length
  const release = Math.min(0.053, length * 0.35)
  const key = samples.reduce((a, b) => (Math.abs(b - midi) < Math.abs(a - midi) ? b : a))
  const buffer = loaded.get(key)
  env.gain.setValueAtTime(0, when)
  env.gain.linearRampToValueAtTime(volume * (legato ? 0.85 : 1), when + (legato ? 0.009 : 0.0035))
  env.gain.setValueAtTime(volume * (legato ? 0.85 : 1), end - release)
  env.gain.exponentialRampToValueAtTime(0.0003, end + 0.007)
  const slide = fx === 'slide' && from !== undefined
  if (buffer) {
    const sample = c.createBufferSource()
    sample.buffer = buffer
    sample.playbackRate.setValueAtTime(2 ** (((slide ? from : midi) - key) / 12), when)
    if (slide)
      sample.playbackRate.exponentialRampToValueAtTime(
        2 ** ((midi - key) / 12),
        when + Math.min(0.07, length * 0.55),
      )
    const filter = c.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = fx === 'pop' ? 5600 : fx === 'slap' ? 4200 : legato ? 1050 : 2450
    filter.Q.value = 0.25
    sample.connect(filter).connect(gainNode(env, 1.03))
    sample.start(when, (legato ? 0.057 : 0) + elapsed)
    sample.stop(end + 0.012)
  }
  const partials = buffer ? [0.16] : [0.31, 0.24, 0.13, 0.052, 0.039, 0.03]
  partials.forEach((a, i) => {
    const osc = c.createOscillator(),
      g = gainNode(env, 0)
    const start = frequency(slide ? from : midi) * (i + 1),
      target = frequency(midi) * (i + 1)
    osc.frequency.setValueAtTime(start, when)
    if (slide)
      osc.frequency.exponentialRampToValueAtTime(target, when + Math.min(0.07, length * 0.55))
    g.gain.setValueAtTime(a, when)
    g.gain.exponentialRampToValueAtTime(0.001, when + Math.max(0.3, 5 / (i + 1)))
    osc.connect(g)
    osc.start(when)
    osc.stop(end + 0.01)
  })
}

function fade(node: GainNode) {
  const time = clock()
  node.gain.cancelScheduledValues(time)
  node.gain.setTargetAtTime(0, time, 0.0045)
  window.setTimeout(() => node.disconnect(), 40)
}

export function stopPreview() {
  sequence++
  if (scratch) {
    fade(scratch)
    scratch = undefined
  }
}
export function preview(midi: number, duration = 0.59, fx?: Note['technique'], volume = 0.86) {
  const c = unlock()
  stopPreview()
  const play = () => {
    scratch = gainNode(output, volume)
    notePlay(midi, c.currentTime + 0.01, duration, scratch, 1, fx)
  }
  if (loaded.size || !data.size) play()
  else {
    const count = sequence
    void audioReady().then(() => {
      if (sequence === count) play()
    })
  }
}
export function successSound(large = false) {
  const c = unlock()
  for (const [i, m] of (large ? [55, 59, 62, 67] : [60, 67]).entries()) {
    const t = c.currentTime + 0.077 * i
    const o = c.createOscillator(),
      g = gainNode(output, 0.09)
    o.type = 'triangle'
    o.frequency.value = frequency(m)
    g.gain.setValueAtTime(0.11, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26)
    o.connect(g)
    o.start(t)
    o.stop(t + 0.28)
  }
}
export function stopTrack() {
  if (bus) {
    fade(bus.master)
    bus = undefined
  }
}
// Keep an extra 2 dB of headroom when several band parts hit together.
// Below the knee the curve is linear. Imported mixes bypass this stage.
const transientCurve = Float32Array.from({ length: 8193 }, (_, i) => {
  const input = (i - 4096) / 2048
  const peak = Math.abs(input)
  if (peak <= 0.68) return input
  return Math.sign(input) * (0.68 + 0.2 * Math.tanh((peak - 0.68) / 0.2))
})
function bandOutput() {
  const guard = context().createWaveShaper()
  guard.curve = transientCurve
  guard.connect(output)
  return gainNode(guard, 0.5)
}
export function newTrack(mix: Mix, strips?: PartMix) {
  stopPreview()
  stopTrack()
  const master = gainNode(strips ? bandOutput() : output, 1)
  bus = {
    master,
    bass: gainNode(master, mix.bass / 100),
    kit: gainNode(master, mix.kit / 100),
    click: gainNode(master, mix.click / 100),
  }
  if (strips) {
    bus.band = {} as Record<Part, BandStrip>
    for (const part of parts) {
      const gain = gainNode(bus.kit, (strips[part] ?? 100) / 100)
      bus.band[part] = { gain }
    }
  }
}
export function adjustMix(mix: Mix, strips?: PartMix) {
  if (!bus) return
  for (const name of ['bass', 'kit', 'click'] as const)
    bus[name].gain.setTargetAtTime(mix[name] / 100, clock(), 0.012)
  if (bus.band && strips)
    for (const part of parts)
      bus.band[part].gain.gain.setTargetAtTime((strips[part] ?? 100) / 100, clock(), 0.012)
}
function bang(type: Drum, when: number, amp: number, channel: 'kit' | 'click' | 'master' = 'kit') {
  if (!bus) return
  const c = context()
  const src = c.createBufferSource()
  src.buffer = drums.get(type)!
  src.connect(gainNode(bus[channel], amp))
  src.start(Math.max(when, c.currentTime))
}
export function countIn(zero: number, secondsPerTick: number, beats: number) {
  for (let i = beats; i > 0; i--)
    bang(i === beats ? 'accent' : 'clock', zero - i * 4 * secondsPerTick, 0.63, 'master')
}

export function rhythm(kit: Kit, meter: number, tick: number) {
  const beat = tick / 4
  const upbeat = tick % 4 !== 0
  const hits: [Drum, number, number][] = []
  const push = (type: Drum, vol: number, offset = 0) => hits.push([type, vol, offset])
  push(
    kit === 'disco' && upbeat && beat >= meter - 1 ? 'open' : 'hat',
    upbeat ? 0.59 : 0.94,
    upbeat && kit === 'swing' ? 0.66 : 0,
  )
  if (
    !upbeat &&
    (kit === 'disco' || beat === 0 || beat === 2 || (kit === 'swing' && (beat === 3 || beat === 5)))
  )
    push('kick', beat === 0 ? 1 : 0.89)
  if ((kit === 'rock' || kit === 'driving' || kit === 'funk') && tick === 10) push('kick', 0.72)
  if (kit === 'funk' && tick === 6) push('kick', 0.76)
  if (kit === 'driving' && tick === 14) push('kick', 0.65)
  if (!upbeat && (kit === 'swing' ? [1, 4, 6].includes(beat) : beat % 2 === 1)) push('snare', 0.8)
  if (kit === 'funk' && tick === 6) push('snare', 0.2, 1)
  if (kit === 'funk' && tick === 12) push('hat', 0.33, 1)
  return hits
}

/** Queue an entire phrase on the audio clock. Drawing and scoring read the
 * same clock, so delayed animation frames don't move subsequent beats. */
export function queue(
  song: Song,
  phrase: Phrase,
  zero: number,
  seconds: number,
  offset = 0,
  playDrums = true,
  level = 1,
) {
  if (!bus) return
  const { ticks, notes, start } = phrase
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i]
    const timeLeft = n.length - Math.max(0, offset - n.tick)
    if (timeLeft * seconds < 0.008) continue
    const accent = n.tick % 4 === 0 ? 1 : 0.87
    const elapsed = (n.length - timeLeft) * seconds
    notePlay(
      n.midi,
      zero + n.tick * seconds + elapsed,
      timeLeft * seconds,
      bus.bass,
      accent * level,
      n.technique,
      elapsed ? undefined : notes[i - 1]?.midi,
      elapsed,
    )
  }
  for (let t = 0; t < ticks; t += 2) {
    if (t < offset) continue
    const tick = (t + start) % (song.meter * 4),
      when = zero + t * seconds
    if (tick % 4 === 0) bang(tick === 0 ? 'accent' : 'clock', when, 0.74, 'click')
    if (!playDrums) continue
    for (const [name, v, delay] of rhythm(song.kit, song.meter, tick)) {
      if (t + delay < ticks) bang(name, when + delay * seconds, v)
    }
  }
}

/** The lower clicks are the preparation. Each bright click is a target. */
export function syncClicks(zero: number, period: number, lead: number, beats: number) {
  for (let i = -lead; i < beats; i++)
    bang(i < 0 ? 'clock' : 'accent', zero + i * period, 0.68, 'master')
}

// Shared by the score player and the imported stems. Preserve separate
// gains all the way to the output so mute/solo never restarts playback.
export function accompaniment(part: Part) {
  if (!bus?.band) throw new Error('Start the practice band before scheduling an instrument.')
  return bus.band[part].gain
}

// Read after each strip's fader. A stopped note or a muted instrument
// leaves its meter empty, even when the other parts are loud.
const scope = new Float32Array(1024)
export function partPeak(part: Part) {
  const strip = bus?.band?.[part]
  if (!strip || !bus || bus.kit.gain.value < 0.001) return 0
  if (!strip.meter) {
    strip.meter = context().createAnalyser()
    strip.meter.fftSize = scope.length
    strip.gain.connect(strip.meter)
  }
  strip.meter.getFloatTimeDomainData(scope)
  let peak = 0
  for (let i = 0; i < scope.length; i++) peak = Math.max(peak, Math.abs(scope[i]))
  return Math.min(1, Math.sqrt(peak * bus.kit.gain.value * 7))
}

export function clickBeat(when: number, downbeat: boolean) {
  bang(downbeat ? 'accent' : 'clock', when, 0.7, 'click')
}
export function fallbackDrum(type: Drum, when: number, volume: number) {
  const c = context()
  const src = c.createBufferSource()
  src.buffer = drums.get(type)!
  src.connect(gainNode(accompaniment('drums'), volume))
  src.start(Math.max(when, c.currentTime))
}
export function queueStereo(
  channels: Float32Array<ArrayBuffer>[],
  rate: number,
  when: number,
  dest: 'bass' | 'kit',
) {
  if (!bus || !channels[0].length) return
  const c = context()
  const stereo = c.createBuffer(channels.length, channels[0].length, rate)
  channels.forEach((samples, ch) => stereo.copyToChannel(samples, ch))
  const node = c.createBufferSource()
  node.buffer = stereo
  node.connect(bus[dest])
  node.start(when)
}
export function playDrill(
  midi: number,
  when: number,
  length: number,
  technique?: Note['technique'],
) {
  if (bus) notePlay(midi, when, length, bus.bass, 0.95, technique)
}
