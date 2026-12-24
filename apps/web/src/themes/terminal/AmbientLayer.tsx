import { useEffect, useState } from 'react';

const PHRASES = [
  'abrir meta: entrenar fuerza',
  'marcar 2/4 submetas',
  "echo 'racha +1'",
  'guardar sesion...',
  'git commit -m "avance"',
] as const;

const GLYPHS = ['0', '1', '>', '#', '$', 'A', 'F', '7'] as const;

const PARTICLE_CLASSES = [
  'term-p-1',
  'term-p-2',
  'term-p-3',
  'term-p-4',
  'term-p-5',
  'term-p-6',
  'term-p-7',
  'term-p-8',
] as const;

function useTypingPrompt(): string {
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
          timerId = window.setTimeout(tick, 1600);
          return;
        }
      } else {
        charIdx -= 1;
        setText(phrase.slice(0, charIdx));
        if (charIdx <= 0) {
          deleting = false;
          phraseIdx = (phraseIdx + 1) % PHRASES.length;
          timerId = window.setTimeout(tick, 420);
          return;
        }
      }
      timerId = window.setTimeout(tick, deleting ? 45 : 105);
    };

    timerId = window.setTimeout(tick, 200);
    return () => window.clearTimeout(timerId);
  }, []);

  return text;
}

export function TerminalAmbientLayer() {
  const typed = useTypingPrompt();

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Live typing prompt aligned with the top-left terminal window (38.4, 38.4 · 168×84) */}
        <g clipPath="url(#termWindowClipDay)">
          <defs>
            <clipPath id="termWindowClipDay">
              <rect x="44" y="42" width="156" height="76" />
            </clipPath>
          </defs>
          <text
            x="48"
            y="68"
            fill="var(--primary)"
            opacity="0.72"
            fontFamily="var(--font-body)"
            fontSize="7.4"
          >
            &gt; rumbo --hoy
          </text>
          <text
            x="48"
            y="88"
            fill="var(--primary)"
            fontFamily="var(--font-body)"
            fontSize="7.4"
          >
            {typed}
            <tspan className="term-cursor-svg">█</tspan>
          </text>
        </g>

        {/* Print head carriage sliding along the top-right rail */}
        <g transform="translate(440 38.4)">
          <g className="term-carriage">
            <rect
              x="-11"
              y="-13"
              width="22"
              height="24"
              rx="2"
              stroke="var(--primary)"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M-6 -13v-5h12v5M-5 11v4M5 11v4"
              stroke="var(--primary)"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M0 1v6M-4 7h8"
              stroke="var(--accent)"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* Status LEDs in the bottom-right socket positions */}
        <g>
          <circle className="term-led term-led-a" cx="564" cy="314.4" r="5.5" fill="var(--primary)" />
          <circle className="term-led term-led-b" cx="578.4" cy="314.4" r="5.5" fill="var(--accent)" />
          <circle className="term-led term-led-c" cx="592.8" cy="314.4" r="5.5" fill="var(--primary)" />
        </g>
      </svg>

      {/* Rising ink square marks */}
      {PARTICLE_CLASSES.map((className) => (
        <span key={className} className={`term-ink-mote ${className}`} />
      ))}
    </div>
  );
}

export function TerminalNightAmbientLayer() {
  const typed = useTypingPrompt();

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Live typing prompt aligned with the top-left CRT window */}
        <g clipPath="url(#termWindowClipNight)">
          <defs>
            <clipPath id="termWindowClipNight">
              <rect x="44" y="42" width="156" height="76" />
            </clipPath>
          </defs>
          <text
            x="48"
            y="68"
            fill="var(--primary)"
            opacity="0.72"
            fontFamily="var(--font-body)"
            fontSize="7.4"
          >
            &gt; rumbo --hoy
          </text>
          <text
            x="48"
            y="88"
            fill="var(--primary)"
            fontFamily="var(--font-body)"
            fontSize="7.4"
          >
            {typed}
            <tspan className="term-cursor-svg" fill="var(--accent)">█</tspan>
          </text>
        </g>

        {/* Status LEDs in the bottom-right socket positions */}
        <g>
          <circle className="term-led term-led-a" cx="564" cy="314.4" r="5.5" fill="var(--primary)" />
          <circle className="term-led term-led-b" cx="578.4" cy="314.4" r="5.5" fill="var(--accent)" />
          <circle className="term-led term-led-c" cx="592.8" cy="314.4" r="5.5" fill="var(--primary)" />
        </g>
      </svg>

      {/* CRT phosphor scan sweep */}
      <div className="term-scan" />

      {/* Falling phosphor glyphs */}
      {PARTICLE_CLASSES.map((className, index) => (
        <span key={className} className={`term-glyph ${className}`}>
          {GLYPHS[index % GLYPHS.length]}
        </span>
      ))}
    </div>
  );
}
