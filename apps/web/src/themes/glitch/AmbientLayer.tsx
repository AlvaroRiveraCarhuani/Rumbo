import { useEffect, useState } from 'react';

const PHRASES = [
  'RUMBO//SIGNAL',
  'ERROR 0x7F: FUTURO',
  'SYNC 2/4 METAS',
  '> cargar_mundo_glitch',
  'REC: avance +1',
] as const;

const PARTICLE_CLASSES = [
  'glitch-p-1',
  'glitch-p-2',
  'glitch-p-3',
  'glitch-p-4',
  'glitch-p-5',
  'glitch-p-6',
  'glitch-p-7',
  'glitch-p-8',
] as const;

function useGlitchTyping(): string {
  const [text, setText] = useState('');

  useEffect(() => {
    let phraseIdx = 0;
    let charIdx = 0;
    let deleting = false;
    let timerId: number;

    const tick = () => {
      const phrase = PHRASES[phraseIdx] ?? PHRASES[0];
      if (!deleting) {
        charIdx += 1;
        setText(phrase.slice(0, charIdx));
        if (charIdx >= phrase.length) {
          deleting = true;
          timerId = window.setTimeout(tick, 1500);
          return;
        }
      } else {
        charIdx -= 1;
        setText(phrase.slice(0, charIdx));
        if (charIdx <= 0) {
          deleting = false;
          phraseIdx = (phraseIdx + 1) % PHRASES.length;
          timerId = window.setTimeout(tick, 380);
          return;
        }
      }
      timerId = window.setTimeout(tick, deleting ? 45 : 100);
    };

    timerId = window.setTimeout(tick, 180);
    return () => window.clearTimeout(timerId);
  }, []);

  return text;
}

function GlitchSignalSvg({
  typed,
  night,
}: {
  readonly typed: string;
  readonly night: boolean;
}) {
  const clipId = night ? 'glitchWindowClipNight' : 'glitchWindowClipDay';
  const mainTextFill = night ? 'var(--primary)' : 'var(--text-primary)';

  return (
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox="0 0 640 360"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="46" y="61" width="156" height="58" />
        </clipPath>
      </defs>

      {/* Live glitch signal text aligned inside the top-left signal window */}
      <g clipPath={`url(#${clipId})`}>
        <text
          x="52"
          y="78"
          fill={mainTextFill}
          opacity="0.7"
          fontFamily="var(--font-body)"
          fontSize="7.4"
          letterSpacing="0.04em"
        >
          RUMBO//SIGNAL
        </text>
        <g className="glitch-text-jitter">
          <text
            x="51"
            y="99"
            fill="var(--accent)"
            opacity="0.72"
            fontFamily="var(--font-body)"
            fontWeight="700"
            fontSize="7.8"
            letterSpacing="0.04em"
          >
            {typed}
          </text>
          <text
            x="53"
            y="99"
            fill="var(--primary)"
            opacity="0.72"
            fontFamily="var(--font-body)"
            fontWeight="700"
            fontSize="7.8"
            letterSpacing="0.04em"
          >
            {typed}
          </text>
          <text
            x="52"
            y="99"
            fill={mainTextFill}
            fontFamily="var(--font-body)"
            fontWeight="700"
            fontSize="7.8"
            letterSpacing="0.04em"
          >
            {typed}
            <tspan className="glitch-cursor-svg" fill="var(--accent)">█</tspan>
          </text>
        </g>
      </g>

      {/* Tracking bar sliding inside the top-right track (430.4, 40 · 171.2×22.4) */}
      <g transform="translate(433.6 41.6)">
        <g className="glitch-track-bar">
          <rect x="-3" y="0" width="31.6" height="19.2" fill="var(--primary)" opacity="0.85" />
          <rect x="4" y="3" width="23.6" height="13.2" fill="var(--accent)" opacity="0.9" />
          <rect x="0" y="5.4" width="25.6" height="8.4" fill="var(--text-primary)" />
          <path
            d="M0 2.2h25.6M0 16.8h25.6"
            stroke="var(--text-primary)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </g>

      {/* Top RGB glitch bands (night only) */}
      {night && (
        <g>
          <rect x="0" y="0" width="640" height="4" fill="var(--accent)" opacity="0.5" />
          <rect x="0" y="6" width="640" height="2" fill="var(--primary)" opacity="0.5" />
        </g>
      )}

      {/* Square status LEDs in bottom-right sockets */}
      <g>
        <rect className="glitch-led glitch-led-a" x="564.8" y="310.4" width="8" height="8" fill="var(--primary)" />
        <rect className="glitch-led glitch-led-b" x="579.2" y="310.4" width="8" height="8" fill="var(--accent)" />
        <rect className="glitch-led glitch-led-c" x="593.6" y="310.4" width="8" height="8" fill="var(--primary)" />
      </g>
    </svg>
  );
}

export function GlitchAmbientLayer() {
  const typed = useGlitchTyping();

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <GlitchSignalSvg typed={typed} night={false} />

      {/* Rising RGB pixel shards */}
      {PARTICLE_CLASSES.map((className) => (
        <span key={className} className={`glitch-shard ${className}`} />
      ))}
    </div>
  );
}

export function GlitchNightAmbientLayer() {
  const typed = useGlitchTyping();

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <GlitchSignalSvg typed={typed} night />

      {/* Stepped CRT scan sweep */}
      <div className="glitch-scan" />

      {/* Falling neon data blocks */}
      {PARTICLE_CLASSES.map((className) => (
        <span key={className} className={`glitch-block ${className}`} />
      ))}
    </div>
  );
}
