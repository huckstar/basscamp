import { it, expect } from 'vitest'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { chapters } from '../src/chapters/arrangements'
import { sectionClip } from '../src/chapters/score'
import { segmentOf } from '../src/music/course'
import { OnsetTracker } from '../src/music/pitch'
import { Judge } from '../src/music/judge'
const rate = 48000
const bass = new Map<number, Float32Array>()
for (let m = 28; m <= 58; m += 3) {
  const data = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', 'pipe:0', '-t', '2', '-f', 'f32le', '-ar', '48000', 'pipe:1'],
    { input: readFileSync('public/audio/' + m + '.mp3') },
  )
  bass.set(m, new Float32Array(data.buffer, data.byteOffset, data.length / 4))
}
for (const speed of [0.6, 1, 1.25])
  it(
    'all 168 daily phrases at ' + speed + '×',
    () => {
      for (const chapter of chapters)
        for (const day of chapter.days) {
          const { song } = sectionClip(chapter, day.index)
          const time = 15 / (speed * song.bpm)
          const judge = new Judge(segmentOf(song, 0), time, 'mic')
          const y = new Float32Array(rate * (2 * song.ticks * time + 0.6))
          for (const { note: n, time: when } of judge.targets) {
            const k = 28 + Math.round((n.midi - 28) / 3) * 3
            const src = bass.get(k)!
            const nSample = n.length * time * rate
            const start = Math.floor((when + 0.3) * rate)
            for (let i = 0; i < nSample; i++) {
              const t = Math.floor(i * 2 ** ((n.midi - k) / 12))
              y[i + start] = (src[t] ?? 0) * 0.36 * Math.min(1, (nSample - i) / (nSample * 0.22))
            }
          }
          const tracker = new OnsetTracker(rate)
          for (let t = 4096; t < y.length; t += 800) {
            const r = tracker.frame(y.subarray(t - 4096, t), t / rate)
            if (r.attack) judge.hit(r.when - 0.3, r.pitch?.midi)
          }
          const finished = judge.finish(speed)
          const minimum = day.index === 0 || speed <= 1 ? 100 : 90
          expect(
            finished.score,
            song.title + ', day ' + (day.index + 1) + ' at ' + speed + '×',
          ).toBeGreaterThanOrEqual(minimum)
        }
    },
    60000,
  )
