const PETAL_CLASSES = [
  'sakura-p-1',
  'sakura-p-2',
  'sakura-p-3',
  'sakura-p-4',
  'sakura-p-5',
  'sakura-p-6',
  'sakura-p-7',
  'sakura-p-8',
] as const;

function PaperLanterns({
  body,
  cap,
  stringColor,
  glow,
}: {
  readonly body: string;
  readonly cap: string;
  readonly stringColor: string;
  readonly glow: string;
}) {
  return (
    <>
      <g transform="translate(120 77.6)">
        <g className="sakura-lantern">
          <path d="M0 0V13.6" stroke={stringColor} strokeWidth="1" opacity="0.7" />
          <ellipse className="sakura-lantern-glow" cx="0" cy="22.4" rx="16" ry="16" fill={glow} style={{ filter: 'blur(5px)' }} />
          <ellipse cx="0" cy="22.4" rx="9" ry="11" fill={body} stroke={cap} strokeWidth="1" />
          <path d="M-7 19.4h14M-8.6 22.4h17.2M-7 25.4h14" stroke={cap} strokeWidth="0.8" opacity="0.45" />
          <rect x="-5.4" y="9.6" width="10.8" height="2.6" rx="1" fill={cap} />
          <rect x="-5.4" y="32.2" width="10.8" height="2.6" rx="1" fill={cap} />
        </g>
      </g>
      <g transform="translate(172 89) scale(0.9)">
        <g className="sakura-lantern sakura-lantern-2">
          <path d="M0 0V13.6" stroke={stringColor} strokeWidth="1" opacity="0.7" />
          <ellipse className="sakura-lantern-glow" cx="0" cy="22.4" rx="16" ry="16" fill={glow} style={{ filter: 'blur(5px)' }} />
          <ellipse cx="0" cy="22.4" rx="9" ry="11" fill={body} stroke={cap} strokeWidth="1" />
          <path d="M-7 19.4h14M-8.6 22.4h17.2M-7 25.4h14" stroke={cap} strokeWidth="0.8" opacity="0.45" />
          <rect x="-5.4" y="9.6" width="10.8" height="2.6" rx="1" fill={cap} />
          <rect x="-5.4" y="32.2" width="10.8" height="2.6" rx="1" fill={cap} />
        </g>
      </g>
    </>
  );
}

export function SakuraMedianocheAmbientLayer() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <filter id="sakuraDayGlow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Pale spring sun halo at (448, 120) */}
        <g transform="translate(448 120)">
          <circle
            className="sakura-halo sakura-halo-day"
            r="53"
            stroke="#b2739a"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeDasharray="2 7"
          />
        </g>

        {/* Pastel dawn clouds */}
        <g style={{ filter: 'blur(4px)' }}>
          <ellipse className="sakura-cloud" cx="448" cy="132" rx="64" ry="10" fill="rgba(250, 231, 241, 0.9)" />
          <ellipse className="sakura-cloud sakura-cloud-3" cx="418" cy="152" rx="46" ry="8" fill="rgba(250, 231, 241, 0.9)" />
          <ellipse className="sakura-cloud sakura-cloud-2" cx="478" cy="112" rx="40" ry="6" fill="rgba(255, 255, 255, 0.6)" />
        </g>

        {/* Subtle neon signs */}
        <rect
          className="sakura-neon sakura-neon-1"
          x="28"
          y="239.4"
          width="13.6"
          height="34.4"
          rx="2.4"
          stroke="#c9688f"
          strokeWidth="2"
          filter="url(#sakuraDayGlow)"
        />
        <rect
          className="sakura-neon sakura-neon-2"
          x="578.4"
          y="236.8"
          width="48"
          height="12"
          rx="2.8"
          stroke="#2f8aa1"
          strokeWidth="2"
          filter="url(#sakuraDayGlow)"
        />

        {/* Swaying paper lanterns on the sakura branch */}
        <PaperLanterns
          body="#ffc0d8"
          cap="#7a4a68"
          stringColor="#b98aa8"
          glow="rgba(255, 214, 232, 0.75)"
        />

        {/* Blinking rooftop cat eyes */}
        <g fill="#f2c94c" style={{ filter: 'drop-shadow(0 0 1.5px #f2c94c)' }}>
          <ellipse className="sakura-eye" cx="178.4" cy="261.6" rx="1.5" ry="1.9" />
          <ellipse className="sakura-eye" cx="183.6" cy="261.6" rx="1.5" ry="1.9" />
        </g>
      </svg>

      {/* Rising spring sakura petals */}
      {PETAL_CLASSES.map((className) => (
        <span key={className} className={`sakura-petal-rise ${className}`} />
      ))}
    </div>
  );
}

export function SakuraMedianocheNightAmbientLayer() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <filter id="sakuraNightGlow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Crimson moon halo at (448, 120) */}
        <g transform="translate(448 120)">
          <circle
            className="sakura-halo"
            r="60"
            stroke="#ff9cc8"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeDasharray="2 7"
          />
        </g>

        {/* Midnight indigo clouds */}
        <g style={{ filter: 'blur(4px)' }}>
          <ellipse className="sakura-cloud" cx="448" cy="132" rx="64" ry="10" fill="rgba(14, 10, 26, 0.94)" />
          <ellipse className="sakura-cloud sakura-cloud-3" cx="418" cy="152" rx="46" ry="8" fill="rgba(14, 10, 26, 0.94)" />
          <ellipse className="sakura-cloud sakura-cloud-2" cx="478" cy="112" rx="40" ry="6" fill="rgba(110, 85, 150, 0.28)" />
        </g>

        {/* Pulsing neon signs */}
        <rect
          className="sakura-neon sakura-neon-1"
          x="28"
          y="239.4"
          width="13.6"
          height="34.4"
          rx="2.4"
          stroke="#ff7eb6"
          strokeWidth="2"
          filter="url(#sakuraNightGlow)"
        />
        <rect
          className="sakura-neon sakura-neon-2"
          x="578.4"
          y="236.8"
          width="48"
          height="12"
          rx="2.8"
          stroke="#7de3ff"
          strokeWidth="2"
          filter="url(#sakuraNightGlow)"
        />

        {/* Glowing paper lanterns swaying on the sakura branch */}
        <PaperLanterns
          body="#ff9cc8"
          cap="#24152f"
          stringColor="#ffd0e4"
          glow="rgba(255, 126, 182, 0.5)"
        />

        {/* Blinking rooftop cat eyes */}
        <g fill="#ffe27a" style={{ filter: 'drop-shadow(0 0 1.5px #ffe27a)' }}>
          <ellipse className="sakura-eye" cx="178.4" cy="261.6" rx="1.5" ry="1.9" />
          <ellipse className="sakura-eye" cx="183.6" cy="261.6" rx="1.5" ry="1.9" />
        </g>

        {/* Shooting star across the open upper sky */}
        <g transform="translate(292 54)">
          <g className="sakura-shoot">
            <path d="M0 0L32 -18" stroke="#fff2f8" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
            <circle cx="0" cy="0" r="2.4" fill="#fff2f8" style={{ filter: 'drop-shadow(0 0 4px rgba(255, 126, 182, 0.7))' }} />
          </g>
        </g>

        {/* Twinkling night stars */}
        <g fill="#ffeaf4">
          <circle className="sakura-star" cx="33.6" cy="25.6" r="1.2" />
          <circle className="sakura-star sakura-star-2" cx="138" cy="43" r="1" />
          <circle className="sakura-star sakura-star-3" cx="269" cy="25.6" r="1.1" />
          <circle className="sakura-star sakura-star-2" cx="590" cy="114" r="1.1" />
          <circle className="sakura-star sakura-star-3" cx="624" cy="90" r="1" />
        </g>
      </svg>

      {/* Falling midnight sakura petals */}
      {PETAL_CLASSES.map((className) => (
        <span key={className} className={`sakura-petal-fall ${className}`} />
      ))}
    </div>
  );
}
