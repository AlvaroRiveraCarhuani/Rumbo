import { useEffect, useState } from 'react';
import { Flag, Pause, Play, RotateCcw } from 'lucide-react';
import { formatStopwatchParts, type StopwatchSnapshot } from './useStopwatchEngine';
import { stopwatchSound } from './soundEngine';

const RING_RADIUS = 166;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

interface ModernStopwatchProps {
  readonly snap: StopwatchSnapshot;
  readonly previewMs?: number | null;
  readonly onToggle: () => void;
  readonly onReset: () => void;
  readonly onLap: () => void;
  readonly onAdjust: (deltaSec: number) => void;
  readonly onEditTime: () => void;
}

export function ModernStopwatch({
  snap,
  previewMs = null,
  onToggle,
  onReset,
  onLap,
  onAdjust,
  onEditTime,
}: ModernStopwatchProps) {
  const [alerting, setAlerting] = useState(false);
  const displayMs = previewMs ?? snap.displayMs;
  const parts = formatStopwatchParts(displayMs);
  const isRunning = snap.status === 'running';

  const isUrgent =
    previewMs === null &&
    snap.mode !== 'stopwatch' &&
    isRunning &&
    displayMs > 0 &&
    displayMs <= 5000;

  let ratio = 0;
  let strokeColor = 'var(--m-signal)';
  if (previewMs !== null) {
    ratio = 1;
  } else if (snap.mode === 'stopwatch') {
    ratio = ((displayMs / 1000) % 60) / 60;
    if (displayMs > 0 && ratio === 0) ratio = 1;
  } else {
    const total = Math.max(1, snap.totalTargetMs);
    ratio = Math.min(1, Math.max(0, displayMs / total));
    if (isUrgent || snap.status === 'finished') {
      strokeColor = 'var(--m-danger)';
    } else if (snap.mode === 'interval' && snap.intervalPhase === 'rest') {
      strokeColor = 'var(--m-rest)';
    }
  }

  useEffect(() => {
    if (snap.finishAlertId === 0) return;
    setAlerting(false);
    const raf = window.requestAnimationFrame(() => setAlerting(true));
    const timer = window.setTimeout(() => setAlerting(false), 1550);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [snap.finishAlertId]);

  let stateText: string;
  let subline: string;
  if (snap.mode === 'stopwatch') {
    stateText = isRunning ? 'En curso' : snap.status === 'paused' ? 'En pausa' : 'Cronómetro';
    subline =
      snap.laps.length > 0
        ? `${snap.laps.length} ${snap.laps.length === 1 ? 'vuelta registrada' : 'vueltas registradas'}`
        : '1 vuelta = 60 s';
  } else if (snap.mode === 'countdown') {
    stateText =
      snap.status === 'finished'
        ? 'Tiempo cumplido'
        : isRunning
          ? 'Regresiva'
          : snap.status === 'paused'
            ? 'En pausa'
            : 'Regresiva';
    subline = `Total ${formatStopwatchParts(snap.countdownDurationMs).mm}:${formatStopwatchParts(snap.countdownDurationMs).ss}`;
  } else {
    stateText = snap.status === 'finished' ? 'Sesión completa' : snap.intervalPhase === 'work' ? 'Trabajo' : 'Descanso';
    subline = `Serie ${snap.intervalCurrentSet} de ${snap.intervalTotalSets}`;
  }

  const primaryLabel = isRunning
    ? 'Pausar'
    : snap.status === 'paused'
      ? 'Reanudar'
      : snap.status === 'finished'
        ? 'Repetir'
        : 'Iniciar';

  const handleToggle = () => {
    stopwatchSound.playTap(!isRunning);
    onToggle();
  };

  const handleReset = () => {
    stopwatchSound.playTap(false);
    onReset();
  };

  const handleLap = () => {
    stopwatchSound.playTap(true);
    onLap();
  };

  return (
    <div className="rumbo-modern">
      <div className={`timer-shell ${isUrgent ? 'urgent' : ''} ${snap.status === 'finished' ? 'finished' : ''} ${alerting ? 'shaking' : ''}`}>
        <svg className="dial-svg" viewBox="0 0 400 400" aria-hidden="true">
          <circle className={`alert-wave ${alerting ? 'ringing' : ''}`} cx="200" cy="200" r="198" fill="none" stroke="var(--m-danger)" />
          <circle className={`alert-wave ${alerting ? 'ringing-delay' : ''}`} cx="200" cy="200" r="198" fill="none" stroke="var(--m-rest)" />

          {Array.from({ length: 60 }, (_, i) => {
            const rad = ((i * 6 - 90) * Math.PI) / 180;
            const isFive = i % 5 === 0;
            const len = isFive ? 8.5 : 4.5;
            return (
              <line
                key={i}
                x1={(200 + 184 * Math.cos(rad)).toFixed(2)}
                y1={(200 + 184 * Math.sin(rad)).toFixed(2)}
                x2={(200 + (184 - len) * Math.cos(rad)).toFixed(2)}
                y2={(200 + (184 - len) * Math.sin(rad)).toFixed(2)}
                stroke={isFive ? 'var(--m-tick-major)' : 'var(--m-tick-muted)'}
                strokeWidth={isFive ? 1.6 : 1.1}
                strokeLinecap="round"
              />
            );
          })}

          <circle cx="200" cy="200" r={RING_RADIUS} fill="none" stroke="var(--m-ring-track)" strokeWidth="4.5" />
          <circle
            cx="200"
            cy="200"
            r={RING_RADIUS}
            fill="none"
            stroke={strokeColor}
            strokeWidth="4.5"
            strokeLinecap="round"
            transform="rotate(-90 200 200)"
            strokeDasharray={RING_CIRCUMFERENCE.toFixed(2)}
            strokeDashoffset={(RING_CIRCUMFERENCE * (1 - ratio)).toFixed(2)}
          />
          <g transform={`rotate(${(ratio * 360).toFixed(2)} 200 200)`} opacity={ratio <= 0.002 && !isRunning ? 0.35 : 1}>
            <circle cx="200" cy="34" r="5.2" fill={strokeColor} stroke="var(--m-bg-card)" strokeWidth="2.2" />
          </g>
        </svg>

        <div className="dial-content">
          <div
            className="state-label"
            data-state={snap.status}
            data-phase={snap.mode === 'interval' && snap.status !== 'finished' ? snap.intervalPhase : undefined}
          >
            <span className="state-dot" />
            <span>{stateText}</span>
          </div>

          <button
            type="button"
            className="time-main-row"
            aria-label="Ajustar tiempo"
            title="Tocá para ajustar el tiempo"
            onClick={(event) => {
              event.stopPropagation();
              stopwatchSound.playTap(true);
              onEditTime();
            }}
          >
            <span className={`time-digits ${isUrgent || snap.status === 'finished' ? 'urgent' : ''}`}>
              {parts.mm}:{parts.ss}
            </span>
            <span className="time-centis">.{parts.cs}</span>
          </button>

          <div className="time-subline">{subline}</div>

          <div className={`live-adjust-row ${snap.mode === 'countdown' ? '' : 'hidden'}`}>
            {[-15, 15, 30].map((delta) => (
              <button
                key={delta}
                type="button"
                className="adjust-pill"
                onClick={(event) => {
                  event.stopPropagation();
                  stopwatchSound.playTap(delta > 0);
                  onAdjust(delta);
                }}
              >
                {delta > 0 ? `+${delta} s` : `${delta} s`}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="dial-tap-surface"
          aria-label="Iniciar o pausar cronómetro"
          onClick={handleToggle}
        />
      </div>

      <div className="controls-row">
        <button
          type="button"
          className="ctrl-circle"
          title="Reiniciar"
          aria-label="Reiniciar"
          disabled={snap.status === 'idle' && snap.mode === 'stopwatch' && snap.laps.length === 0}
          onClick={handleReset}
        >
          <RotateCcw size={17} />
        </button>

        <button type="button" className={`ctrl-primary ${isRunning ? 'running' : ''}`} onClick={handleToggle}>
          {isRunning ? <Pause size={15} className="fill-current" /> : <Play size={15} className="fill-current" />}
          <span>{primaryLabel}</span>
        </button>

        <button
          type="button"
          className="ctrl-circle"
          title="Marcar vuelta"
          aria-label="Marcar vuelta"
          disabled={!(snap.mode === 'stopwatch' && isRunning)}
          onClick={handleLap}
        >
          <Flag size={16} />
        </button>
      </div>

      <p className="shortcut-hint">Tocá el tiempo para ajustarlo.</p>
    </div>
  );
}
