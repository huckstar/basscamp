import { useId, type CSSProperties } from 'react'

const paper = '#fff9eb'
const coal = '#1b191a'
const red = '#ff5638'

export function Star({
  x,
  y,
  size,
  color = coal,
  tilt = 0,
}: {
  x: number
  y: number
  size: number
  color?: string
  tilt?: number
}) {
  return (
    <path
      transform={`translate(${x} ${y}) rotate(${tilt}) scale(${size / 40})`}
      fill={color}
      stroke="none"
      d="M0-25C2-8 5-3 21 0 5 2 3 6 0 25-3 6-5 3-21 0-5-3-3-6 0-25Z"
    />
  )
}

export function CatHead({ blink = false }: { blink?: boolean }) {
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill={coal} stroke={coal}>
      {/* Cheeks, tufts and ears */}
      <path
        strokeWidth="4"
        d="M-74 1Q-78-36-68-82Q-67-89-60-84Q-43-73-22-55Q-8-59 9-57L18-64 17-56 31-61 27-52Q35-51 43-47 61-65 79-73Q85-76 84-69 85-36 77-6 82 5 79 19L86 20 76 26 83 30 71 36Q54 62 10 62-43 62-64 37L-78 33-71 27-84 22-75 18Z"
      />
      <path
        d="M-65-38Q-65-60-61-70L-35-48Q-52-45-65-30L-59-41ZM52-40Q62-52 75-59L70-25 68-34 66-27Q60-35 52-40"
        stroke="none"
        fill="#ff967b"
      />
      <path
        d="M-42-5Q-27-26 2-8Q21-20 46-7C70 6 61 36 39 45Q31 58 8 58-12 58-21 46C-52 46-61 18-42-5"
        stroke="none"
        fill={paper}
      />
      <path d="M-12 12Q7 25 37 7C33 31 26 47 10 47Q-9 46-12 12Z" strokeWidth="3" />
      <path d="M-1 36Q11 23 27 33 14 55-1 36Z" fill={red} stroke="none" />
      <path
        d="M5 7C3 17-14 21-24 9M5 7Q15 26 35 9M-28 12Q-29 7-22 5M32 6Q38 5 40 10"
        fill="none"
        strokeWidth="3.1"
      />
      <path d="M-4 0Q5-4 15-1Q16 4 6 9Q0 7-4 0" strokeWidth="3" />
      {[-1, 1].map((s) => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M51 10Q71 5 101 13M53 17Q75 20 95 30M50 22Q68 27 80 38" strokeWidth="3.2" fill="none" />
          <g stroke="none">
            <circle cx="32" cy="0" r="1.5" />
            <circle cx="38" cy="2" r="1.4" />
            <circle cx="44" cy="5" r="1.3" />
          </g>
        </g>
      ))}
      {/* Sunglasses */}
      <g transform="rotate(1 1 -20)">
        <path
          d="M-76-35Q-72-39-57-38L-18-34Q-4-32 1-28 6-32 21-32L73-33Q82-33 82-29L81-22 75-18C71 0 64 7 46 7Q22 7 13-12 10-19 2-19-6-19-8-12-15 5-34 4-62 4-66-20L-75-25Z"
          fill={paper}
          strokeWidth="3"
        />
        <path
          d="M-59-29Q-40-31-15-25-15-3-35-3-54-2-59-29ZM17-24Q39-27 68-26 64 1 44 0 25-1 17-24Z"
          strokeWidth="2.8"
        />
        <g fill={paper} stroke="none" className={blink ? 'lens-gleam' : ''}>
          <path d="M-52-26L-47-26-35-9Q-43-8-44-12ZM-41-26L-38-25-28-12-30-10ZM25-22L31-23 45-5Q38-5 35-8ZM37-23L40-23 52-7 49-6Z" />
        </g>
      </g>
    </g>
  )
}

export function CatBadge({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="-99 -94 200 188" className={className} aria-hidden="true">
      <path d="M-57 105Q-56 31-4 28 51 36 57 105" fill={coal} />
      <g transform="translate(-2 6) rotate(-8)">
        <CatHead />
      </g>
    </svg>
  )
}

function Guitar() {
  return (
    <g stroke={coal} strokeWidth="4" fill={coal} strokeLinecap="round" strokeLinejoin="round">
      {/* Long-scale body, pickguard and chrome bridge */}
      <path
        d="M-97-12C-96-48-69-69-36-61-14-57-12-40 12-42 42-43 54-58 78-56 100-54 99-43 87-38 67-30 63-18 70-10L80 9C76 9 68 25 81 33 99 40 82 53 62 51 37 50 24 36 12 46-15 80-74 76-94 33Q-101 17-97-12Z"
        fill="#bb3d2b"
      />
      <path
        d="M-96-22C-90-57-63-73-34-64-11-57-12-45 12-47 42-48 54-64 79-61 98-60 101-50 87-43 67-35 63-23 70-15L79 4C72 10 65 21 78 27 99 36 83 47 63 45 38 41 23 31 10 43-15 73-74 65-92 26Q-103 5-96-22Z"
        fill={red}
      />
      <path d="M-87-24Q-76-59-41-56M72-54Q79-55 85-52" stroke={paper} strokeWidth="3" fill="none" />
      <path
        d="M-5-16Q-8-36 19-38 44-40 69-52C42-36 54-13 67 0Q57 12 64 21L76 34Q55 33 31 25C14 23 1 35-1 43-8 54-27 54-29 42-31 28-6 14-5-16Z"
        fill={paper}
        strokeWidth="2.6"
      />
      <rect x="-61" y="-19" width="25" height="37" rx="3" fill={paper} strokeWidth="3" />
      {[-11, -4, 3, 10].map((y) => (
        <rect key={y} x="-58" y={y - 2} width="9" height="4" rx="1" strokeWidth="1" />
      ))}
      <rect x="-23" y="-22" width="10" height="41" rx="3" strokeWidth="2" />
      <rect x="8" y="-22" width="12" height="42" rx="3" strokeWidth="2" />
      <path d="M27-18L214-12 215 12 27 17Z" fill="#eaaa54" strokeWidth="3.5" />
      {/* Headstock, four keys and four strings */}
      <path
        d="M209-12Q216-13 219-20L275-28Q282-29 285-24L295-18C301-11 292-4 281-5Q264-6 256 4 250 14 241 11L209 12Z"
        fill="#ffc570"
        strokeWidth="3.5"
      />
      {[224, 241, 258, 275].map((x, i) => (
        <g key={x} transform={`translate(${x} ${-22 - i * 2})`}>
          <path d="M0-9V1" />
          <path d="M-5-10Q-9-18-5-20Q-1-23 5-21 9-20 6-14L4-10Z" strokeWidth="2.4" fill={paper} />
          <circle cy="11" r="3.1" fill={paper} strokeWidth="2" />
        </g>
      ))}
      {[36, 44, 53, 63, 74, 87, 101, 117, 135, 156, 180, 207].map((x, i) => (
        <path key={x} d={`M${x} ${-17 + i * 0.53}v${33 - i * 0.91}`} strokeWidth={i === 11 ? 4 : 1.5} />
      ))}
      {[39, 69, 94, 126, 168].map((x) => (
        <circle key={x} cx={x} cy="0" r="2.1" stroke="none" />
      ))}
      {[-10, -3, 3, 10].map((y, i) => (
        <g key={y}>
          <path d={`M-51 ${y}H27`} stroke="#eee7d8" strokeWidth="1.4" />
          <path
            d={`M-40 ${y}H-28M27 ${y}L209 ${y * 0.7} ${224 + 17 * i} ${-11 - i * 2}`}
            strokeWidth="1.45"
            fill="none"
          />
        </g>
      ))}
      {[-18, 3, 24].map((x, i) => (
        <g transform={`translate(${x} ${44 - 3 * i})`} key={x}>
          <ellipse rx="6.2" ry="6.5" strokeWidth="1.5" />
          <circle cx="-1" cy="-2.5" r="5" fill={paper} strokeWidth="2" />
        </g>
      ))}
      <path d="M-82 26Q-67 45-43 48" strokeWidth="2" fill="none" />
    </g>
  )
}

function FrettingPaw() {
  return (
    <g stroke={coal} fill={paper} strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round">
      <path d="M119 23Q116 6 118-3C115-22 129-27 134-14Q141-27 149-15 159-24 164-13 178-16 177-2 175 24 158 31L144 40Q126 42 119 23Z" />
      <path
        d="M118 4Q121 12 127 8 133 6 134-14M133 0C135 14 148 13 149 0V-15M149-1C149 12 162 12 163 1L164-13M163 1Q170 12 176 1M131 18Q144 25 153 18"
        fill="none"
        strokeWidth="2.6"
      />
      <path d="M113 16Q119 12 128 26 136 34 148 33 157 31 157 39 157 48 142 48 124 48 114 32 106 21 113 16Z" />
    </g>
  )
}

function PluckingPaw() {
  return (
    <g stroke={coal} fill={paper} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <path d="M-45-37C-36-46-21-47-12-44L12-34Q22-28 15-20 31-9 21-1 18 2 12-1 14 12 2 10-3 20-13 15L-35 5Q-46 2-50-10Z" />
      <path d="M15-20L2-27M12-1L4-14-5-19M2 10L-7-4-16-8" strokeWidth="3" fill="none" />
      <path d="M-60-4C-64-26-50-47-39-47-28-48-29-40-35-35-47-21-44-11-45-3-46 6-58 7-60-4Z" />
    </g>
  )
}

function Quaver({
  x,
  y,
  angle = 0,
  size = 1,
  fill = coal,
}: {
  x: number
  y: number
  angle?: number
  size?: number
  fill?: string
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`} fill={fill}>
      <path d="M-2 3V-34H4Q6-28 19-24V-14Q10-17 5-21V3Z" />
      <ellipse transform="rotate(-19 -7 2)" cx="-7" cy="2" rx="12" ry="8" />
    </g>
  )
}

/** Artwork layers move independently. The beat clock controls their animation phase. */
export function Mascot({ playing = false, pulse = 0.55 }: { playing?: boolean; pulse?: number }) {
  const id = useId()
  return (
    <svg
      viewBox="0 0 478 310"
      className={'mascot' + (playing ? ' jamming' : '')}
      style={{ '--beat': pulse + 's' } as CSSProperties}
      aria-hidden="true"
      overflow="visible"
    >
      <defs>
        <pattern id={id} patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(15)">
          <circle cx="2" cy="2" r="1.1" fill="#252322" opacity=".38" />
        </pattern>
      </defs>
      <path
        d="M67 318L147 251 7 233 150 204 18 95 156 147 99-2 206 107 236-19 252 113 377-26 316 114 462 34 348 171 497 150 353 228 496 290 320 268 297 359Z"
        fill="var(--burst, #ffbb29)"
      />
      <path
        d="M-25 212 128 181 114 234ZM278 124 380-7 340 126ZM282 276 439 210 365 327H278Z"
        fill={`url(#${id})`}
      />
      <g className="riff-stars">
        <Star x={69} y={99} size={42} tilt={-10} color={paper} />
        <Star x={39} y={131} size={21} tilt={-6} />
        <Star x={310} y={53} size={25} tilt={7} />
        <Star x={395} y={218} size={40} tilt={7} />
        <Star x={425} y={244} size={19} tilt={4} color={paper} />
        <Star x={34} y={280} size={28} color={paper} tilt={15} />
        <Star x={364} y={116} size={15} color={paper} />
      </g>
      <g className="music-notes">
        <Quaver x={29} y={69} angle={-19} size={0.82} />
        <Quaver x={330} y={95} angle={12} size={0.61} fill={paper} />
        <Quaver x={365} y={284} angle={14} size={0.85} />
        <g transform="translate(368 35) rotate(17)">
          <path fill={coal} d="M-4 24V-10L32-20V16H26V-8L2-1 2 24Z" />
          <ellipse cx="-10" cy="24" rx="12" ry="8" transform="rotate(-23 -10 24)" fill={coal} />
          <ellipse cx="19" cy="16" rx="12" ry="8" transform="rotate(-23 19 16)" fill={coal} />
        </g>
      </g>
      {/* Tail and black silhouette */}
      <path
        d="M169 303C-17 319 91 164 43 178 28 182 39 205 20 207-3 209-6 159 28 152 112 133 47 289 166 270Z"
        fill={coal}
        className="cat-tail"
      />
      <path
        d="M79 232C69 178 93 154 148 153L193 143C269 152 235 241 280 196L320 215Q283 290 242 252L264 339H108Z"
        fill={coal}
      />
      <path d="M159 161C154 211 193 219 185 256L211 233 207 161" fill={paper} />
      <path d="M121 164Q142 145 157 154L214 246 198 257Z" stroke={coal} strokeWidth="3" fill="#f59254" />
      <path
        d="M117 165Q133 152 146 162L200 242"
        fill="none"
        stroke={paper}
        strokeWidth="2.3"
        strokeDasharray="4 5"
      />
      <g className="cat-head">
        <g transform="translate(191 113) rotate(-9) scale(1.08)">
          <CatHead blink />
        </g>
      </g>
      <g transform="translate(162 258) rotate(-26)">
        <g className="instrument">
          <Guitar />
          <FrettingPaw />
          <g className="cat-pluck">
            <path d="M23-91Q-19-123-48-102C-116-57-88-2-53-1L-38-37Q-61-47-29-61L-5-65" fill={coal} />
            <path
              d="M-55-13Q-89-35-43-81"
              fill="none"
              stroke={paper}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <PluckingPaw />
          </g>
        </g>
      </g>
      <g stroke={coal} strokeWidth="3.5" fill="none" strokeLinecap="round">
        <path d="M83 160Q70 169 68 185M71 152Q64 156 61 163M303 250Q317 248 331 228M327 245 334 238" />
        <path d="M291 91 303 82M294 103 310 102M92 59 82 44M99 54 95 32" />
      </g>
    </svg>
  )
}
