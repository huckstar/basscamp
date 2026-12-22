import * as engine from '../music/engine'
import { frequency } from '../music/course'
import type { Chapter } from '../chapters/score'
import { bandChart } from './bandChart'
import { channel, pads, type Hit, type Tone, type Voice, type Pad } from './parts'

// Each bank is a single local MP3. Every pitched sound has a three-second
// slot with a short guard at the end. Drum slots are two seconds long.
export const banks = {
  guitar: [40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 69, 72, 75, 78, 81],
  piano: [48, 53, 57, 60, 64, 67, 72, 76, 81],
  strings: [57, 60, 64, 67, 69, 72, 76, 79],
  sax: [53, 56, 60, 63, 66, 69, 72, 75, 78],
  brass: [57, 60, 65, 67, 70, 74, 77],
}
type Bank = keyof typeof banks | 'drums'
const samples: Partial<Record<Voice, keyof typeof banks>> = {
  clean: 'guitar',
  muted: 'guitar',
  drive: 'guitar',
  lead: 'guitar',
  piano: 'piano',
  strings: 'strings',
  sax: 'sax',
  brass: 'brass',
}
const downloads = new Map<Bank, Promise<ArrayBuffer>>()
const loads = new Map<Bank, Promise<void>>()
type Sprite = { buffer: AudioBuffer; starts: number[] }
const sprites = new Map<Bank, Sprite>()
const programs = new WeakMap<Chapter, Bank[]>()
export function banksForSong(c: Chapter) {
  const existing = programs.get(c)
  if (existing) return existing
  const voices = new Set<Bank>(['drums'])
  for (const { tones } of bandChart(c).bars)
    for (const { voice } of tones) {
      const bank = samples[voice]
      if (bank) voices.add(bank)
    }
  const list = [...voices]
  programs.set(c, list)
  return list
}
function download(bank: Bank) {
  const pending = downloads.get(bank)
  if (pending) return pending
  const fetchAudio = async () => {
    const key = 'band-' + bank
    const embedded = window.basscampSounds?.[key]
    if (embedded) return Uint8Array.from(atob(embedded), (b) => b.charCodeAt(0)).buffer
    const response = await fetch(import.meta.env.BASE_URL + 'audio/' + key + '.mp3')
    if (!response.ok) throw new Error('Missing ' + bank + ' samples')
    return response.arrayBuffer()
  }
  const request = fetchAudio().catch((error) => {
    downloads.delete(bank)
    throw error
  })
  downloads.set(bank, request)
  return request
}
export function preloadBand(c: Chapter) {
  for (const bank of banksForSong(c)) if (!loads.has(bank)) void download(bank).catch(() => {})
}
async function decode(ctx: BaseAudioContext, bank: Bank) {
  const bytes = await download(bank)
  const buffer = await ctx.decodeAudioData(bytes)
  const data = buffer.getChannelData(0)
  const span = bank === 'drums' ? 2 : 3
  const size = bank === 'drums' ? pads.length : banks[bank].length
  if (buffer.duration < span * size - 0.05) throw new Error('Truncated ' + bank + ' bank')
  // Find the actual attack after MP3 priming, including in browsers which
  // ignore encoder gapless metadata. Keep a little of the pick transient.
  const rate = buffer.sampleRate
  const starts = Array.from({ length: size }, (_, i) => {
    let pos = i * span * rate
    const limit = pos + Math.round(0.075 * rate)
    while (pos < limit && Math.abs(data[pos]) < 0.009) pos++
    return pos === limit ? i * span : Math.max(0, pos / rate - 0.0016)
  })
  sprites.set(bank, { buffer, starts })
  downloads.delete(bank)
}
export async function bandReady(c: Chapter) {
  const ctx = engine.unlock()
  const pending = banksForSong(c).map((bank) => {
    if (!loads.has(bank))
      loads.set(
        bank,
        decode(ctx, bank).catch(() => {
          loads.delete(bank)
          downloads.delete(bank)
          // The alternate synthesis path keeps the score playable on a cache miss.
        }),
      )
    return loads.get(bank)!
  })
  await Promise.all(pending)
  return banksForSong(c).every((bank) => sprites.has(bank))
}

function gain(c: BaseAudioContext, value: number) {
  const g = c.createGain()
  g.gain.value = value
  return g
}
function filter(c: BaseAudioContext, type: BiquadFilterType, hz: number, q = 0.65) {
  const f = c.createBiquadFilter()
  f.type = type
  f.frequency.value = Math.min(c.sampleRate * 0.45, hz)
  f.Q.value = q
  return f
}
function pan(c: BaseAudioContext, value: number) {
  const g = c.createStereoPanner()
  g.pan.value = value
  return g
}
const profiles: Record<
  Voice,
  [level: number, lowCut: number, highCut: number, pan: number, room: number]
> = {
  clean: [0.91, 148, 6300, 0.34, 0.13],
  muted: [0.74, 143, 2450, 0.33, 0.055],
  drive: [0.42, 125, 3250, 0.28, 0.115],
  lead: [0.39, 168, 3900, -0.19, 0.23],
  piano: [0.59, 140, 5400, -0.37, 0.14],
  organ: [0.44, 108, 2300, -0.35, 0.14],
  tines: [0.62, 130, 3900, -0.39, 0.17],
  clav: [0.77, 138, 5600, -0.27, 0.095],
  sax: [0.59, 142, 5250, -0.16, 0.2],
  brass: [0.56, 225, 5300, 0.18, 0.19],
  strings: [0.44, 212, 4450, -0.25, 0.23],
}
const routes = new WeakMap<GainNode, Map<Voice, AudioNode>>()
const driveCurve = Float32Array.from(
  { length: 4097 },
  (_, i) => Math.tanh(4.4 * (i / 2048 - 1)) * 0.51,
)

// Shared amplifiers and early reflections per instrument. The reverb
// returns to its own fader, so muting a channel silences its tails too.
function route(c: BaseAudioContext, voice: Voice) {
  const out = engine.accompaniment(channel[voice])
  if (!routes.has(out)) routes.set(out, new Map())
  const rack = routes.get(out)!
  const prev = rack.get(voice)
  if (prev) return prev
  const [level, cut, top, side, room] = profiles[voice]
  const input = filter(c, 'highpass', cut)
  let node: AudioNode = input
  if (voice === 'drive' || voice === 'lead') {
    const amp = c.createWaveShaper()
    amp.curve = driveCurve
    amp.oversample = '2x'
    node = input.connect(amp).connect(filter(c, 'lowpass', top * 1.2, 0.8))
  }
  const volume = gain(c, level)
  node.connect(filter(c, 'lowpass', top)).connect(volume)
  volume.connect(pan(c, side)).connect(out)
  for (const [ms, amount, point] of [
    [0.023, room, -side * 1.7],
    [0.056, room * 0.64, side * 0.6],
    [voice === 'lead' ? 0.179 : 0.105, room * 0.47, -side],
  ]) {
    const echo = c.createDelay(0.25)
    echo.delayTime.value = ms
    volume.connect(echo).connect(gain(c, amount)).connect(pan(c, point)).connect(out)
  }
  rack.set(voice, input)
  return input
}

const waves = new WeakMap<BaseAudioContext, Map<string, PeriodicWave>>()
const harmonics: Partial<Record<Voice, number[]>> = {
  tines: [0, 1, 0.22, 0.07, 0.027, 0.006],
  clav: [0, 1, 0.75, 0.3, 0.58, 0.34, 0.12, 0.19, 0.1, 0.05, 0.021],
  organ: [0, 1, 0.68, 0.35, 0.32, 0.08, 0.19, 0.05, 0.09],
  sax: [0, 1, 0.78, 0.35, 0.22, 0.3, 0.17, 0.084, 0.16, 0.055, 0.08],
  brass: [0, 1, 0.94, 0.8, 0.76, 0.44, 0.52, 0.25, 0.22, 0.19, 0.09],
  strings: [0, 1, 0.65, 0.56, 0.3, 0.3, 0.24, 0.1, 0.09, 0.06],
}
function electric(
  c: BaseAudioContext,
  voice: Voice,
  hz: number,
  when: number,
  start: number,
  end: number,
  out: AudioNode,
) {
  if (!waves.has(c)) waves.set(c, new Map())
  const set = waves.get(c)!
  if (!set.has(voice)) {
    const h = new Float32Array(
      harmonics[voice] ?? [0, 1, 0.67, 0.33, 0.35, 0.17, 0.09, 0.11, 0.04, 0.05],
    )
    set.set(voice, c.createPeriodicWave(new Float32Array(h.length), h))
  }
  const osc = c.createOscillator()
  osc.setPeriodicWave(set.get(voice)!)
  osc.frequency.value = hz
  const clav = voice === 'clav'
  const decay = clav
    ? 5.4
    : voice === 'tines'
      ? 1.8
      : ['sax', 'brass', 'strings', 'organ'].includes(voice)
        ? 0.18
        : 2.6
  const g = gain(c, 0)
  const peak = clav ? 0.49 : 0.39
  g.gain.setValueAtTime(peak * Math.exp(-start * decay), when)
  g.gain.exponentialRampToValueAtTime(
    Math.max(0.0001, peak * Math.exp(-(start + end - when) * decay)),
    end,
  )
  const lp = filter(c, 'lowpass', clav ? 5900 : 3800, clav ? 1.72 : 0.68)
  lp.frequency.exponentialRampToValueAtTime(clav ? 1130 : 1600, when + Math.min(0.15, end - when))
  osc.connect(lp).connect(g).connect(out)
  osc.start(when)
  osc.stop(end + 0.012)
  // A tine has a brief inharmonic metallic attack above the sustained tone.
  if ((voice === 'tines' || clav) && start < 0.02) {
    const bell = c.createOscillator()
    const strike = gain(c, 0)
    strike.gain.setValueAtTime(clav ? 0.077 : 0.13, when)
    strike.gain.exponentialRampToValueAtTime(0.0001, when + Math.min(0.167, end - when))
    bell.frequency.value = hz * (clav ? 5.03 : 6.94)
    bell.connect(strike).connect(out)
    bell.start(when)
    bell.stop(end + 0.012)
  }
}

function instrument(
  c: BaseAudioContext,
  voice: Voice,
  midi: number,
  start: number,
  elapsed: number,
  end: number,
  bend: number,
  out: AudioNode,
) {
  const name = samples[voice]
  const bank = name && sprites.get(name)
  if (!bank || !name) {
    electric(c, voice, frequency(midi), start, elapsed, end, out)
    return
  }
  const slots = banks[name]
  const key = slots.reduce((best, n) => (Math.abs(n - midi) < Math.abs(best - midi) ? n : best))
  const source = c.createBufferSource()
  source.buffer = bank.buffer
  const speed = 2 ** ((midi - key) / 12)
  source.playbackRate.value = speed
  const solo = voice === 'lead'
  const long = solo || voice === 'sax' || voice === 'strings'
  const duration = end - start
  const smooth = voice === 'lead' || voice === 'sax' || voice === 'brass'
  const shift = bend * 100
  const finish = Math.min(0.16, duration * 0.48)
  source.detune.setValueAtTime(elapsed > 0.04 ? shift : smooth ? (solo ? -22 : -15) : 0, start)
  source.detune.linearRampToValueAtTime(
    elapsed > 0.04 ? shift : 0,
    start + Math.min(0.039, duration * 0.16),
  )
  if (shift && elapsed <= 0.04) source.detune.linearRampToValueAtTime(shift, start + finish)
  if (long && duration > 0.3) {
    source.detune.setValueAtTime(shift, start + 0.205)
    for (let i = 0; 0.25 + i * 0.085 < duration; i++)
      source.detune.linearRampToValueAtTime(
        shift + (i % 2 === 0 ? 1 : -1) * (solo ? 18 : 7),
        start + 0.25 + i * 0.085,
      )
  }
  source.connect(out)
  const offset = elapsed * speed
  // Hard stop inside the silence before the next sprite, even after a bend.
  const limit = (2.93 - offset) / (speed * 2 ** ((Math.max(0, shift) + 20) / 1200))
  if (limit <= 0.01) return
  source.start(start, bank.starts[slots.indexOf(key)] + offset)
  source.stop(Math.min(end + 0.006, start + limit))
}
export function playTone(
  tone: Tone,
  when: number,
  length: number,
  elapsed: number,
  dynamic: number,
) {
  const c = engine.unlock()
  const { voice, pitches, strength, upstroke, bend } = tone
  const strum = channel[voice] === 'guitar'
  const seconds = voice === 'muted' ? Math.min(length, 0.145) : length
  const dest = route(c, voice)
  const skip = voice === 'muted' && elapsed > 0.145
  if (skip) return
  const spread = strum ? (voice === 'drive' ? 0.0056 : 0.0036) : 0.001
  const level = (dynamic * strength) / pitches.length ** 0.58
  for (let i = 0; i < pitches.length; i++) {
    const pitch = pitches[strum && upstroke ? pitches.length - 1 - i : i]
    const start = when + (elapsed > 0 ? 0 : i * spread)
    const end = when + seconds
    const d = end - start
    if (d < 0.012) continue
    const env = gain(c, 0)
    const attack = Math.min(
      d * 0.29,
      voice === 'strings' ? 0.065 : voice === 'organ' ? 0.024 : voice === 'sax' ? 0.008 : 0.002,
    )
    const release = Math.min(
      d * 0.45,
      voice === 'strings' ? 0.15 : voice === 'muted' ? 0.018 : voice === 'lead' ? 0.041 : 0.031,
    )
    env.gain.setValueAtTime(0, start)
    env.gain.linearRampToValueAtTime(level, start + attack)
    env.gain.setValueAtTime(level, end - release)
    env.gain.exponentialRampToValueAtTime(0.00008, end)
    env.connect(dest)
    instrument(c, voice, pitch, start, elapsed, end, bend, env)
  }
}
const kitProfile: Record<Pad, [level: number, position: number, tail: number]> = {
  kick: [1, 0, 0.49],
  softKick: [0.98, 0, 0.45],
  snare: [0.9, 0.035, 0.8],
  lightSnare: [0.87, 0.03, 0.59],
  ghost: [0.81, 0.045, 0.33],
  rim: [0.89, -0.09, 0.32],
  rimshot: [0.95, 0.02, 0.72],
  hat: [0.54, -0.32, 0.14],
  softHat: [0.54, -0.32, 0.13],
  loose: [0.51, -0.32, 0.31],
  open: [0.58, -0.32, 0.5],
  ride: [0.52, 0.37, 1.2],
  crash: [0.58, -0.24, 1.89],
  highTom: [0.78, -0.22, 0.77],
  midTom: [0.79, 0.15, 0.81],
  floorTom: [0.85, 0.34, 0.95],
}
export function playHit(hit: Hit, when: number, limit: number, dynamic: number, index: number) {
  const c = engine.unlock()
  const kit = sprites.get('drums')
  const { pad, strength, at } = hit
  const [level, position, tail] = kitProfile[pad]
  const length = Math.min(tail, limit)
  if (length < 0.006) return
  // Small, repeatable changes in timbre keep repeated hits from flamming
  // with the same sample, without perturbing the shared beat clock.
  const nuance = Math.sin(5.9 * index + at * 4.2 + pads.indexOf(pad))
  const amount = strength * level * dynamic * (1 + nuance * 0.045)
  if (!kit) {
    engine.fallbackDrum(
      pad === 'kick' || pad === 'softKick'
        ? 'kick'
        : ['ride', 'crash', 'loose', 'open'].includes(pad)
          ? 'open'
          : ['hat', 'softHat'].includes(pad)
            ? 'hat'
            : 'snare',
      when,
      amount,
    )
    return
  }
  const src = c.createBufferSource()
  src.buffer = kit.buffer
  src.detune.value = nuance * (pad === 'kick' ? 5 : 25)
  const amp = gain(c, amount)
  amp.gain.setValueAtTime(amount, when + length * 0.89)
  amp.gain.linearRampToValueAtTime(0, when + length)
  src.connect(amp).connect(pan(c, position)).connect(engine.accompaniment('drums'))
  src.start(when, kit.starts[pads.indexOf(pad)])
  src.stop(when + length + 0.002)
}
