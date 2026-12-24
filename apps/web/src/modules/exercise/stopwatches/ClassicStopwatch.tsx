import { useEffect, useState } from 'react';
import { formatStopwatchParts, type StopwatchSnapshot } from './useStopwatchEngine';
import { stopwatchSound } from './soundEngine';

const CX = 210;
const CY = 286;
const ARC_CIRCUMFERENCE = 2 * Math.PI * 156;

interface ClassicStopwatchProps {
  readonly snap: StopwatchSnapshot;
  readonly previewMs?: number | null;
  readonly onToggle: () => void;
  readonly onSecondary: () => void;
  readonly onEditTime: () => void;
}

export function ClassicStopwatch({
  snap,
  previewMs = null,
  onToggle,
  onSecondary,
  onEditTime,
}: ClassicStopwatchProps) {
  const [alerting, setAlerting] = useState(false);
  const displayMs = previewMs ?? snap.displayMs;
  const parts = formatStopwatchParts(displayMs);

  const visualMs = previewMs !== null ? previewMs : Math.floor(displayMs / 100) * 100;
  const secondsAngle = ((visualMs / 1000) % 60) * 6;
  const minutesAngle = ((visualMs / 60_000) % 30) * 12;

  const lastLap =
    snap.mode === 'stopwatch' && snap.laps.length > 0
      ? snap.laps[snap.laps.length - 1]!
      : null;
  const splitAngle = lastLap ? ((lastLap.totalMs / 1000) % 60) * 6 : null;

  let progressRatio = 0;
  let progressColor = '#225e54';
  if (snap.mode !== 'stopwatch') {
    const total = Math.max(1, snap.totalTargetMs);
    progressRatio = Math.min(1, Math.max(0, displayMs / total));
    if (snap.status === 'running' && displayMs > 0 && displayMs <= 5000) {
      progressColor = '#b92b27';
    } else if (snap.mode === 'interval' && snap.intervalPhase === 'rest') {
      progressColor = '#c9622e';
    }
  }

  useEffect(() => {
    if (snap.finishAlertId === 0) return;
    setAlerting(false);
    const raf = window.requestAnimationFrame(() => setAlerting(true));
    const timer = window.setTimeout(() => setAlerting(false), 1600);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [snap.finishAlertId]);

  const caption =
    snap.mode === 'stopwatch'
      ? '1/5 SEG · 60S'
      : snap.mode === 'countdown'
        ? 'REGRESIVA'
        : `SERIE ${snap.intervalCurrentSet}/${snap.intervalTotalSets}`;

  let phaseLabel: string;
  if (snap.mode === 'stopwatch') {
    phaseLabel =
      snap.status === 'running'
        ? 'Midiendo tiempo'
        : snap.status === 'paused'
          ? 'En pausa'
          : snap.status === 'finished'
            ? 'Tiempo cumplido'
            : 'Cronómetro listo';
  } else if (snap.mode === 'countdown') {
    phaseLabel =
      snap.status === 'finished'
        ? 'Tiempo cumplido'
        : snap.status === 'running'
          ? 'Cuenta regresiva'
          : snap.status === 'paused'
            ? 'Regresiva en pausa'
            : 'Regresiva lista';
  } else if (snap.status === 'finished') {
    phaseLabel = `Completado · ${snap.intervalTotalSets} series`;
  } else {
    phaseLabel = `${snap.intervalPhase === 'work' ? 'Trabajo' : 'Descanso'} · Serie ${snap.intervalCurrentSet} de ${snap.intervalTotalSets}`;
  }

  const handleToggle = () => {
    stopwatchSound.playCrownClick();
    onToggle();
  };
  const handleSecondary = () => {
    stopwatchSound.playCrownClick();
    onSecondary();
  };

  return (
    <div className="rumbo-classic flex flex-col items-center">
      <svg
        className={`watch-svg ${alerting ? 'shaking' : ''}`}
        viewBox="0 0 420 500"
        role="img"
        aria-label="Cronómetro mecánico analógico interactivo"
      >
        <defs>
          <linearGradient id="classicChromeOuter" x1="12%" y1="8%" x2="88%" y2="92%">
            <stop offset="0%" stopColor="#f7f9fb" />
            <stop offset="16%" stopColor="#b8c0c8" />
            <stop offset="32%" stopColor="#ffffff" />
            <stop offset="50%" stopColor="#767f89" />
            <stop offset="68%" stopColor="#e9edf1" />
            <stop offset="84%" stopColor="#5d656e" />
            <stop offset="100%" stopColor="#d7dde3" />
          </linearGradient>
          <linearGradient id="classicChromeBevel" x1="85%" y1="12%" x2="15%" y2="88%">
            <stop offset="0%" stopColor="#4e555d" />
            <stop offset="28%" stopColor="#eef1f4" />
            <stop offset="52%" stopColor="#8b939c" />
            <stop offset="76%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#616972" />
          </linearGradient>
          <linearGradient id="classicChromeHorizontal" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#69717a" />
            <stop offset="18%" stopColor="#f2f5f8" />
            <stop offset="38%" stopColor="#9ca4ad" />
            <stop offset="56%" stopColor="#ffffff" />
            <stop offset="78%" stopColor="#6b737c" />
            <stop offset="100%" stopColor="#cfd5db" />
          </linearGradient>
          <linearGradient id="classicBailMetal" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="28%" stopColor="#8e969f" />
            <stop offset="55%" stopColor="#f5f7f9" />
            <stop offset="82%" stopColor="#5d656e" />
            <stop offset="100%" stopColor="#d5dbe1" />
          </linearGradient>
          <radialGradient id="classicDialEnamel" cx="46%" cy="42%" r="58%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="74%" stopColor="#f8f9fa" />
            <stop offset="93%" stopColor="#e9ecef" />
            <stop offset="100%" stopColor="#d4d9df" />
          </radialGradient>
          <radialGradient id="classicSubDialBg" cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="82%" stopColor="#f2f4f6" />
            <stop offset="100%" stopColor="#dfe3e8" />
          </radialGradient>
          <linearGradient id="classicGlassHighlight" x1="20%" y1="8%" x2="68%" y2="76%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.46" />
            <stop offset="34%" stopColor="#ffffff" stopOpacity="0.14" />
            <stop offset="55%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="100%" stopColor="#1b222a" stopOpacity="0.06" />
          </linearGradient>
          <filter id="classicHandShadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="1.8" dy="3.2" stdDeviation="1.9" floodColor="#181d22" floodOpacity="0.34" />
          </filter>
          <filter id="classicInnerRim" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="1" stdDeviation="2.5" floodColor="#1f252c" floodOpacity="0.24" />
          </filter>
          <clipPath id="classicCrownCapClip">
            <rect x="186" y="34" width="48" height="33" rx="6" />
          </clipPath>
        </defs>

        <circle className={`finish-ring ${alerting ? 'ringing' : ''}`} cx={CX} cy={CY} r="196" fill="none" stroke="#b92b27" strokeWidth="5" />
        <circle className={`finish-ring ${alerting ? 'ringing-delay' : ''}`} cx={CX} cy={CY} r="196" fill="none" stroke="#c9622e" strokeWidth="3.5" />

        <g className={`bail-ring ${alerting ? 'shaking' : ''}`}>
          <ellipse cx={CX} cy="64" rx="60" ry="52" fill="none" stroke="url(#classicBailMetal)" strokeWidth="11" />
          <ellipse cx={CX} cy="64" rx="60" ry="52" fill="none" stroke="rgba(255,255,255,0.68)" strokeWidth="2" strokeDasharray="90 260" strokeDashoffset="-25" />
          <ellipse cx={CX} cy="64" rx="54.5" ry="46.5" fill="none" stroke="rgba(40,46,52,0.35)" strokeWidth="1.2" />
        </g>

        <g
          className="side-pusher-group"
          role="button"
          tabIndex={0}
          aria-label="Botón lateral: vuelta o reiniciar"
          onClick={handleSecondary}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              handleSecondary();
            }
          }}
        >
          <g transform="translate(78, 117) rotate(-38)">
            <rect x="-10" y="9" width="20" height="10" rx="2" fill="url(#classicChromeHorizontal)" stroke="#5b636c" strokeWidth="0.95" />
            <rect x="-15" y="-6" width="30" height="16" rx="5" fill="url(#classicChromeHorizontal)" stroke="#4c535b" strokeWidth="1.05" />
            <line className="pusher-highlight" x1="-10" y1="-2" x2="10" y2="-2" stroke="rgba(255,255,255,0.82)" strokeWidth="1.8" strokeLinecap="round" opacity="0.72" />
          </g>
        </g>

        <g
          className="crown-group"
          role="button"
          tabIndex={0}
          aria-label="Corona superior: iniciar o pausar"
          onClick={handleToggle}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              handleToggle();
            }
          }}
        >
          <rect x="195" y="66" width="30" height="32" rx="3" fill="url(#classicChromeHorizontal)" stroke="#596169" strokeWidth="1" />
          <rect x="187" y="88" width="46" height="14" rx="5" fill="url(#classicChromeHorizontal)" stroke="#4d545c" strokeWidth="1" />
          <rect x="186" y="34" width="48" height="33" rx="6" fill="url(#classicChromeHorizontal)" stroke="#4d545c" strokeWidth="1.1" />
          <g clipPath="url(#classicCrownCapClip)">
            {Array.from({ length: 13 }, (_, idx) => {
              const x = 188 + idx * 3.6;
              return (
                <g key={idx}>
                  <rect x={x.toFixed(1)} y="34" width="1.5" height="33" fill="rgba(42, 48, 54, 0.36)" />
                  <rect x={(x + 1.5).toFixed(1)} y="34" width="0.9" height="33" fill="rgba(255, 255, 255, 0.45)" />
                </g>
              );
            })}
          </g>
          <rect className="crown-highlight" x="192" y="36" width="36" height="6" rx="3" fill="rgba(255,255,255,0.62)" opacity="0.72" />
        </g>

        <circle cx={CX} cy={CY} r="196" fill="url(#classicChromeOuter)" stroke="#626a73" strokeWidth="1.2" />
        <circle cx={CX} cy={CY} r="185" fill="url(#classicChromeBevel)" stroke="rgba(40,46,52,0.38)" strokeWidth="1" />
        <circle cx={CX} cy={CY} r="176" fill="#2d3238" />
        <circle cx={CX} cy={CY} r="173.5" fill="url(#classicDialEnamel)" filter="url(#classicInnerRim)" />
        <circle cx={CX} cy={CY} r="168.5" fill="none" stroke="rgba(35,40,46,0.14)" strokeWidth="0.75" />

        <circle
          cx={CX}
          cy={CY}
          r="156"
          fill="none"
          stroke="rgba(34, 94, 84, 0.08)"
          strokeWidth="10"
          opacity={snap.mode === 'stopwatch' ? 0 : 1}
        />
        <circle
          cx={CX}
          cy={CY}
          r="156"
          fill="none"
          stroke={progressColor}
          strokeWidth="10"
          strokeLinecap="round"
          transform={`rotate(-90 ${CX} ${CY})`}
          opacity={snap.mode === 'stopwatch' ? 0 : snap.status === 'finished' ? 0.2 : 0.82}
          strokeDasharray={ARC_CIRCUMFERENCE.toFixed(2)}
          strokeDashoffset={(ARC_CIRCUMFERENCE * (1 - progressRatio)).toFixed(2)}
        />

        {/* Outer 300 precision ticks */}
        {Array.from({ length: 300 }, (_, i) => {
          const rad = ((i * 1.2 - 90) * Math.PI) / 180;
          const isFiveSec = i % 25 === 0;
          const isSecond = i % 5 === 0 && !isFiveSec;
          const len = isFiveSec ? 16 : isSecond ? 11.8 : 6.6;
          const width = isFiveSec ? 2.1 : isSecond ? 1.2 : 0.65;
          const color = isFiveSec && i === 0 ? '#b92b27' : isFiveSec || isSecond ? '#1d2228' : '#3a414a';
          const outerR = 168.5;
          return (
            <line
              key={i}
              x1={(CX + outerR * Math.cos(rad)).toFixed(2)}
              y1={(CY + outerR * Math.sin(rad)).toFixed(2)}
              x2={(CX + (outerR - len) * Math.cos(rad)).toFixed(2)}
              y2={(CY + (outerR - len) * Math.sin(rad)).toFixed(2)}
              stroke={color}
              strokeWidth={width}
              strokeLinecap="round"
            />
          );
        })}

        {Array.from({ length: 12 }, (_, idx) => {
          const sec = (idx + 1) * 5;
          const rad = ((sec * 6 - 90) * Math.PI) / 180;
          const r = 134;
          const isSixty = sec === 60;
          return (
            <text
              key={sec}
              x={(CX + r * Math.cos(rad)).toFixed(2)}
              y={(CY + r * Math.sin(rad)).toFixed(2)}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="var(--font-mono)"
              fontSize={isSixty ? '27' : '24'}
              fontWeight="600"
              fill={isSixty ? '#b92b27' : '#1b2026'}
            >
              {sec}
            </text>
          );
        })}

        {/* 30-minute sub-dial */}
        <g transform={`translate(${CX}, 227)`}>
          <circle cx="0" cy="0" r="46" fill="url(#classicSubDialBg)" stroke="#383e45" strokeWidth="1.1" />
          {Array.from({ length: 30 }, (_, m) => {
            const startDeg = m * 12 - 90;
            const endDeg = (m + 1) * 12 - 90;
            const r1 = (startDeg * Math.PI) / 180;
            const r2 = (endDeg * Math.PI) / 180;
            const subR = 42.5;
            const isFiveMin = m % 5 === 0;
            return (
              <g key={m}>
                <path
                  d={`M ${(subR * Math.cos(r1)).toFixed(2)} ${(subR * Math.sin(r1)).toFixed(2)} A ${subR} ${subR} 0 0 1 ${(subR * Math.cos(r2)).toFixed(2)} ${(subR * Math.sin(r2)).toFixed(2)}`}
                  fill="none"
                  stroke={m % 2 === 0 ? '#b92b27' : '#ffffff'}
                  strokeWidth="4.4"
                />
                <line
                  x1={(45.5 * Math.cos(r1)).toFixed(2)}
                  y1={(45.5 * Math.sin(r1)).toFixed(2)}
                  x2={((isFiveMin ? 36.2 : 39.2) * Math.cos(r1)).toFixed(2)}
                  y2={((isFiveMin ? 36.2 : 39.2) * Math.sin(r1)).toFixed(2)}
                  stroke="#262b31"
                  strokeWidth={isFiveMin ? 1.35 : 0.8}
                />
              </g>
            );
          })}
          <circle cx="0" cy="0" r="40" fill="none" stroke="#383e45" strokeWidth="0.9" />
          {[5, 10, 15, 20, 25, 30].map((m) => {
            const rad = ((m * 12 - 90) * Math.PI) / 180;
            const r = 28.5;
            return (
              <text
                key={m}
                x={(r * Math.cos(rad)).toFixed(2)}
                y={(r * Math.sin(rad)).toFixed(2)}
                textAnchor="middle"
                dominantBaseline="central"
                fontFamily="var(--font-mono)"
                fontSize={m === 30 ? '11.2' : '10.4'}
                fontWeight="600"
                fill={m === 30 ? '#b92b27' : '#232830'}
              >
                {m}
              </text>
            );
          })}
          <g transform={`rotate(${minutesAngle.toFixed(2)})`} filter="url(#classicHandShadow)">
            <path d="M 0 -36 L 2.2 -8 L 3.8 11 L 0 15 L -3.8 11 L -2.2 -8 Z" fill="#1d2228" />
            <circle cx="0" cy="0" r="5.4" fill="#232830" stroke="#7d8690" strokeWidth="1" />
            <circle cx="0" cy="0" r="2.2" fill="#d7dce1" />
          </g>
        </g>

        <text x={CX} y="366" textAnchor="middle" fontFamily="var(--font-display)" fontSize="11.5" fontWeight="700" letterSpacing="2.4" fill="rgba(38, 43, 49, 0.45)">RUMBO</text>
        <text x={CX} y="380" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="8.2" fontWeight="600" letterSpacing="1.4" fill="rgba(38, 43, 49, 0.38)">{caption}</text>

        {splitAngle !== null && (
          <g transform={`rotate(${splitAngle.toFixed(2)} ${CX} ${CY})`} opacity="1">
            <path d={`M ${CX} 123 L ${CX + 1.2} ${CY} L ${CX + 2} 316 L ${CX} 322 L ${CX - 2} 316 L ${CX - 1.2} ${CY} Z`} fill="#b92b27" opacity="0.72" />
          </g>
        )}

        <g transform={`rotate(${secondsAngle.toFixed(2)} ${CX} ${CY})`} filter="url(#classicHandShadow)">
          <path
            d={`M ${CX} 118 L ${CX + 1.5} 276 L ${CX + 4.2} 286 L ${CX + 3.6} 320 C ${CX + 3.6} 324, ${CX + 5.5} 326, ${CX + 5.5} 330 L ${CX} 336 L ${CX - 5.5} 330 C ${CX - 5.5} 326, ${CX - 3.6} 324, ${CX - 3.6} 320 L ${CX - 4.2} 286 L ${CX - 1.5} 276 Z`}
            fill="#191d22"
          />
          <circle cx={CX} cy={CY} r="10.5" fill="#1e2329" stroke="#6c747d" strokeWidth="1.2" />
          <circle cx={CX} cy={CY} r="5.2" fill="#bfc6ce" />
          <circle cx={CX} cy={CY} r="2.1" fill="#232830" />
        </g>

        <circle cx={CX} cy={CY} r="173" fill="url(#classicGlassHighlight)" pointerEvents="none" />
        <path d="M 96 196 A 150 150 0 0 1 286 146 A 164 134 0 0 0 112 224 Z" fill="rgba(255, 255, 255, 0.28)" pointerEvents="none" />
      </svg>

      <div className="readout-bar">
        <div className="phase-chip" data-state={snap.status} data-phase={snap.mode === 'interval' && snap.status !== 'finished' ? snap.intervalPhase : undefined}>
          <span className="phase-dot" />
          <span>{phaseLabel}</span>
        </div>
        <button
          type="button"
          className="digital-readout"
          aria-label="Ajustar tiempo"
          title="Tocá para ajustar el tiempo"
          onClick={() => {
            stopwatchSound.playCrownClick();
            onEditTime();
          }}
        >
          {parts.mm}:{parts.ss}
          <span className="centis">.{parts.cs}</span>
        </button>
        <p className="watch-hint">Tocá el tiempo para ajustarlo.</p>
      </div>
    </div>
  );
}
