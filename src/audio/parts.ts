// The reference bass has its own bus. Everything here is routed through Band.
export const partNames = {
  drums: 'Drums',
  guitar: 'Guitar',
  keys: 'Keys',
  horns: 'Horns',
  strings: 'Strings',
} as const
export type Part = keyof typeof partNames
export const parts = Object.keys(partNames) as Part[]
export type PartMix = Partial<Record<Part, number>>
export const channel = {
  clean: 'guitar',
  muted: 'guitar',
  drive: 'guitar',
  lead: 'guitar',
  piano: 'keys',
  organ: 'keys',
  tines: 'keys',
  clav: 'keys',
  sax: 'horns',
  brass: 'horns',
  strings: 'strings',
} as const satisfies Record<string, Part>
export type Voice = keyof typeof channel

export const pads = [
  'kick',
  'softKick',
  'snare',
  'lightSnare',
  'ghost',
  'rim',
  'hat',
  'softHat',
  'loose',
  'open',
  'ride',
  'crash',
  'highTom',
  'midTom',
  'floorTom',
  'rimshot',
] as const
export type Pad = (typeof pads)[number]
export type Hit = { at: number; pad: Pad; strength: number }
export type Tone = {
  at: number
  length: number
  voice: Voice
  pitches: number[]
  strength: number
  bend: number
  upstroke: boolean
}
export type MeasureParts = { tones: Tone[]; hits: Hit[]; active: Set<Part> }
