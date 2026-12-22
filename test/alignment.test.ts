import { describe, expect, it } from 'vitest'
import { OffsetCheck, beatPeriod } from '../src/music/alignment'

describe('Personal input delay', () => {
  it('returns a stable median and ignores a late pluck', () => {
    const run = new OffsetCheck(12)
    const offsets = [0.075, 0.08, 0.089, 0.082, 0.267, 0.087]
    offsets.forEach((t, i) => run.add(12 + beatPeriod * i + t, 28))
    expect(run.estimate()).toEqual({ delay: 80, count: 5, spread: 14 })
  })
  it('only counts the first open E for any click', () => {
    const run = new OffsetCheck(7)
    expect(run.add(6.3, 28)).toBe(false)
    expect(run.add(7.01, 33)).toBe(false)
    expect(run.add(7.03, 28)).toBe(true)
    expect(run.add(7.08, 28)).toBe(false)
    expect(run.add(14, 28)).toBe(false)
    expect(run.estimate()).toBeNull()
  })
  it('needs four consistent hits before making a suggestion', () => {
    const run = new OffsetCheck(1)
    ;[-0.07, 0.01, 0.12, 0.19, 0.28, 0.32].forEach((t, i) => run.add(1 + beatPeriod * i + t, 28))
    expect(run.estimate()).toBeNull()
  })
})
