interface RainLine {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

// Rain streaks laid out on the shared 640 × 360 scene grid (background 1600 × 900 ÷ 2.5)
const RAIN_A: readonly RainLine[] = [
  { x1: 36, y1: 20, x2: 33, y2: 44 },
  { x1: 88, y1: 120, x2: 85, y2: 140 },
  { x1: 142, y1: 60, x2: 139, y2: 86 },
  { x1: 196, y1: 190, x2: 193, y2: 214 },
  { x1: 238, y1: 30, x2: 235, y2: 52 },
  { x1: 292, y1: 140, x2: 289, y2: 166 },
  { x1: 330, y1: 250, x2: 327, y2: 272 },
  { x1: 378, y1: 70, x2: 375, y2: 96 },
  { x1: 432, y1: 170, x2: 429, y2: 196 },
  { x1: 486, y1: 40, x2: 483, y2: 62 },
  { x1: 540, y1: 130, x2: 537, y2: 156 },
  { x1: 588, y1: 220, x2: 585, y2: 246 },
  { x1: 616, y1: 80, x2: 613, y2: 100 },
  { x1: 64, y1: 280, x2: 61, y2: 304 },
  { x1: 470, y1: 290, x2: 467, y2: 312 },
  { x1: 256, y1: 300, x2: 253, y2: 322 },
];

const RAIN_B: readonly RainLine[] = [
  { x1: 58, y1: 40, x2: 55, y2: 70 },
  { x1: 120, y1: 170, x2: 117, y2: 196 },
  { x1: 172, y1: 100, x2: 169, y2: 126 },
  { x1: 218, y1: 260, x2: 215, y2: 286 },
  { x1: 274, y1: 60, x2: 271, y2: 90 },
  { x1: 350, y1: 170, x2: 347, y2: 196 },
  { x1: 404, y1: 20, x2: 401, y2: 48 },
  { x1: 458, y1: 240, x2: 455, y2: 268 },
  { x1: 512, y1: 90, x2: 509, y2: 116 },
  { x1: 566, y1: 180, x2: 563, y2: 206 },
  { x1: 602, y1: 300, x2: 599, y2: 326 },
  { x1: 24, y1: 330, x2: 21, y2: 354 },
];

const SHARD_CLASSES = [
  'tinta-shard-1',
  'tinta-shard-2',
  'tinta-shard-3',
  'tinta-shard-4',
  'tinta-shard-5',
  'tinta-shard-6',
  'tinta-shard-7',
  'tinta-shard-8',
  'tinta-shard-9',
  'tinta-shard-10',
] as const;

function RainBand({
  lines,
  className,
}: {
  readonly lines: readonly RainLine[];
  readonly className: string;
}) {
  return (
    <g className={`tinta-rain ${className}`}>
      {lines.map((line) => (
        <line
          key={`${line.x1}-${line.y1}`}
          x1={line.x1}
          y1={line.y1}
          x2={line.x2}
          y2={line.y2}
        />
      ))}
      {/* Second copy one scene-height below so the 360 → -360 wrap loops without a gap */}
      <g transform="translate(0 360)">
        {lines.map((line) => (
          <line
            key={`${line.x1}-${line.y1}-loop`}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
          />
        ))}
      </g>
    </g>
  );
}

export function TintaYLluviaAmbientLayer() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <linearGradient id="tintaSheenGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fffdf5" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fffdf5" stopOpacity="0.5" />
            <stop offset="1" stopColor="#fffdf5" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Sheen crossing the cracked glass in the day illustration */}
        <polygon
          className="tinta-sheen"
          points="90,0 190,0 70,360 -30,360"
          fill="url(#tintaSheenGrad)"
        />

        {/* Soft pulse over the background eyes: scene (266,168) and (434,166) */}
        <ellipse
          className="tinta-eyeglow"
          cx="266"
          cy="168"
          rx="24"
          ry="16"
          fill="#fff8e6"
          opacity="0.4"
          style={{ filter: 'blur(9px)' }}
        />
        <ellipse
          className="tinta-eyeglow tinta-eyeglow-2"
          cx="434"
          cy="166"
          rx="16"
          ry="11"
          fill="#f3e7cf"
          opacity="0.25"
          style={{ filter: 'blur(8px)' }}
        />
      </svg>

      {/* Rising glass shards, the particles of the day world */}
      {SHARD_CLASSES.map((className) => (
        <span key={className} className={`tinta-shard ${className}`} />
      ))}
    </div>
  );
}

export function TintaYLluviaNightAmbientLayer() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Night keeps only the rain: two falling layers, no blood drops */}
        <RainBand lines={RAIN_A} className="tinta-rain-a" />
        <RainBand lines={RAIN_B} className="tinta-rain-b" />
      </svg>
    </div>
  );
}
