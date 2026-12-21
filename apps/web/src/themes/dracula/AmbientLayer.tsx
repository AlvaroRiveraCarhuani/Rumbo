const RAVEN_PATH =
  'M0 0.5 C -1 -2.6 -2 -4 -3.2 -4.2 L -3.2 -2.2 C -6 -6.2 -11 -7 -15 -4.2 C -12 -4 -11 -1 -12 2.4 C -9 -0.6 -6 0.4 -5 3.6 L -1.2 1.6 L 0 4.4 L 1.2 1.6 L 5 3.6 C 6 0.4 9 -0.6 12 2.4 C 11 -1 12 -4 15 -4.2 C 11 -7 6 -6.2 3.2 -2.2 L 3.2 -4.2 C 2 -4 1 -2.6 0 0.5 Z';

const BLOOD_DROP_PATH =
  'M0 -13 C5 -4 7 0 7 5 A7 7 0 0 1 -7 5 C -7 0 -5 -4 0 -13 Z';

export function DraculaAmbientLayer() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Soft breathing halo over the veiled moon at (960, 210) */}
        <circle
          className="dracula-halo"
          cx="960"
          cy="210"
          r="138"
          fill="#fff3e6"
          opacity="0.28"
          style={{ filter: 'blur(10px)' }}
        />
        <circle
          className="dracula-halo"
          cx="960"
          cy="210"
          r="152"
          stroke="var(--accent)"
          strokeWidth="2.4"
          strokeDasharray="3 9"
          opacity="0.55"
        />

        {/* Two ravens crossing the free dawn sky */}
        <g transform="translate(0 120)">
          <g className="dracula-fly">
            <path d={RAVEN_PATH} transform="scale(2.4)" fill="var(--text-primary)" opacity="0.8" />
          </g>
        </g>
        <g transform="translate(0 64)">
          <g className="dracula-fly dracula-fly-2">
            <path d={RAVEN_PATH} transform="scale(1.8)" fill="var(--text-primary)" opacity="0.65" />
          </g>
        </g>

        {/* Faint embers flickering in the castle windows */}
        <ellipse className="dracula-candle" cx="1175" cy="230" rx="9" ry="12" fill="var(--accent)" opacity="0.75" />
        <ellipse
          className="dracula-candle dracula-candle-2"
          cx="1128"
          cy="384"
          rx="10"
          ry="10"
          fill="var(--accent)"
          opacity="0.65"
        />
        <ellipse className="dracula-candle" cx="1222" cy="384" rx="9" ry="10" fill="var(--accent)" opacity="0.65" />

        {/* Mist bands sliding along the bottom edge */}
        <ellipse
          className="dracula-mist"
          cx="360"
          cy="650"
          rx="380"
          ry="38"
          fill="rgba(250, 246, 244, 0.55)"
          style={{ filter: 'blur(16px)' }}
        />
        <ellipse
          className="dracula-mist dracula-mist-2"
          cx="1180"
          cy="720"
          rx="420"
          ry="42"
          fill="rgba(250, 246, 244, 0.5)"
          style={{ filter: 'blur(18px)' }}
        />

        {/* Blood drops falling from the top edge */}
        <g transform="translate(180 0)">
          <g className="dracula-drop">
            <path d={BLOOD_DROP_PATH} transform="scale(1.3)" fill="var(--primary)" opacity="0.75" />
          </g>
        </g>
        <g transform="translate(560 0)">
          <g className="dracula-drop dracula-drop-2">
            <path d={BLOOD_DROP_PATH} transform="scale(1.05)" fill="var(--primary)" opacity="0.65" />
          </g>
        </g>
        <g transform="translate(860 0)">
          <g className="dracula-drop dracula-drop-3">
            <path d={BLOOD_DROP_PATH} transform="scale(1.15)" fill="var(--primary)" opacity="0.7" />
          </g>
        </g>
        <g transform="translate(1320 0)">
          <g className="dracula-drop dracula-drop-4">
            <path d={BLOOD_DROP_PATH} transform="scale(1)" fill="var(--primary)" opacity="0.6" />
          </g>
        </g>
      </svg>
    </div>
  );
}

export function DraculaNightAmbientLayer() {
  const candles: readonly { readonly cx: number; readonly cy: number; readonly rx: number; readonly ry: number; readonly alt?: boolean }[] = [
    { cx: 1175, cy: 228, rx: 8, ry: 13 },
    { cx: 1094, cy: 248, rx: 7, ry: 11, alt: true },
    { cx: 1055, cy: 309, rx: 6, ry: 9 },
    { cx: 1256, cy: 281, rx: 7, ry: 11, alt: true },
    { cx: 1297, cy: 268, rx: 6, ry: 9 },
    { cx: 1127, cy: 380, rx: 9, ry: 12, alt: true },
    { cx: 1222, cy: 380, rx: 8, ry: 12 },
    { cx: 1101, cy: 455, rx: 6, ry: 9, alt: true },
    { cx: 1251, cy: 455, rx: 6, ry: 9 },
  ];

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Crimson breathing halo over the full moon at (960, 210) */}
        <circle
          className="dracula-halo"
          cx="960"
          cy="210"
          r="142"
          fill="var(--primary)"
          opacity="0.2"
          style={{ filter: 'blur(16px)' }}
        />
        <circle
          className="dracula-halo"
          cx="960"
          cy="210"
          r="154"
          stroke="var(--primary)"
          strokeWidth="2.6"
          strokeDasharray="3 9"
          opacity="0.6"
        />

        {/* Three pale bats crossing the free night sky */}
        <g transform="translate(0 78)">
          <g className="dracula-fly dracula-fly-3">
            <path d={RAVEN_PATH} transform="scale(2.2)" fill="var(--text-primary)" opacity="0.75" />
          </g>
        </g>
        <g transform="translate(0 128)">
          <g className="dracula-fly dracula-fly-4">
            <path d={RAVEN_PATH} transform="scale(1.7)" fill="var(--text-primary)" opacity="0.65" />
          </g>
        </g>
        <g transform="translate(0 52)">
          <g className="dracula-fly dracula-fly-2">
            <path d={RAVEN_PATH} transform="scale(1.4)" fill="var(--text-primary)" opacity="0.55" />
          </g>
        </g>

        {/* Flickering candles in the castle windows */}
        {candles.map((candle, index) => (
          <ellipse
            key={`${candle.cx}-${candle.cy}`}
            className={candle.alt ? 'dracula-candle dracula-candle-2' : 'dracula-candle'}
            cx={candle.cx}
            cy={candle.cy}
            rx={candle.rx}
            ry={candle.ry}
            fill="var(--accent)"
            opacity={0.55 + (index % 3) * 0.12}
          />
        ))}

        {/* Purple mist sliding along the bottom edge */}
        <ellipse
          className="dracula-mist"
          cx="360"
          cy="660"
          rx="380"
          ry="38"
          fill="rgba(150, 90, 130, 0.35)"
          style={{ filter: 'blur(16px)' }}
        />
        <ellipse
          className="dracula-mist dracula-mist-2"
          cx="1180"
          cy="730"
          rx="420"
          ry="42"
          fill="rgba(150, 90, 130, 0.3)"
          style={{ filter: 'blur(18px)' }}
        />

        {/* Blood drops falling from the top edge */}
        <g transform="translate(180 0)">
          <g className="dracula-drop">
            <path d={BLOOD_DROP_PATH} transform="scale(1.3)" fill="var(--primary)" opacity="0.85" />
          </g>
        </g>
        <g transform="translate(560 0)">
          <g className="dracula-drop dracula-drop-2">
            <path d={BLOOD_DROP_PATH} transform="scale(1.05)" fill="var(--primary)" opacity="0.75" />
          </g>
        </g>
        <g transform="translate(860 0)">
          <g className="dracula-drop dracula-drop-3">
            <path d={BLOOD_DROP_PATH} transform="scale(1.15)" fill="var(--primary)" opacity="0.8" />
          </g>
        </g>
        <g transform="translate(1320 0)">
          <g className="dracula-drop dracula-drop-4">
            <path d={BLOOD_DROP_PATH} transform="scale(1)" fill="var(--primary)" opacity="0.7" />
          </g>
        </g>
      </svg>
    </div>
  );
}
