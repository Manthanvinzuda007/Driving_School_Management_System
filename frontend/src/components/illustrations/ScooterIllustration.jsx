export function ScooterIllustration({ className = '' }) {
  return (
    <svg
      viewBox="0 0 360 220"
      fill="none"
      role="img"
      aria-label="FirstGear training scooter parked cleanly on the road"
      className={className}
    >
      <rect x="0" y="0" width="360" height="220" rx="20" fill="#F7F8FA" />

      <rect x="18" y="170" width="324" height="38" rx="14" fill="#172B46" />
      <path
        d="M38 190H322"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeDasharray="14 12"
        strokeLinecap="round"
        opacity="0.72"
      />

      <ellipse cx="182" cy="170" rx="98" ry="4" fill="#172B46" opacity="0.24" />

      <circle cx="116" cy="148" r="22" fill="#172B46" />
      <circle cx="116" cy="148" r="10.5" fill="#FFFFFF" />
      <circle cx="116" cy="148" r="4" fill="#159D89" />

      <circle cx="248" cy="148" r="22" fill="#172B46" />
      <circle cx="248" cy="148" r="10.5" fill="#FFFFFF" />
      <circle cx="248" cy="148" r="4" fill="#159D89" />

      <path
        d="M100 124C100 112 112 106 128 106H180L198 136H224L214 70H236L250 128C258 131 266 138 266 146H136C116 146 100 136 100 124Z"
        fill="#FFFFFF"
        stroke="#172B46"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M114 106H174L168 92H122C116 92 114 98 114 106Z" fill="#172B46" />
      <path d="M102 124H184" stroke="#159D89" strokeWidth="5" />
      <path
        d="M214 70L204 58H188"
        stroke="#172B46"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="222" cy="62" r="8" fill="#E98B45" stroke="#172B46" strokeWidth="2.5" />

      <g transform="translate(88, 88)">
        <rect
          x="0"
          y="0"
          width="22"
          height="22"
          rx="4"
          fill="#FFFFFF"
          stroke="#172B46"
          strokeWidth="2"
        />
        <path
          d="M8 5V16H15"
          stroke="#D64545"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
