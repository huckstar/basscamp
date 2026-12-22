import { useId } from 'react'
import type { Song } from '../music/course'
import { Star } from './Mascot'
import { ModernSleeve } from './ModernSleeves'

const black = '#1b191a',
  cream = '#fff8db',
  orange = '#ff593f',
  yellow = '#ffcf35'
export function Logo() {
  return (
    <span className="wordmark" aria-label="Basscamp">
      <svg aria-hidden="true" viewBox="0 0 60 50" fill={black}>
        <g stroke={black} strokeWidth="3.3" strokeLinecap="round">
          <path d="M7 13H24M2 22H18M6 31H24M12 40H26" />
        </g>
        <circle cx="34" cy="25" r="23" />
        <g stroke={cream} strokeWidth="2.3" strokeLinecap="round" fill="none">
          <path d="M16 24Q18 10 30 8M21 23Q23 14 30 13M52 26Q50 39 38 42M47 27Q46 35 38 37" />
        </g>
        <circle cx="34" cy="25" r="10" fill={yellow} />
        <circle cx="34" cy="25" r="3.1" />
      </svg>
      <span>Basscamp</span>
    </span>
  )
}
export function Fire({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 32" fill="none" aria-hidden="true" className={className}>
      <path
        d="M14 30C5 30-1 22 3 13Q4 11 7 9 7 13 10 14C7 8 13 6 13 1 21 5 20 12 21 13Q23 12 24 9C31 22 23 30 14 30Z"
        stroke={black}
        strokeWidth="2.25"
        strokeLinejoin="round"
        fill="#ff6941"
      />
      <path d="M14 28Q8 27 10 21C10 20 12 18 14 15 15 19 20 21 19 24Q18 28 14 28Z" fill="#ffdb53" />
    </svg>
  )
}
export function Bolt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 33" className={className} aria-hidden="true">
      <path
        d="M17 2 2 18Q1 20 4 20L11 20 8 30Q8 32 10 31L26 13Q27 11 24 11L17 11 19 3Q19 1 17 2Z"
        fill="#ffcf31"
        stroke={black}
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
    </svg>
  )
}
export function Metronome({ size = 20 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      strokeWidth="2.05"
      stroke="currentColor"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14.5 4 14 2.7h-4L4 21h16l-2.7-8.6M6 16h12M12 16l8-12M15.8 7.5l3.4 2.2" />
    </svg>
  )
}
export function GoalStar() {
  return (
    <svg
      className="goal-star"
      viewBox="0 0 118 106"
      stroke={black}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g transform="rotate(12 58 52)" strokeWidth="3.3">
        <path
          fill={black}
          d="M55 17Q60 6 65 18L75 38 98 40Q108 41 101 51L83 68 87 91Q87 101 79 96L57 83 35 93Q25 98 27 88L32 64 16 45Q10 37 22 37L45 37Z"
        />
        <path
          fill="#ffda44"
          d="M53 11Q58 0 63 12L73 32 96 34Q106 35 99 45L81 62 85 85Q85 95 77 90L55 77 33 87Q23 92 25 82L30 58 14 39Q8 31 20 31L43 31Z"
        />
        <path d="M58 14 51 28" stroke={cream} strokeWidth="4" />
        <ellipse cx="48" cy="46" rx="3.6" ry="8.5" fill={black} stroke="none" />
        <ellipse cx="65" cy="46" rx="3.6" ry="8.5" fill={black} stroke="none" />
        <path d="M42 56Q55 72 70 56" fill="none" />
      </g>
      <path d="M35 10 26 2M29 19 12 14M97 70l8 9M92 75l4 10" fill="none" strokeWidth="3" />
      <Star x={102} y={22} size={18} color={cream} />
      <Star x={12} y={73} size={16} />
    </svg>
  )
}

function Sleeve({ theme, id }: { theme: Song['theme']; id: string }) {
  switch (theme) {
    case 'crown':
      return (
        <>
          <rect width="100" height="100" fill="#24202a" />
          <circle cx="50" cy="48" r="42" fill="#ef513f" />
          <g transform="rotate(-10 50 50)" stroke={black} strokeWidth="3" strokeLinejoin="round">
            <path d="M22 69 16 33 34 45 50 16 66 45 86 33 76 69ZM22 73H76V81H22Z" fill="#ffce54" />
            {[15, 50, 86].map((x) => (
              <circle key={x} cx={x} cy={x === 50 ? 16 : 33} r="5" fill={cream} />
            ))}
            <path fill={orange} d="M49 40 56 51 49 62 42 51Z" />
            <path d="M29 53 34 63M71 53 66 63" />
          </g>
          <Star x={18} y={20} size={14} color={cream} />
          <Star x={83} y={78} size={18} color={cream} />
        </>
      )
    case 'stripes':
      return (
        <>
          <rect width="100" height="100" fill="#ef3f36" />
          <g transform="translate(50 50) rotate(-7)">
            {[67, 54, 41, 30, 22, 13].map((r, i) => (
              <path
                key={r}
                d={`M0 -${r}l${r} ${r} -${r} ${r} -${r} -${r}Z`}
                fill={i % 3 === 0 ? cream : i % 3 === 1 ? black : '#ef3f36'}
              />
            ))}
            <path fill={black} d="M-7 -11H9L-1 12H-7L2-6H-7Z" />
          </g>
        </>
      )
    case 'crossing':
      return (
        <>
          <rect width="100" height="100" fill="#92d7f3" />
          <circle cx="60" cy="29" r="13" fill="#fff1a5" />
          <path d="M0 41Q14 0 32 25L42 43H68Q94 6 100 25V80H0Z" fill="#40755a" />
          <path d="M0 47 100 44V100H0Z" fill="#b9ce83" />
          <path d="M43 44H61L120 100H-20Z" fill="#292533" />
          {Array.from({ length: 7 }, (_, i) => (
            <path key={i} d={`M${5 + i * 14} 87l${25 - i * 8} -24h6l${-21 + i * 8} 24Z`} fill={cream} />
          ))}
          {[20, 39, 58, 77].map((x, i) => (
            <g
              transform={`translate(${x} 44)`}
              key={x}
              stroke={i === 1 ? '#f1e7d4' : i === 3 ? '#4565a0' : black}
              strokeLinecap="round"
            >
              <circle cx="0" cy="0" r="4.2" fill={black} stroke="none" />
              <path d="M-1 7v12" strokeWidth="8" />
              <path d="M-7 15 0 9 6 16M-9 31 -1 18 7 32" strokeWidth="4" fill="none" />
            </g>
          ))}
        </>
      )
    case 'disco':
      return (
        <>
          <rect width="100" height="100" fill="#8067d4" />
          <circle cx="50" cy="50" r="44" fill="#bf96fb" />
          <g transform="rotate(16 50 50)">
            <circle cx="50" cy="50" r="33" fill={black} />
            <clipPath id={id}>
              <circle cx="50" cy="50" r="31" />
            </clipPath>
            <g clipPath={`url(#${id})`}>
              {Array.from({ length: 81 }, (_, i) => (
                <rect
                  key={i}
                  x={14 + (i % 9) * 8}
                  y={14 + Math.floor(i / 9) * 8}
                  width="7.3"
                  height="7.3"
                  fill={
                    ['#c5ebff', '#ffead6', '#977af3', '#413682', '#f5a6dd'][
                      Math.floor((Math.sin(i * 12.3) + 1) * 2.5)
                    ]
                  }
                />
              ))}
            </g>
          </g>
          <Star x={28} y={35} size={31} color="white" />
          <Star x={81} y={17} size={19} color="white" />
          <Star x={72} y={78} size={20} color="white" />
        </>
      )
    case 'cherry':
      return (
        <>
          <rect width="100" height="100" fill="#ffd6c2" />
          <path
            d="M0 0 38 46 12 36 33 55 0 77 43 74 51 100 61 82 98 94 84 73 100 62 81 56 100 18 67 35 64 0 48 38Z"
            fill="#fc9393"
          />
          <path d="M29 62Q43 48 57 17 61 43 75 60" stroke="#25222b" strokeWidth="5" fill="none" />
          <path d="M56 28Q85 2 95 18 83 36 56 28" fill="#31774e" stroke={black} strokeWidth="3" />
          {[30, 70].map((x, i) => (
            <g transform={`translate(${x} ${i ? 61 : 70})`} key={x}>
              <circle r="20" fill="#ef342e" stroke={black} strokeWidth="4" />
              <path
                d="M-12 0Q-11-10-4-10"
                stroke={cream}
                strokeWidth="5"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          ))}
        </>
      )
    case 'money':
      return (
        <>
          <rect width="100" height="100" fill={black} />
          {['#ff5348', '#ff9434', '#ffd24a', '#96d980', '#65bef0', '#b596f1'].map((c, i) => (
            <path
              key={c}
              d={`M-5 ${68 + i * 4} 52 ${24 + i * 7} 110 ${40 + i * 8}`}
              fill="none"
              stroke={c}
              strokeWidth="8"
            />
          ))}
          <circle cx="51" cy="51" r="27" fill={black} stroke={cream} strokeWidth="2.5" />
          <text x="51" y="68" fontSize="49" fontWeight="900" fill={cream} textAnchor="middle">
            $
          </text>
        </>
      )
    case 'sun':
      return (
        <>
          <rect width="100" height="100" fill="#fd9180" />
          {Array.from({ length: 18 }, (_, i) => (
            <path
              key={i}
              d="M46 42Q20 23 39-28H63Q31 5 55 36"
              fill={i % 2 ? '#e33e71' : yellow}
              transform={`rotate(${i * 20} 50 50)`}
            />
          ))}
          <circle cx="50" cy="50" r="28" fill={yellow} stroke={black} strokeWidth="4" />
          <path fill={black} d="M27 40H73A11 12 0 0 1 50 40 11 12 0 0 1 27 40Z" />
          <path d="M36 55Q50 75 65 55" stroke={black} strokeWidth="4" fill="none" />
        </>
      )
    case 'horn':
      return (
        <>
          <rect width="100" height="100" fill="#ea5c3c" />
          <circle cx="50" cy="50" r="41" fill={black} />
          <g transform="rotate(-25 50 50)" fill={yellow} stroke={yellow} strokeWidth="5">
            <path d="M10 50H60L83 32V68L60 54H10ZM35 36V55M45 36V55M55 36V55" />
            <rect x="26" y="51" width="37" height="14" rx="6" fill="none" />
          </g>
          <Star x={20} y={25} size={18} color={cream} />
          <Star x={74} y={80} size={18} color={cream} />
        </>
      )
    case 'planet':
      return (
        <>
          <rect width="100" height="100" fill="#342847" />
          <circle cx="50" cy="50" r="30" fill="#bf95fd" />
          <path d="M37 23Q21 51 63 77 30 87 21 59 12 36 37 23" fill="#7465e0" />
          <path d="M22 50C-50 121 148 5 79 39" fill="none" stroke={yellow} strokeWidth="6" />
          <Star x={16} y={28} size={18} color={cream} />
          <Star x={78} y={83} size={17} color={cream} />
        </>
      )
    case 'pepper':
      return (
        <>
          <rect width="100" height="100" fill="#ffc35a" />
          <path
            d="M3 23 49 36 36 6 59 28 86 5 81 35 100 46 86 59 100 80 71 75 49 98 33 77 0 85 26 51Z"
            fill={cream}
          />
          <path
            d="M11 77Q50 66 52 36C55 12 89 27 79 49Q62 87 11 77Z"
            fill="#ff463b"
            stroke={black}
            strokeWidth="4"
          />
          <path d="M69 32Q64 8 86 17" stroke={black} strokeWidth="7" fill="none" />
        </>
      )
    case 'wave':
      return (
        <>
          <rect width="100" height="100" fill="#103638" />
          {Array.from({ length: 12 }, (_, i) => (
            <path
              key={i}
              d={`M-8 ${6 + i * 9}Q23 ${-31 + i * 11} 48 ${10 + i * 8}T110 ${4 + i * 8}`}
              fill="none"
              stroke={i % 2 ? '#58cead' : '#ffd97a'}
              strokeWidth="3"
            />
          ))}
          <circle cx="50" cy="47" r="18" fill="#ff754e" />
        </>
      )
    case 'bolt':
      return (
        <>
          <rect width="100" height="100" fill={black} />
          {['#7352c0', '#bc70f6', '#faa2f3'].map((c, i) => (
            <path
              key={c}
              transform={`translate(${i * 10 - 12} 0)`}
              d="M54 0 18 59H43L28 100 83 36H56L78 0Z"
              stroke={black}
              strokeWidth="2"
              fill={c}
            />
          ))}
        </>
      )
    default:
      return <ModernSleeve theme={theme} />
  }
}
export function Cover({ song }: { song: Song }) {
  const id = useId()
  return (
    <svg viewBox="0 0 100 100" className="cover" aria-hidden="true">
      <Sleeve theme={song.theme} id={id} />
      <pattern id={id + 'dot'} width="2.6" height="2.6" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r=".8" fill={black} opacity=".22" />
      </pattern>
      <rect width="100" height="100" fill={`url(#${id}dot)`} />
    </svg>
  )
}
