const CROW_PATH =
  'M-14 1.6 C -9.5 -4.6 -4 -4.6 0 -0.6 C 4 -4.6 9.5 -4.6 14 1.6 C 9 -1.6 4 -1.4 0 2.6 C -4 -1.4 -9 -1.6 -14 1.6 Z';

const FLAME_PATH =
  'M0 0 C -8 0 -10 -7 -6 -13 C -6 -10 -3.5 -9 -2.5 -11 C -2.5 -16 -0.5 -20 2 -24 C 3.5 -18 8 -14 8 -8 C 8 -3 4.5 0 0 0 Z';

const ASH_CLASSES = ['ash-1', 'ash-2', 'ash-3', 'ash-4', 'ash-5', 'ash-6', 'ash-7'] as const;
const EMBER_CLASSES = ['ember-1', 'ember-2', 'ember-3', 'ember-4', 'ember-5', 'ember-6', 'ember-7'] as const;

export function FinDelMundoAmbientLayer() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Breathing halo over the pale sun at (330, 240) */}
        <circle
          className="findel-halo"
          cx="330"
          cy="240"
          r="185"
          fill="var(--accent)"
          opacity="0.15"
          style={{ filter: 'blur(26px)' }}
        />
        <circle
          className="findel-halo"
          cx="330"
          cy="240"
          r="118"
          stroke="var(--accent)"
          strokeWidth="2.4"
          strokeDasharray="3 7"
          opacity="0.6"
        />

        {/* Two crows crossing the free upper sky */}
        <g transform="translate(0 96)">
          <g className="findel-fly">
            <path d={CROW_PATH} transform="scale(2.3)" fill="var(--text-primary)" opacity="0.75" />
          </g>
        </g>
        <g transform="translate(0 150)">
          <g className="findel-fly findel-fly-2">
            <path d={CROW_PATH} transform="scale(1.7)" fill="var(--text-primary)" opacity="0.6" />
          </g>
        </g>

        {/* Flames dancing over the burn barrel at bottom-left */}
        <g transform="translate(222 702) scale(2.1)">
          <path className="findel-flame" d={FLAME_PATH} fill="var(--flame, #ee8526)" opacity="0.9" />
        </g>
        <g transform="translate(230 702) scale(2.8)">
          <path className="findel-flame findel-flame-2" d={FLAME_PATH} fill="var(--flame, #ee8526)" opacity="0.95" />
        </g>
        <g transform="translate(240 702) scale(1.9)">
          <path className="findel-flame findel-flame-3" d={FLAME_PATH} fill="var(--flame, #ee8526)" opacity="0.85" />
        </g>

        {/* Smoke column rising from its base on the right */}
        <g transform="translate(1236 612)">
          <ellipse
            className="findel-smoke"
            rx="38"
            ry="48"
            fill="var(--smoke, rgba(108, 96, 82, 0.42))"
            style={{ filter: 'blur(10px)' }}
          />
        </g>
        <g transform="translate(1248 596)">
          <ellipse
            className="findel-smoke findel-smoke-2"
            rx="34"
            ry="44"
            fill="var(--smoke, rgba(108, 96, 82, 0.42))"
            style={{ filter: 'blur(10px)' }}
          />
        </g>
        <g transform="translate(1230 620)">
          <ellipse
            className="findel-smoke findel-smoke-3"
            rx="42"
            ry="50"
            fill="var(--smoke, rgba(108, 96, 82, 0.42))"
            style={{ filter: 'blur(12px)' }}
          />
        </g>
      </svg>

      {/* Ash drifting down from the top edge */}
      {ASH_CLASSES.map((className) => (
        <span key={className} className={`ambient-ash ${className}`} />
      ))}
    </div>
  );
}

export function FinDelMundoNightAmbientLayer() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Breathing halo over the horizon fire at (330, 620) */}
        <circle
          className="findel-halo"
          cx="330"
          cy="620"
          r="150"
          fill="var(--primary)"
          opacity="0.2"
          style={{ filter: 'blur(24px)' }}
        />
        <circle
          className="findel-halo"
          cx="330"
          cy="620"
          r="118"
          stroke="var(--accent)"
          strokeWidth="2.6"
          strokeDasharray="4 8"
          opacity="0.65"
        />

        {/* Two crows crossing the free night sky */}
        <g transform="translate(0 96)">
          <g className="findel-fly">
            <path d={CROW_PATH} transform="scale(2.3)" fill="var(--text-secondary)" opacity="0.8" />
          </g>
        </g>
        <g transform="translate(0 150)">
          <g className="findel-fly findel-fly-2">
            <path d={CROW_PATH} transform="scale(1.7)" fill="var(--text-secondary)" opacity="0.65" />
          </g>
        </g>

        {/* Taller flames dancing over the burn barrel at bottom-left */}
        <g transform="translate(222 702) scale(2.6)">
          <path className="findel-flame" d={FLAME_PATH} fill="var(--flame, #ff9a3c)" opacity="0.92" />
        </g>
        <g transform="translate(230 702) scale(3.4)">
          <path className="findel-flame findel-flame-2" d={FLAME_PATH} fill="var(--flame, #ff9a3c)" opacity="0.96" />
        </g>
        <g transform="translate(240 702) scale(2.3)">
          <path className="findel-flame findel-flame-3" d={FLAME_PATH} fill="var(--flame, #ff9a3c)" opacity="0.88" />
        </g>

        {/* Dark smoke column rising from its base on the right */}
        <g transform="translate(1236 608)">
          <ellipse
            className="findel-smoke"
            rx="42"
            ry="52"
            fill="var(--smoke, rgba(26, 13, 11, 0.72))"
            style={{ filter: 'blur(12px)' }}
          />
        </g>
        <g transform="translate(1250 592)">
          <ellipse
            className="findel-smoke findel-smoke-2"
            rx="38"
            ry="48"
            fill="var(--smoke, rgba(26, 13, 11, 0.72))"
            style={{ filter: 'blur(12px)' }}
          />
        </g>
        <g transform="translate(1228 616)">
          <ellipse
            className="findel-smoke findel-smoke-3"
            rx="46"
            ry="54"
            fill="var(--smoke, rgba(26, 13, 11, 0.72))"
            style={{ filter: 'blur(14px)' }}
          />
        </g>
      </svg>

      {/* Orange embers rising from the bottom edge */}
      {EMBER_CLASSES.map((className) => (
        <span key={className} className={`ambient-ember ${className}`} />
      ))}
    </div>
  );
}
