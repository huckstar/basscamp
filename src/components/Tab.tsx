import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { beatLabel, midiName, strings, type Phrase } from '../music/course'
import type { Judgement } from '../music/judge'

type TabProps = {
  phrase: Phrase
  meter: number
  position: number
  playing: boolean
  disabled: boolean
  pick: (index: number) => void
  grades?: Record<number, Judgement>
  noteNames?: boolean
  swing?: boolean
  estimates?: boolean
}
export function Tab({
  phrase,
  meter,
  position,
  playing,
  disabled,
  pick,
  grades,
  noteNames,
  swing,
  estimates,
}: TabProps) {
  const box = useRef<HTMLDivElement>(null)
  const pan = useRef<HTMLInputElement>(null)
  const [width, setWidth] = useState(600)
  const { notes, ticks, start } = phrase
  const latest = useRef(-1)
  useLayoutEffect(() => {
    const node = box.current!
    const measure = () => setWidth(node.clientWidth)
    const ro = new ResizeObserver(measure)
    ro.observe(node)
    measure()
    return () => ro.disconnect()
  }, [])
  const dense = notes.some(
    (n, i) => i > 0 && n.tick - notes[i - 1].tick < 1.5 && n.string === notes[i - 1].string,
  )
  // A narrow display starts on a complete beat group. Put the right edge
  // in a gap, so the next note never looks like a broken button.
  const fitDense = dense && notes.every((n) => n.fret < 10) && (width - 38) / ticks >= 26
  // Estimated attacks need not land on the grid. Avoid placing two
  // adjacent buttons on top of one another on a narrow screen.
  const sameStringGap = notes.map((note, i) => {
    const prev = notes.slice(0, i).findLast((n) => n.string === note.string)
    return prev ? note.tick - prev.tick : Infinity
  })
  const separation = Math.min(1, ...sameStringGap)
  const minStep = Math.max(
    estimates ? 26.5 / Math.max(0.25, separation) : 0,
    dense && !fitDense ? 31 : 14.75,
  )
  const scroll = (width - 38) / ticks < minStep
  let columns = Math.max(estimates ? 1 : 4, Math.floor(width / minStep))
  if (!dense && !estimates) {
    columns = columns >= 16 ? 16 : columns - (columns % 2)
    while (columns > 6 && notes.some((n) => n.tick === columns - 1)) columns -= 2
  }
  const step = scroll ? width / columns : (width - 38) / ticks
  const padding = scroll ? (estimates ? 19 : step * (dense ? 0.5 : 1)) : 19
  const w = scroll ? step * ticks + padding + (estimates ? 19 : 0) : width
  const at = (tick: number) => padding + step * tick
  const subdivision = dense ? 1 : 2
  const needle = at(Math.max(0, position))
  const active = notes.findLastIndex((n) => position >= n.tick - 0.001 && position < n.tick + n.length)
  useLayoutEffect(() => {
    const node = box.current!
    if (w <= width || (!playing && latest.current === position && position !== 0)) return
    const next = Math.max(0, needle - width * 0.36)
    if (
      playing ||
      needle < node.scrollLeft + 14 ||
      needle > node.scrollLeft + width - 22 ||
      position === 0
    )
      node.scrollLeft = next
    latest.current = position
  }, [playing, width, w, position, needle])

  const syncPan = () => {
    if (pan.current && box.current) pan.current.value = String(box.current.scrollLeft)
  }
  useLayoutEffect(syncPan, [width, w])

  return (
    <div className="tab" aria-label="Bass tablature">
      <div className="string-legend">
        {strings.map((s, i) => (
          <span key={s} className={'s' + i}>
            {s}
          </span>
        ))}
      </div>
      <div ref={box} onScroll={syncPan} className="tab-scroll" tabIndex={w > width ? 0 : -1}>
        <div className="tab-inner" style={{ width: w }}>
          {Array.from({ length: ticks / subdivision }, (_, i) => {
            const tick = start + i * subdivision
            const bar = tick % (meter * 4) === 0
            const sub = tick % 4
            const x = i * subdivision + (swing && sub === 2 ? 0.66 : 0)
            return (
              <span
                key={i}
                style={{ left: at(x) }}
                className={'grid-line' + (bar && i ? ' bar' : '') + (sub ? ' half' : '')}
              >
                <b>{sub ? ['', 'e', '&', 'a'][sub] : ((tick / 4) % meter) + 1}</b>
              </span>
            )
          })}
          {strings.map((s, i) => (
            <span key={s} className="string-line" style={{ '--string': i } as CSSProperties} />
          ))}
          {notes.map((n, i) => {
            if (n.length < 3) return null
            const next = notes[i + 1]
            const available = next?.string === n.string ? step * (next.tick - n.tick) - 19 : Infinity
            const span = Math.min(step * n.length, available)
            return (
              <span
                key={i}
                aria-hidden="true"
                className={`hold-line s${n.string}${active === i ? ' active' : ''}`}
                style={{ left: at(n.tick), '--string': n.string, width: span } as CSSProperties}
              />
            )
          })}
          {position >= 0 && <div className="needle" style={{ transform: `translateX(${needle}px)` }} />}
          {notes.map((n, i) => {
            const nearest = notes.reduce(
              (min, other, j) =>
                i !== j && other.string === n.string
                  ? Math.min(min, Math.abs(n.tick - other.tick) * step)
                  : min,
              Infinity,
            )
            const near = (scroll && padding < 17) || nearest < 39
            const tight = nearest < 30
            const current = active === i
            const label = `${strings[n.string]} string, ${n.fret ? 'fret ' + n.fret : 'open'}. ${midiName(n.midi)}. ${estimates ? 'Near beat ' + beatLabel(Math.round(n.tick + start), meter) : 'Beat ' + beatLabel(n.tick + start, meter)}${n.technique ? ' · ' + n.technique : ''}`
            return (
              <button
                key={i}
                className={[
                  'tab-note',
                  's' + n.string,
                  current ? 'active' : '',
                  current && playing ? 'hit' : '',
                  near ? 'compact' : '',
                  tight ? 'tight' : '',
                  grades?.[i]?.kind ?? '',
                ].join(' ')}
                style={
                  {
                    left: at(n.tick),
                    '--string': n.string,
                    width: tight ? nearest - 2 : undefined,
                  } as CSSProperties
                }
                aria-label={label}
                title={label}
                aria-current={current ? 'true' : undefined}
                aria-disabled={disabled}
                onClick={() => {
                  if (!disabled) pick(i)
                }}
              >
                {noteNames ? midiName(n.midi, false) : n.fret}
              </button>
            )
          })}
        </div>
      </div>
      {scroll && (
        <input
          type="range"
          className="tab-pan"
          ref={pan}
          min={0}
          max={Math.ceil(w - width)}
          defaultValue={0}
          disabled={playing}
          aria-label="Scroll tablature"
          style={{ '--thumb': (width / w) * 100 + '%' } as CSSProperties}
          onChange={(e) => {
            if (box.current) box.current.scrollLeft = +e.target.value
          }}
        />
      )}
    </div>
  )
}
