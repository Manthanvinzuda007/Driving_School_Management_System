export function RoadIllustration({ className = '' }) {
  return (
    <svg
      viewBox="0 0 360 180"
      fill="none"
      role="img"
      aria-label="Road journey diagram with milestone stops"
      className={className}
    >
      <rect x="0" y="0" width="360" height="180" rx="20" fill="#F7F8FA" />
      <path
        d="M28 140C92 140 100 54 176 54C252 54 256 126 332 126"
        stroke="#172B46"
        strokeWidth="28"
        strokeLinecap="round"
      />
      <path
        d="M28 140C92 140 100 54 176 54C252 54 256 126 332 126"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeDasharray="12 10"
        strokeLinecap="round"
        opacity="0.72"
      />

      <circle cx="52" cy="136" r="10" fill="#159D89" stroke="#FFFFFF" strokeWidth="3" />
      <circle cx="176" cy="54" r="11" fill="#E98B45" stroke="#172B46" strokeWidth="3" />
      <circle cx="308" cy="122" r="10" fill="#FFFFFF" stroke="#172B46" strokeWidth="3" />
    </svg>
  );
}
