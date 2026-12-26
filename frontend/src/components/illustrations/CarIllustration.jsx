export function CarIllustration({ className = '' }) {
  return (
    <svg
      viewBox="0 0 520 300"
      fill="none"
      role="img"
      aria-label="FirstGear dual-control training car parked cleanly on the road"
      className={className}
    >
      <rect x="0" y="0" width="520" height="300" rx="24" fill="#F7F8FA" />

      <g opacity="0.16">
        <rect x="44" y="88" width="54" height="126" rx="6" fill="#172B46" />
        <rect x="112" y="114" width="42" height="100" rx="6" fill="#172B46" />
        <rect x="396" y="102" width="52" height="112" rx="6" fill="#172B46" />
        <rect x="458" y="128" width="30" height="86" rx="6" fill="#172B46" />
      </g>

      <rect x="18" y="214" width="484" height="54" rx="16" fill="#172B46" />
      <path
        d="M42 243H478"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeDasharray="18 14"
        strokeLinecap="round"
        opacity="0.72"
      />

      <ellipse cx="268" cy="214" rx="162" ry="5" fill="#172B46" opacity="0.26" />

      <path
        d="M112 164C112 148 124 136 140 134L182 128L216 88C224 79 236 74 249 74H318C331 74 344 80 352 91L380 128L404 134C416 137 424 148 424 160V176C424 182 419 187 413 187H124C117 187 112 182 112 175V164Z"
        fill="#FFFFFF"
        stroke="#172B46"
        strokeWidth="3"
      />

      <path d="M196 128L224 94C229 88 237 85 245 85H274V128H196Z" fill="#172B46" opacity="0.92" />
      <path d="M284 85H316C325 85 334 89 340 96L366 128H284V85Z" fill="#172B46" opacity="0.92" />

      <path d="M114 156H422" stroke="#159D89" strokeWidth="6" />
      <rect x="116" y="144" width="14" height="10" rx="3" fill="#D64545" />
      <rect x="406" y="144" width="14" height="10" rx="3" fill="#E98B45" />

      <rect x="275" y="138" width="16" height="4" rx="2" fill="#172B46" />
      <rect x="218" y="138" width="16" height="4" rx="2" fill="#172B46" />

      <g transform="translate(248, 56)">
        <rect
          x="0"
          y="0"
          width="58"
          height="18"
          rx="5"
          fill="#E98B45"
          stroke="#172B46"
          strokeWidth="2.5"
        />
        <path d="M14 9H44" stroke="#172B46" strokeWidth="2.5" strokeLinecap="round" />
      </g>

      <g transform="translate(152, 162)">
        <rect
          x="-11"
          y="-11"
          width="22"
          height="22"
          rx="4"
          fill="#FFFFFF"
          stroke="#172B46"
          strokeWidth="2"
        />
        <path
          d="M-3 -6V5H4"
          stroke="#D64545"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      <circle cx="176" cy="187" r="27" fill="#172B46" />
      <circle cx="176" cy="187" r="13.5" fill="#FFFFFF" />
      <circle cx="176" cy="187" r="5" fill="#159D89" />

      <circle cx="358" cy="187" r="27" fill="#172B46" />
      <circle cx="358" cy="187" r="13.5" fill="#FFFFFF" />
      <circle cx="358" cy="187" r="5" fill="#159D89" />

      <g transform="translate(454, 152)">
        <rect x="7" y="18" width="6" height="44" fill="#172B46" />
        <circle cx="10" cy="12" r="14" fill="#159D89" stroke="#172B46" strokeWidth="2.5" />
        <path
          d="M4 12L8.5 16.5L16.5 8"
          stroke="#172B46"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
