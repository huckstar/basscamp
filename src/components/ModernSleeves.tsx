import type { Song } from '../music/course'

const ink = '#1b1827',
  paper = '#fff7dc',
  gold = '#ffda59',
  pink = '#ff92bf',
  coral = '#ff604b',
  mint = '#66e0bb'
const sparkle = (x: number, y: number, scale = 1, color = paper) => (
  <path
    transform={`translate(${x} ${y}) scale(${scale})`}
    fill={color}
    stroke="none"
    d="M0-13Q1-1 10 0Q1 1 0 13Q-1 1-10 0Q-1-1 0-13"
  />
)

// Small, hand-drawn record sleeves, legible at cover-button size.
export function ModernSleeve({ theme }: { theme: Song['theme'] }) {
  switch (theme) {
    case 'tower':
      return (
        <>
          <rect width="100" height="100" fill={pink} />
          <circle cx="72" cy="27" r="18" fill={paper} />
          <path d="M0 67 78 46V100H0Z" fill="#fb3d79" />
          <g stroke={ink} strokeWidth="3.4" strokeLinejoin="round">
            <path d="M12 103V29L51 12V103Z" fill={ink} />
            <path d="M51 12 83 30V103H51Z" fill={paper} />
            <path d="M24 24V11M17 15 32 8M67 35v61" fill="none" />
            {[0, 1, 2, 3].map((i) => (
              <g key={i} transform={`translate(0 ${i * 17})`}>
                <path d="M19 34 43 25V35L19 44Z" stroke="none" fill={i === 1 ? gold : pink} />
                <path d="M52 34 82 48M52 42 82 56" />
              </g>
            ))}
          </g>
        </>
      )
    case 'fangs':
      return (
        <>
          <rect width="100" height="100" fill="#673ab2" />
          <circle cx="50" cy="49" r="42" fill="#d4aafa" />
          <path
            d="M5 48Q27 11 50 27Q73 11 95 48Q51 111 5 48Z"
            fill="#ed4057"
            stroke={ink}
            strokeWidth="3"
          />
          <path d="M6 47Q26 35 50 42Q74 35 94 47Q52 88 6 47Z" fill={ink} />
          <path
            d="M20 43 40 44 32 74ZM60 44 80 43 68 74Z"
            fill={paper}
            stroke={ink}
            strokeWidth="2.7"
            strokeLinejoin="round"
          />
          {sparkle(79, 21)}
          {sparkle(15, 77, 0.8)}
        </>
      )
    case 'door':
      return (
        <>
          <rect width="100" height="100" fill="#142654" />
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M${10 + i * 8} 100V${6 + i * 8}H${90 - i * 8}V100`}
              stroke={['#495dce', '#4c9bed', '#62dbf8'][i]}
              strokeWidth="4"
              fill="none"
            />
          ))}
          <path d="M34 31H66V78H34Z" fill="#defbea" />
          <path d="M34 77H66L103 101H-3Z" fill="#68e2ff" />
          <path d="M34 31 56 40V88L34 78Z" fill="#263b9a" stroke={ink} strokeWidth="3" />
          <circle cx="49" cy="62" r="2.6" fill={gold} />
          {sparkle(79, 28, 1.05)}
          {sparkle(20, 68, 0.8)}
        </>
      )
    case 'cup':
      return (
        <>
          <rect width="100" height="100" fill="#99e3d3" />
          <circle cx="48" cy="52" r="42" fill={gold} />
          <ellipse cx="49" cy="81" rx="36" ry="9" fill={ink} />
          <g transform="rotate(-9 48 55)" stroke={ink} strokeWidth="3.3" strokeLinejoin="round">
            <path d="M66 46C97 31 97 69 67 70L67 61C84 61 85 44 67 54Z" fill={paper} />
            <path d="M14 41Q17 83 46 82Q73 82 77 41Z" fill={paper} />
            <ellipse cx="45.5" cy="41" rx="31.5" ry="11.5" fill="#783e25" />
            <path
              d="M27 43Q31 36 48 36M38 61Q33 50 47 55Q62 49 55 62L46 71Z"
              stroke={paper}
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M38 60C30 51 40 48 46 55C54 48 62 53 54 61L46 68Z"
              fill={coral}
              stroke="none"
            />
          </g>
          <path
            d="M34 26Q26 20 35 13M48 24C39 16 56 12 48 4"
            stroke={ink}
            fill="none"
            strokeLinecap="round"
            strokeWidth="4"
          />
          {sparkle(79, 22, 0.86)}
        </>
      )
    case 'jukebox':
      return (
        <>
          <rect width="100" height="100" fill="#144643" />
          <g stroke={ink} strokeWidth="3.2" strokeLinejoin="round">
            <path d="M13 91V44A37 37 0 0 1 87 44V91Z" fill={gold} />
            <path d="M23 90V44A27 27 0 0 1 77 44V90Z" fill={coral} />
            <path d="M32 42A18 18 0 0 1 68 42Z" fill={ink} />
            <path d="M13 45H87V57H13Z" fill={paper} />
            <path d="M19 57V89M81 57V89M42 60V88M50 60V88M58 60V88M24 51H75M50 7V22" />
            <rect x="8" y="85" width="84" height="8" rx="3" fill={mint} />
          </g>
          {sparkle(50, 35, 0.7, gold)}
          {sparkle(15, 18)}
          {sparkle(88, 31, 0.7)}
        </>
      )
    case 'ring':
      return (
        <>
          <rect width="100" height="100" fill="#b33250" />
          <path
            fill="#ff8264"
            d="M0 0H42L50 32 73 0H100V28L69 46 100 51V93L66 66 67 100H29L39 66 0 92V51L29 44 0 25Z"
          />
          <g transform="rotate(18 50 52)">
            <circle cx="50" cy="61" r="24" stroke={ink} strokeWidth="15" fill="none" />
            <circle cx="50" cy="61" r="24" stroke={gold} strokeWidth="8" fill="none" />
            <path
              d="M27 25 37 12H63L73 25 50 45Z"
              fill="#a4f8e7"
              stroke={ink}
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            <path
              d="M27 25H73M44 12 39 25 50 45 61 25 55 12"
              stroke={ink}
              strokeWidth="2.4"
              fill="none"
            />
          </g>
          {sparkle(18, 31, 1.1)}
          {sparkle(79, 71, 0.87)}
        </>
      )
    case 'boots':
      return (
        <>
          <rect width="100" height="100" fill="#ff424c" />
          <path d="M-4 76 77-5H106V18L19 105H-4Z" fill={paper} />
          <g transform="rotate(10 50 50)" stroke={ink} strokeWidth="3.5" strokeLinejoin="round">
            <path d="M20 16H54L57 50Q60 58 80 61Q94 63 89 78H17L21 55Z" fill={ink} />
            <path d="M16 74H90V84H49L38 79V84H16Z" fill={gold} />
            <path d="M38 29H54M39 39H55M41 49H57M48 59 59 55" stroke={paper} />
          </g>
          {sparkle(76, 24, 1.4, gold)}
        </>
      )
    case 'maze':
      return (
        <>
          <rect width="100" height="100" fill="#211552" />
          {['#5e3fc4', pink, gold, coral, '#502ca8', '#15132a'].map((color, i) => (
            <path
              key={color}
              d={`M-15 ${-12 + i * 12} Q16 ${36 + i * 12} 46 ${10 + i * 12} T115 ${6 + i * 12} V112H-15Z`}
              fill={color}
            />
          ))}
          <g transform="rotate(-15 50 50)" stroke={ink} strokeWidth="3.6">
            <path d="M9 50Q50 6 91 50Q50 94 9 50Z" fill={paper} />
            <circle cx="50" cy="50" r="17" fill={mint} />
            <circle cx="50" cy="50" r="8" fill={ink} />
          </g>
          {sparkle(57, 42, 0.57)}
          {sparkle(81, 81, 1.15)}
        </>
      )
    case 'mirror':
      return (
        <>
          <rect width="100" height="100" fill="#204da3" />
          <g transform="rotate(-14 50 50)" stroke={ink} strokeWidth="2.6" fill="none">
            <circle cx="50" cy="50" r="35" fill="#89def8" />
            <path d="M15 50H85M50 15V85M24 26Q50 38 76 26M18 65Q50 77 82 65M17 39Q50 49 83 39M23 74Q50 88 77 74" />
            <ellipse cx="50" cy="50" rx="19" ry="35" />
            <path d="M32 43 49 46V58L30 56Z" fill={gold} />
            <path d="M50 32 66 30 69 44 50 46Z" fill={paper} />
          </g>
          {sparkle(18, 22, 1.24, gold)}
          {sparkle(81, 68, 1.3)}
          {sparkle(27, 77, 0.68)}
          {sparkle(72, 16, 0.76)}
        </>
      )
    case 'bulb':
      return (
        <>
          <rect width="100" height="100" fill="#163e39" />
          <g stroke={ink} strokeWidth="3.5" strokeLinejoin="round">
            <circle cx="50" cy="49" r="41" fill={mint} />
            <path d="M40 70Q39 62 30 54A28 28 0 1 1 70 54Q61 62 60 70Z" fill={gold} />
            <path d="M38 68H62V84L50 90 38 84Z" fill={paper} />
            <path d="M38 76H62M39 83H60" />
            <path d="M55 21 34 47H47L43 64 66 37H52Z" fill={coral} />
          </g>
          {sparkle(14, 33, 0.87)}
          {sparkle(78, 69, 0.96)}
        </>
      )
    case 'heart':
      return (
        <>
          <rect width="100" height="100" fill="#713184" />
          <circle cx="50" cy="50" r="44" fill={pink} />
          <path
            d="M50 88 14 52C-6 28 24 1 50 27C76 1 106 28 86 52Z"
            fill="#f03f40"
            stroke={ink}
            strokeWidth="4"
          />
          <path
            d="M10 49H32L39 37 47 63 56 32 63 49H90"
            stroke={paper}
            fill="none"
            strokeLinejoin="round"
            strokeWidth="5"
          />
          {sparkle(24, 25, 1.1)}
          {sparkle(81, 71, 0.9, gold)}
        </>
      )
    case 'city':
      return (
        <>
          <rect width="100" height="100" fill="#2b2860" />
          <circle cx="51" cy="48" r="38" fill={gold} />
          <path d="M10 45H90M10 53H90M10 62H90M10 71H90" stroke={coral} strokeWidth="5" />
          <path
            d="M0 57H13V42H25V66H37V27H43V16H47V27H53V74H60V51H73V33H89V64H100V100H0Z"
            fill={ink}
          />
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M16 ${50 + i * 8}h6M40 ${37 + i * 8}h10M76 ${42 + i * 8}h10M63 ${63 + i * 8}h7`}
              stroke={mint}
              strokeWidth="3"
            />
          ))}
          {sparkle(18, 16, 0.79)}
          {sparkle(77, 19, 1.17)}
        </>
      )
    default:
      return null
  }
}
