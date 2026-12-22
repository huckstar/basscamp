// Seven small illustrations for the chapter path. Keep the same ink, cream
// edge and high-contrast silhouette as the chapter mascot.
const ink = '#201c20',
  cream = '#fff9ed',
  orange = '#ff8051',
  yellow = '#ffda51',
  mint = '#84e4c0',
  purple = '#bfa2ff'
const art = [
  // Bass drum, rims and sticks
  <g transform="rotate(-10 24 24)">
    <rect x="6" y="18" width="36" height="19" rx="5" fill={orange} />
    <ellipse cx="24" cy="34" rx="18" ry="6.5" fill={cream} />
    <path d="M6 18v16q17 10 36 0V18" fill={orange} />
    <path d="m7 22 6 14 6-12 6 14 6-14 5 12 5-14" fill={yellow} />
    <ellipse cx="24" cy="19" rx="18" ry="6.5" fill={cream} />
    <path d="m11 4 11 15m15-14-9 14" strokeWidth="3.3" />
    <circle cx="11" cy="4" r="2.6" fill={yellow} />
    <circle cx="37" cy="5" r="2.5" fill={yellow} />
  </g>,
  // A walking pair of eighths
  <g transform="rotate(8 24 24)">
    <path d="M12 32V11l25-7v24h-3V13l-19 6v13z" fill={cream} />
    <ellipse cx="10" cy="34" rx="6.9" ry="5.4" transform="rotate(-20 10 34)" fill={cream} />
    <ellipse cx="31" cy="29" rx="7" ry="5.7" transform="rotate(-20 31 29)" fill={cream} />
    <path d="m22 8-2-4m21 12 4-2m-1 8 2 1m-20 17-2 4" strokeWidth="2.3" />
  </g>,
  // Electric bass
  <g transform="rotate(5 24 24)">
    <path
      d="M8 39Q-1 29 12 25C17 14 21 18 23 18Q16 23 26 26Q30 26 32 21Q37 28 26 32C24 43 15 47 8 39Z"
      fill={orange}
    />
    <path d="M15 28 34 9l4 4-19 19Z" fill={yellow} />
    <path d="M32 10 41 3l4 4-7 8Z" fill={cream} />
    <path d="M36 6 34 4m6-1-1-2m3 9 2 2m-6 2 2 2M10 31l6 6m-3-10 7 7" strokeWidth="2.4" />
    <path d="M10 9h7m-3.5-3.5v7m20 25h6m-3-3v6" />
  </g>,
  // Funky bolt
  <g transform="rotate(10 24 24)">
    <path d="m27 3-18 23h12l-5 18 24-27H27l7-14z" fill={yellow} strokeWidth="2.4" />
    <path d="M11 6v8m-4-4h8m22 24v7m-3.5-3.5h7M6 33l5-2m28-20 3-3" />
  </g>,
  // Foldback headphones
  <g transform="rotate(-12 24 24)">
    <path d="M5 29C-1 0 48-6 43 29l-5 2C42 3 6 5 10 31Z" fill={cream} />
    <path d="M6 21q-5 1-2 13 2 7 9 5l3-1-3-18Z" fill={purple} />
    <path d="M42 21q5 1 2 13-2 7-9 5l-3-1 3-18Z" fill={purple} />
    <rect x="10" y="18" width="7" height="23" rx="3" transform="rotate(-11 13 30)" fill={ink} />
    <rect x="31" y="18" width="7" height="23" rx="3" transform="rotate(11 35 30)" fill={ink} />
    <path d="M21 26v5m3-8v12m3-8v3" strokeWidth="2.2" />
  </g>,
  // Vinyl single
  <g>
    <circle cx="24" cy="24" r="19.5" fill={ink} />
    <circle cx="24" cy="24" r="9" fill={orange} />
    <circle cx="24" cy="24" r="2.5" fill={cream} />
    <path d="M9 24q1-11 13-15m13 27 3-4m-25-9 1-4" stroke={cream} strokeWidth="2.3" />
    <path d="m37 2 2.5 6 6.5 2.5-6 2.5-3 6-2.5-6L29 10l5.5-2Z" fill={yellow} />
  </g>,
  // Finish flag star
  <g transform="rotate(-10 24 24)">
    <path d="M24 3l6 13 14 2-10 10 3 14-13-7-13 7 3-14L4 18l14-2Z" strokeWidth="2.3" fill={yellow} />
    <path d="M19 22v3m10-3v3m-8 3q3 4 6 0M7 6l4 4m26 0 4-4" strokeWidth="2.6" />
  </g>,
]
export function DayArt({ day }: { day: number }) {
  return (
    <span
      className="day-art"
      style={{ background: [purple, orange, mint, '#ffb5c6', yellow, '#8bcffe', purple][day] }}
    >
      <svg
        aria-hidden="true"
        viewBox="-2 -2 52 52"
        stroke={ink}
        fill="none"
        strokeWidth="1.9"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {art[day]}
      </svg>
    </span>
  )
}
