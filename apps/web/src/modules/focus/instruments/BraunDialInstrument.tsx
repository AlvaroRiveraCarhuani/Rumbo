import { useMemo, useRef, useState } from 'react';
import { playBraunRatchet, type BraunDialEdition } from '../focusAudio';
import './focus-instruments.css';

function describeWedge(cx: number, cy: number, r: number, deg: number): string {
  if (deg <= 0.05) return '';
  if (deg >= 359.95) return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`;
  const rad = ((deg - 90) * Math.PI) / 180;
  const x = cx + r * Math.cos(rad);
  const y = cy + r * Math.sin(rad);
  return `M ${cx} ${cy} L ${cx} ${cy - r} A ${r} ${r} 0 ${deg > 180 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)} Z`;
}

export interface BraunDialInstrumentProps {
  /** Seconds currently shown on the 60-minute dial face. */
  readonly displaySeconds: number;
  readonly running: boolean;
  readonly isRestPhase: boolean;
  readonly isFlowtime: boolean;
  readonly edition: BraunDialEdition;
  readonly soundEnabled: boolean;
  /** Optional callback invoked ONLY when stopped (never mid-block in Pomodoro!). */
  readonly onSetCustomMinutes?: (minutes: number) => void;
}

export function BraunDialInstrument({
  displaySeconds,
  running,
  isRestPhase,
  isFlowtime,
  edition,
  soundEnabled,
  onSetCustomMinutes,
}: BraunDialInstrumentProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const lastDragMinRef = useRef<number>(-1);

  const canDrag = !running && !isFlowtime && !isRestPhase && Boolean(onSetCustomMinutes);
  const mins = isFlowtime
    ? (displaySeconds % 3600) / 60
    : Math.min(60, Math.max(0, displaySeconds / 60));
  const deg = (mins / 60) * 360;
  const wedgeD = describeWedge(140, 140, 88, deg);
  const ptrRad = ((deg - 90) * Math.PI) / 180;
  const ptrX = (140 + 22 * Math.cos(ptrRad)).toFixed(2);
  const ptrY = (140 + 22 * Math.sin(ptrRad)).toFixed(2);

  const ticks = useMemo(() => {
    return Array.from({ length: 60 }, (_, i) => {
      const rad = ((i * 6 - 90) * Math.PI) / 180;
      const maj = i % 5 === 0;
      const r1 = maj ? 114 : 121;
      const r2 = 128;
      return {
        i,
        maj,
        x1: (140 + r1 * Math.cos(rad)).toFixed(2),
        y1: (140 + r1 * Math.sin(rad)).toFixed(2),
        x2: (140 + r2 * Math.cos(rad)).toFixed(2),
        y2: (140 + r2 * Math.sin(rad)).toFixed(2),
        nx: (140 + 99 * Math.cos(rad)).toFixed(2),
        ny: (140 + 99 * Math.sin(rad) + 4.5).toFixed(2),
      };
    });
  }, []);

  const knurls = useMemo(() => {
    return Array.from({ length: 36 }, (_, k) => {
      const rad = (k * 10 * Math.PI) / 180;
      return {
        k,
        x1: (140 + 26 * Math.cos(rad)).toFixed(1),
        y1: (140 + 26 * Math.sin(rad)).toFixed(1),
        x2: (140 + 31.5 * Math.cos(rad)).toFixed(1),
        y2: (140 + 31.5 * Math.sin(rad)).toFixed(1),
      };
    });
  }, []);

  const updateFromPointer = (clientX: number, clientY: number) => {
    if (!canDrag || !svgRef.current || !onSetCustomMinutes) return;
    const rect = svgRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let angle = (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI + 90;
    if (angle < 0) angle += 360;
    const nextMin = Math.max(1, Math.min(60, Math.round((angle / 360) * 60)));
    if (nextMin !== lastDragMinRef.current) {
      lastDragMinRef.current = nextMin;
      if (soundEnabled) playBraunRatchet(0.055);
      onSetCustomMinutes(nextMin);
    }
  };

  return (
    <div
      className="rf-braun-root"
      data-edition={edition}
      data-phase={isRestPhase ? 'rest' : 'focus'}
    >
      <div
        className={`rf-braun-chassis${dragging ? ' is-dragging' : ''}${!canDrag ? ' is-locked' : ''}`}
        onPointerDown={(e) => {
          if (!canDrag) return;
          setDragging(true);
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!dragging || !canDrag) return;
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        {/* Engraved badge & LED */}
        <div
          className="pointer-events-none absolute top-5 left-6 flex items-center gap-1.5 font-mono text-[9.5px] font-bold tracking-[0.12em]"
          style={{ color: 'var(--rb-tick-min)' }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full transition-all"
            style={{
              backgroundColor: running ? 'var(--rb-wedge)' : 'var(--rb-grille)',
              boxShadow: running ? '0 0 8px var(--rb-wedge)' : 'none',
            }}
          />
          <span>DN-60</span>
        </div>

        {/* Micro speaker grille */}
        <div
          className="pointer-events-none absolute top-5 right-6 grid grid-cols-4 gap-1"
          aria-hidden="true"
        >
          {Array.from({ length: 12 }, (_, idx) => (
            <span
              key={idx}
              className="h-[3px] w-[3px] rounded-full"
              style={{ backgroundColor: 'var(--rb-grille)' }}
            />
          ))}
        </div>

        <div className="rf-braun-well">
          <svg
            ref={svgRef}
            viewBox="0 0 280 280"
            className="h-full w-full overflow-visible rounded-full"
            aria-label="Dial mecánico de 60 minutos"
          >
            <defs>
              <radialGradient id="rbKnobGrad" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#52524f" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.35" />
              </radialGradient>
              <filter id="rbKnobShadow" x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#000000" floodOpacity="0.32" />
              </filter>
            </defs>

            <circle cx="140" cy="140" r="134" fill="var(--rb-face-bg)" />
            <circle cx="140" cy="140" r="88" fill="none" stroke="var(--rb-tick-min)" strokeWidth="0.8" />
            {wedgeD && (
              <>
                <path d={wedgeD} fill="var(--rb-wedge)" />
                <path d={wedgeD} fill="none" stroke="var(--rb-wedge-edge)" strokeWidth="1.2" opacity="0.6" />
              </>
            )}

            {ticks.map((t) => (
              <g key={t.i}>
                <line
                  x1={t.x1}
                  y1={t.y1}
                  x2={t.x2}
                  y2={t.y2}
                  stroke={t.maj ? 'var(--rb-tick-maj)' : 'var(--rb-tick-min)'}
                  strokeWidth={t.maj ? '2.4' : '1.1'}
                  strokeLinecap="round"
                />
                {t.maj && (
                  <text
                    x={t.nx}
                    y={t.ny}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill="var(--rb-num)"
                  >
                    {t.i}
                  </text>
                )}
              </g>
            ))}

            <g filter="url(#rbKnobShadow)">
              <circle cx="140" cy="140" r="32" fill="var(--rb-knob-outer)" />
              <g transform={`rotate(${deg.toFixed(1)} 140 140)`}>
                {knurls.map((kn) => (
                  <line
                    key={kn.k}
                    x1={kn.x1}
                    y1={kn.y1}
                    x2={kn.x2}
                    y2={kn.y2}
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth="1.1"
                  />
                ))}
              </g>
              <circle cx="140" cy="140" r="24" fill="var(--rb-knob-inner)" />
              <circle cx="140" cy="140" r="24" fill="url(#rbKnobGrad)" />
              <line
                x1="140"
                y1="140"
                x2={ptrX}
                y2={ptrY}
                stroke="var(--rb-knob-line)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="140" cy="140" r="3.5" fill="var(--rb-wedge)" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
