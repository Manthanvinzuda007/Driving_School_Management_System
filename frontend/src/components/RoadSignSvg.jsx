export function RoadSignSvg({ sign = 'stop', className = 'h-24 w-24' }) {
  if (sign === 'stop') {
    return (
      <svg viewBox="0 0 100 100" className={className} role="img" aria-label="STOP road sign">
        <polygon
          points="30,6 70,6 94,30 94,70 70,94 30,94 6,70 6,30"
          fill="#D64545"
          stroke="#172B46"
          strokeWidth="3"
        />
        <text x="50" y="56" textAnchor="middle" fill="#FFFFFF" fontSize="20" fontWeight="700">
          STOP
        </text>
      </svg>
    );
  }
  if (sign === 'no_entry') {
    return (
      <svg viewBox="0 0 100 100" className={className} role="img" aria-label="No entry road sign">
        <circle cx="50" cy="50" r="42" fill="#D64545" stroke="#172B46" strokeWidth="3" />
        <rect x="20" y="42" width="60" height="16" rx="3" fill="#FFFFFF" />
      </svg>
    );
  }
  if (sign === 'give_way') {
    return (
      <svg viewBox="0 0 100 100" className={className} role="img" aria-label="Give way road sign">
        <polygon
          points="10,16 90,16 50,86"
          fill="#FFFFFF"
          stroke="#D64545"
          strokeWidth="8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (sign === 'speed_40') {
    return (
      <svg
        viewBox="0 0 100 100"
        className={className}
        role="img"
        aria-label="Speed limit 40 road sign"
      >
        <circle cx="50" cy="50" r="40" fill="#FFFFFF" stroke="#D64545" strokeWidth="9" />
        <text x="50" y="60" textAnchor="middle" fill="#172B46" fontSize="30" fontWeight="700">
          40
        </text>
      </svg>
    );
  }
  if (
    sign === 'school_ahead' ||
    sign === 'slippery' ||
    sign === 'narrow_bridge' ||
    sign === 'hairpin_left'
  ) {
    return (
      <svg
        viewBox="0 0 100 100"
        className={className}
        role="img"
        aria-label="Warning triangle road sign"
      >
        <polygon
          points="50,12 90,84 10,84"
          fill="#FFFFFF"
          stroke="#D64545"
          strokeWidth="8"
          strokeLinejoin="round"
        />
        <path d="M50 38V58" stroke="#172B46" strokeWidth="6" strokeLinecap="round" />
        <circle cx="50" cy="70" r="4" fill="#172B46" />
      </svg>
    );
  }
  if (
    sign === 'u_turn_prohibited' ||
    sign === 'no_parking' ||
    sign === 'horn_prohibited' ||
    sign === 'no_overtaking'
  ) {
    return (
      <svg
        viewBox="0 0 100 100"
        className={className}
        role="img"
        aria-label="Prohibition road sign"
      >
        <circle cx="50" cy="50" r="40" fill="#FFFFFF" stroke="#D64545" strokeWidth="8" />
        <line
          x1="24"
          y1="24"
          x2="76"
          y2="76"
          stroke="#D64545"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M38 64V44C38 34 62 34 62 44V64"
          fill="none"
          stroke="#172B46"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label="Mandatory road sign">
      <circle cx="50" cy="50" r="40" fill="#172B46" />
      <path
        d="M50 28V70M50 28L34 44M50 28L66 44"
        stroke="#FFFFFF"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
