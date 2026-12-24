import { useEffect, useRef, useState } from 'react';
import { playFlipClack, type FlipClockEdition } from '../focusAudio';
import './focus-instruments.css';

interface FlipSlotState {
  readonly current: string;
  readonly prev: string;
  readonly flipKey: number;
}

function FlipDigit({
  value,
  isMinuteDigit,
  edition,
  soundEnabled,
  minuteClackOnly,
}: {
  readonly value: string;
  readonly isMinuteDigit: boolean;
  readonly edition: FlipClockEdition;
  readonly soundEnabled: boolean;
  readonly minuteClackOnly: boolean;
}) {
  const [slot, setSlot] = useState<FlipSlotState>({ current: value, prev: value, flipKey: 0 });
  const [flipping, setFlipping] = useState(false);
  const timerRef = useRef<number | null>(null);
  const prevValRef = useRef(value);

  useEffect(() => {
    if (prevValRef.current === value) return;
    const prev = prevValRef.current;
    prevValRef.current = value;

    setSlot((s) => ({ current: value, prev, flipKey: s.flipKey + 1 }));
    setFlipping(true);

    if (soundEnabled) {
      if (isMinuteDigit) {
        playFlipClack(edition, true);
      } else if (!minuteClackOnly) {
        playFlipClack(edition, false);
      }
    }

    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setFlipping(false);
    }, 480);
  }, [edition, isMinuteDigit, minuteClackOnly, soundEnabled, value]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <div className={`rf-flap-unit${flipping ? ' is-flipping' : ''}`}>
      <span className="rf-hinge-pin left" aria-hidden="true" />
      <span className="rf-hinge-pin right" aria-hidden="true" />

      <div className="rf-flap-half rf-flap-top-static">
        <span>{slot.current}</span>
      </div>
      <div className="rf-flap-half rf-flap-bot-static">
        <span>{flipping ? slot.prev : slot.current}</span>
        <div className="rf-flap-bot-shadow" />
      </div>

      {flipping && (
        <>
          <div key={`t-${slot.flipKey}`} className="rf-flap-half rf-flap-top-anim">
            <span>{slot.prev}</span>
          </div>
          <div key={`b-${slot.flipKey}`} className="rf-flap-half rf-flap-bot-anim">
            <span>{slot.current}</span>
          </div>
        </>
      )}

      <div className="rf-flap-axle" aria-hidden="true" />
    </div>
  );
}

export interface FlipClockInstrumentProps {
  readonly displaySeconds: number;
  readonly running: boolean;
  readonly isRestPhase: boolean;
  readonly modeLabel: string;
  readonly edition: FlipClockEdition;
  readonly soundEnabled: boolean;
  readonly minutesOnly?: boolean;
  readonly minuteClackOnly?: boolean;
}

export function FlipClockInstrument({
  displaySeconds,
  running,
  isRestPhase,
  modeLabel,
  edition,
  soundEnabled,
  minutesOnly = false,
  minuteClackOnly = true,
}: FlipClockInstrumentProps) {
  const clamped = Math.max(0, Math.floor(displaySeconds));
  const mins = Math.min(99, Math.floor(clamped / 60));
  const secs = clamped % 60;
  const m1 = String(Math.floor(mins / 10));
  const m2 = String(mins % 10);
  const s1 = String(Math.floor(secs / 10));
  const s2 = String(secs % 10);

  return (
    <div
      className="rf-flip-root"
      data-edition={edition}
      data-phase={isRestPhase ? 'rest' : 'focus'}
    >
      <div className="rf-flip-chassis">
        <div className="rf-flip-top">
          <span className="rf-flip-status">
            <span className="rf-led-bezel">
              <span className={`rf-led-dot${running ? ' is-on' : ''}`} />
            </span>
            <span>{modeLabel}</span>
          </span>
          <span>RUMBO · SF-04</span>
        </div>

        <div className={`rf-flap-bay${minutesOnly ? ' is-minutes-only' : ''}`}>
          <div className="rf-bay-glare" aria-hidden="true" />
          <div className="rf-digit-pair">
            <FlipDigit
              value={m1}
              isMinuteDigit
              edition={edition}
              soundEnabled={soundEnabled}
              minuteClackOnly={minuteClackOnly}
            />
            <FlipDigit
              value={m2}
              isMinuteDigit
              edition={edition}
              soundEnabled={soundEnabled}
              minuteClackOnly={minuteClackOnly}
            />
          </div>

          <div className={`rf-colon-stack${running ? ' is-pulsing' : ''}`} aria-hidden="true">
            <span className="rf-colon-dot" />
            <span className="rf-colon-dot" />
          </div>

          <div className="rf-digit-pair rf-seconds-pair">
            <FlipDigit
              value={s1}
              isMinuteDigit={false}
              edition={edition}
              soundEnabled={soundEnabled}
              minuteClackOnly={minuteClackOnly}
            />
            <FlipDigit
              value={s2}
              isMinuteDigit={false}
              edition={edition}
              soundEnabled={soundEnabled}
              minuteClackOnly={minuteClackOnly}
            />
          </div>
        </div>
      </div>

      <div className="rf-chassis-feet" aria-hidden="true">
        <span />
        <span />
      </div>
    </div>
  );
}
