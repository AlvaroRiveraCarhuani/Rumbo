const CROW_PATH =
  'M0 0 C -1.2 -1.8 -2.8 -2.2 -4.4 -2 L -3.2 -0.9 C -6.4 -2.2 -9.6 -1.8 -11.6 0.6 C -8.4 0.6 -7 1.7 -6 3.2 L -1.8 1.8 L 0 3.2 L 1.8 1.8 L 6 3.2 C 7 1.7 8.4 0.6 11.6 0.6 C 9.6 -1.8 6.4 -2.2 3.2 -0.9 L 4.4 -2 C 2.8 -2.2 1.2 -1.8 0 0 Z';

const PARTICLE_CLASSES = [
  'luna-p-1',
  'luna-p-2',
  'luna-p-3',
  'luna-p-4',
  'luna-p-5',
  'luna-p-6',
  'luna-p-7',
] as const;

export function NocheDeLunaAmbientLayer() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Veiled dawn sun halo at (448, 120) */}
        <g transform="translate(448 120)">
          <circle
            className="luna-halo luna-halo-day"
            r="50"
            stroke="#8b8f98"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeDasharray="2 7"
          />
        </g>

        {/* Water reflection ripples under the veiled sun */}
        <g transform="translate(448 248)">
          <ellipse className="luna-ripple" rx="34" ry="4" stroke="rgba(255, 255, 255, 0.85)" strokeWidth="1.1" />
          <ellipse className="luna-ripple luna-ripple-2" rx="20" ry="2.8" stroke="rgba(255, 255, 255, 0.85)" strokeWidth="1.1" />
          <ellipse className="luna-ripple luna-ripple-3" rx="9" ry="1.6" stroke="rgba(255, 255, 255, 0.85)" strokeWidth="1.1" />
        </g>

        {/* Soft dawn clouds drifting across the sun */}
        <g style={{ filter: 'blur(4.5px)' }}>
          <ellipse className="luna-cloud" cx="448" cy="132" rx="64" ry="10" fill="rgba(212, 215, 220, 0.92)" />
          <ellipse className="luna-cloud luna-cloud-3" cx="418" cy="152" rx="46" ry="8" fill="rgba(212, 215, 220, 0.92)" />
          <ellipse className="luna-cloud luna-cloud-2" cx="478" cy="112" rx="40" ry="6" fill="rgba(255, 255, 255, 0.5)" />
        </g>

        {/* Crow gliding across the veiled sun */}
        <g transform="translate(448 104)">
          <g className="luna-fly">
            <g className="luna-bird">
              <path d={CROW_PATH} fill="#474c55" />
            </g>
          </g>
        </g>

        {/* Low dawn mist bands over the water */}
        <g style={{ filter: 'blur(9px)' }}>
          <ellipse className="luna-mist" cx="160" cy="222" rx="170" ry="10" fill="rgba(255, 255, 255, 0.34)" opacity="0.8" />
          <ellipse className="luna-mist luna-mist-2" cx="480" cy="230" rx="180" ry="9" fill="rgba(255, 255, 255, 0.34)" opacity="0.7" />
          <ellipse className="luna-mist" cx="300" cy="318" rx="200" ry="12" fill="rgba(255, 255, 255, 0.34)" />
        </g>
      </svg>

      {/* Rising dawn mist wisps */}
      {PARTICLE_CLASSES.map((className) => (
        <span key={className} className={`luna-wisp ${className}`} />
      ))}
    </div>
  );
}

export function NocheDeLunaNightAmbientLayer() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Pale moon halo at (448, 120) */}
        <g transform="translate(448 120)">
          <circle
            className="luna-halo"
            r="58"
            stroke="#b9b3a2"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeDasharray="2 7"
          />
        </g>

        {/* Lunar reflection ripples on black water */}
        <g transform="translate(448 248)">
          <ellipse className="luna-ripple" rx="40" ry="4.4" stroke="rgba(217, 210, 189, 0.7)" strokeWidth="1.1" />
          <ellipse className="luna-ripple luna-ripple-2" rx="24" ry="3" stroke="rgba(217, 210, 189, 0.7)" strokeWidth="1.1" />
          <ellipse className="luna-ripple luna-ripple-3" rx="10" ry="1.8" stroke="rgba(217, 210, 189, 0.7)" strokeWidth="1.1" />
        </g>

        {/* Dark clouds drifting in front of the moon */}
        <g style={{ filter: 'blur(4.5px)' }}>
          <ellipse className="luna-cloud" cx="448" cy="132" rx="64" ry="10" fill="rgba(14, 17, 23, 0.94)" />
          <ellipse className="luna-cloud luna-cloud-3" cx="418" cy="152" rx="46" ry="8" fill="rgba(14, 17, 23, 0.94)" />
          <ellipse className="luna-cloud luna-cloud-2" cx="478" cy="112" rx="40" ry="6" fill="rgba(105, 111, 122, 0.28)" />
        </g>

        {/* Silhouette crow crossing in front of the moon */}
        <g transform="translate(448 104)">
          <g className="luna-fly">
            <g className="luna-bird">
              <path d={CROW_PATH} fill="#04060a" />
            </g>
          </g>
        </g>

        {/* Twinkling stars in the night sky */}
        <g fill="#d5d8dd">
          <circle className="luna-star" cx="72" cy="34" r="1.6" />
          <circle className="luna-star luna-star-2" cx="152" cy="58" r="1.3" />
          <circle className="luna-star luna-star-3" cx="574" cy="42" r="1.5" />
        </g>

        {/* Low mist bands gliding over the lake */}
        <g style={{ filter: 'blur(9px)' }}>
          <ellipse className="luna-mist" cx="160" cy="222" rx="170" ry="10" fill="rgba(120, 130, 145, 0.2)" opacity="0.8" />
          <ellipse className="luna-mist luna-mist-2" cx="480" cy="230" rx="180" ry="9" fill="rgba(120, 130, 145, 0.2)" opacity="0.7" />
          <ellipse className="luna-mist" cx="300" cy="318" rx="200" ry="12" fill="rgba(120, 130, 145, 0.2)" />
        </g>
      </svg>

      {/* Falling lunar ash motes */}
      {PARTICLE_CLASSES.map((className) => (
        <span key={className} className={`luna-ash ${className}`} />
      ))}
    </div>
  );
}
