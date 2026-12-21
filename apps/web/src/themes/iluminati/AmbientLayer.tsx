const RAYS_PATH =
  'M0 -140V-166M40 -134L48 -159M75 -120L90 -141M104 -100L125 -116M120 -75L141 -90M134 -40L159 -48M140 0H166M134 40L159 48M120 75L141 90M104 100L125 116M75 120L90 141M40 134L48 159M0 140V166M-40 134L-48 159M-75 120L-90 141M-104 100L-125 116M-120 75L-141 90M-134 40L-159 48M-140 0H-166M-134 -40L-159 -48M-120 -75L-141 -90M-104 -100L-125 -116M-75 -120L-90 -141M-40 -134L-48 -159';

const NIGHT_EYE_RAYS_PATH =
  'M-126 10H-150M126 10H150M-90 -44l-16 -16M90 -44l16 -16M-90 64l-16 16M90 64l16 16M0 -62V-82M0 82V102M-52 -70l-10 -16M52 -70l10 -16M-126 38h-18M126 38h18';

const MOTE_CLASSES = ['mote-1', 'mote-2', 'mote-3', 'mote-4', 'mote-5'] as const;

export function IluminatiAmbientLayer() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Eye medallion at top-left: pulsing rays and natural blink */}
        <g transform="translate(250 200)">
          <g className="ilum-rays">
            <path d={RAYS_PATH} stroke="var(--primary)" strokeWidth="2.4" strokeLinecap="round" />
          </g>
          <g className="ilum-blink">
            <ellipse rx="95" ry="53" fill="#f2f6e9" />
          </g>
        </g>

        {/* Capstone eye of the main pyramid */}
        <g transform="translate(560 632)">
          <g className="ilum-blink ilum-blink-2">
            <ellipse rx="23" ry="11" fill="#f6f9f0" />
          </g>
        </g>

        {/* Eye of the small pyramid along the lower edge */}
        <g transform="translate(960 768)">
          <g className="ilum-blink ilum-blink-3">
            <ellipse rx="9" ry="4.5" fill="#f2f6e9" />
          </g>
        </g>

        {/* Golden seal turning slowly at top-right */}
        <g transform="translate(1370 210)">
          <g className="ilum-seal">
            <circle r="44" stroke="var(--accent)" strokeWidth="2.4" strokeDasharray="4 6" opacity="0.8" />
            <circle r="30" stroke="var(--accent)" strokeWidth="1.8" strokeDasharray="2 5" opacity="0.5" />
            <path
              d="M0 -20L5 -5L20 0L5 5L0 20L-5 5L-20 0L-5 -5Z"
              fill="var(--accent)"
              opacity="0.7"
            />
          </g>
        </g>
      </svg>

      {/* Golden ink motes rising from the bottom edge */}
      {MOTE_CLASSES.map((className) => (
        <span key={className} className={`ambient-mote ${className}`} />
      ))}
    </div>
  );
}

export function IluminatiNightAmbientLayer() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Great Eye at top-right: pulsing rays and blinking capstone eye */}
        <g transform="translate(1370 210)">
          <g className="ilum-rays">
            <path d={NIGHT_EYE_RAYS_PATH} stroke="var(--primary)" strokeWidth="2.4" strokeLinecap="round" />
          </g>
          <g transform="translate(0 -72)">
            <g className="ilum-blink">
              <ellipse rx="15" ry="7" fill="#eafff2" />
            </g>
          </g>
        </g>

        {/* Capstone eye of the stepped pyramid at bottom-left */}
        <g transform="translate(240 549)">
          <g className="ilum-blink ilum-blink-2">
            <ellipse rx="23" ry="10" fill="#eafff2" />
          </g>
        </g>

        {/* Eye of the dollar-style orb at bottom-right */}
        <g transform="translate(1400 704)">
          <g className="ilum-blink ilum-blink-3">
            <ellipse rx="23" ry="10" fill="#10291e" />
          </g>
        </g>

        {/* Golden seal turning slowly in the free top-left sky */}
        <g transform="translate(250 200)">
          <g className="ilum-seal">
            <circle r="50" stroke="var(--accent)" strokeWidth="2.4" strokeDasharray="4 6" opacity="0.85" />
            <circle r="34" stroke="var(--accent)" strokeWidth="1.8" strokeDasharray="2 5" opacity="0.55" />
            <path
              d="M0 -22L5.5 -5.5L22 0L5.5 5.5L0 22L-5.5 5.5L-22 0L-5.5 -5.5Z"
              fill="var(--accent)"
              opacity="0.75"
            />
          </g>
        </g>
      </svg>

      {/* Emerald sparks rising from the bottom edge */}
      {MOTE_CLASSES.map((className) => (
        <span key={className} className={`ambient-mote ${className}`} />
      ))}
    </div>
  );
}
