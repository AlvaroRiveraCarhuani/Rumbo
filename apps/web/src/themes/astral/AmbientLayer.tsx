const FOUR_POINT_STAR =
  'M0 -14L4 -4L14 0L4 4L0 14L-4 4L-14 0L-4 -4Z';

export function AstralAmbientLayer() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Zodiac marks turning over the background wheel at (1370, 200) */}
        <g transform="translate(1370 200)">
          <g className="astral-wheel">
            <circle r="108" stroke="var(--accent)" strokeWidth="2.4" strokeDasharray="3 11" opacity="0.7" />
            <circle cx="0" cy="-108" r="5.5" fill="var(--accent)" opacity="0.85" />
            <circle cx="108" cy="0" r="5.5" fill="var(--accent)" opacity="0.85" />
            <circle cx="0" cy="108" r="5.5" fill="var(--accent)" opacity="0.85" />
            <circle cx="-108" cy="0" r="5.5" fill="var(--accent)" opacity="0.85" />
          </g>
        </g>

        {/* Twinkling constellation along the left border */}
        <g stroke="var(--accent)" strokeWidth="2.2" opacity="0.8">
          <path d="M90 470L126 434L166 452L204 404L244 424" opacity="0.45" />
          <path d="M126 434L148 392L190 380" opacity="0.45" />
          <circle className="astral-twinkle" cx="90" cy="470" r="5.5" fill="var(--accent)" stroke="none" />
          <circle className="astral-twinkle astral-twinkle-2" cx="126" cy="434" r="5" fill="var(--accent)" stroke="none" />
          <circle className="astral-twinkle astral-twinkle-3" cx="166" cy="452" r="5" fill="var(--accent)" stroke="none" />
          <circle className="astral-twinkle astral-twinkle-2" cx="204" cy="404" r="6" fill="var(--accent)" stroke="none" />
          <circle className="astral-twinkle astral-twinkle-3" cx="244" cy="424" r="4.5" fill="var(--accent)" stroke="none" />
          <circle className="astral-twinkle" cx="148" cy="392" r="4.5" fill="var(--accent)" stroke="none" />
          <circle className="astral-twinkle astral-twinkle-2" cx="190" cy="380" r="5" fill="var(--accent)" stroke="none" />
        </g>

        {/* Occasional shooting star across the free upper sky */}
        <g transform="translate(1010 130)">
          <g className="astral-shoot">
            <path d="M0 0L64 -34" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
            <circle r="5.5" fill="var(--accent)" />
          </g>
        </g>

        {/* Ringed planet oscillating in the free lower-left sky */}
        <g transform="translate(430 630)" opacity="0.75">
          <circle r="26" stroke="var(--primary)" strokeWidth="2.4" />
          <g className="astral-ring">
            <ellipse rx="48" ry="13" stroke="var(--accent)" strokeWidth="2.6" />
          </g>
        </g>

        {/* Four-point stars rising from the bottom edge */}
        <g fill="var(--accent)">
          <g transform="translate(620 890)">
            <path className="astral-rise" d={FOUR_POINT_STAR} />
          </g>
          <g transform="translate(980 895)">
            <path className="astral-rise astral-rise-2" d="M0 -11L3 -3L11 0L3 3L0 11L-3 3L-11 0L-3 -3Z" />
          </g>
          <g transform="translate(300 900)">
            <path className="astral-rise astral-rise-3" d="M0 -12L3 -3L12 0L3 3L0 12L-3 3L-12 0L-3 -3Z" />
          </g>
          <g transform="translate(1420 890)">
            <path className="astral-rise astral-rise-4" d="M0 -13L4 -4L13 0L4 4L0 13L-4 4L-13 0L-4 -4Z" />
          </g>
        </g>
      </svg>
    </div>
  );
}

export function AstralNightAmbientLayer() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        {/* Breathing glow over the crescent moon at (820, 190) */}
        <circle
          className="astral-moon-halo"
          cx="820"
          cy="190"
          r="150"
          fill="var(--primary)"
          opacity="0.14"
          style={{ filter: 'blur(24px)' }}
        />

        {/* Golden zodiac marks turning over the night wheel at (1370, 200) */}
        <g transform="translate(1370 200)">
          <g className="astral-wheel">
            <circle r="108" stroke="var(--accent)" strokeWidth="2.6" strokeDasharray="3 11" opacity="0.8" />
            <circle cx="0" cy="-108" r="6" fill="var(--accent)" opacity="0.95" />
            <circle cx="108" cy="0" r="6" fill="var(--accent)" opacity="0.95" />
            <circle cx="0" cy="108" r="6" fill="var(--accent)" opacity="0.95" />
            <circle cx="-108" cy="0" r="6" fill="var(--accent)" opacity="0.95" />
          </g>
        </g>

        {/* Twinkling constellation along the left border (night geometry) */}
        <g stroke="var(--accent)" strokeWidth="2.2" opacity="0.85">
          <path d="M80 460L118 420L160 440L200 388L244 410" opacity="0.45" />
          <path d="M118 420L142 376L188 362" opacity="0.45" />
          <circle className="astral-twinkle" cx="80" cy="460" r="5.5" fill="var(--accent)" stroke="none" />
          <circle className="astral-twinkle astral-twinkle-2" cx="118" cy="420" r="5" fill="var(--accent)" stroke="none" />
          <circle className="astral-twinkle astral-twinkle-3" cx="160" cy="440" r="5" fill="var(--accent)" stroke="none" />
          <circle className="astral-twinkle astral-twinkle-2" cx="200" cy="388" r="6" fill="var(--accent)" stroke="none" />
          <circle className="astral-twinkle astral-twinkle-3" cx="244" cy="410" r="4.5" fill="var(--accent)" stroke="none" />
          <circle className="astral-twinkle" cx="142" cy="376" r="4.5" fill="var(--accent)" stroke="none" />
          <circle className="astral-twinkle astral-twinkle-2" cx="188" cy="362" r="5" fill="var(--accent)" stroke="none" />
        </g>

        {/* Shooting star across the free night sky */}
        <g transform="translate(1040 110)">
          <g className="astral-shoot">
            <path d="M0 0L64 -34" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
            <circle r="5.5" fill="var(--accent)" />
          </g>
        </g>

        {/* Glowing ring oscillating over the background planet at (250, 720) */}
        <g transform="translate(250 720)">
          <g transform="rotate(-22)">
            <g className="astral-ring-night">
              <ellipse rx="156" ry="48" stroke="var(--accent)" strokeWidth="3" />
            </g>
          </g>
        </g>

        {/* Four-point stars rising from the bottom edge */}
        <g fill="var(--accent)">
          <g transform="translate(620 890)">
            <path className="astral-rise" d={FOUR_POINT_STAR} />
          </g>
          <g transform="translate(980 895)">
            <path className="astral-rise astral-rise-2" d="M0 -11L3 -3L11 0L3 3L0 11L-3 3L-11 0L-3 -3Z" />
          </g>
          <g transform="translate(1080 900)">
            <path className="astral-rise astral-rise-3" d="M0 -12L3 -3L12 0L3 3L0 12L-3 3L-12 0L-3 -3Z" />
          </g>
          <g transform="translate(1300 890)">
            <path className="astral-rise astral-rise-4" d="M0 -13L4 -4L13 0L4 4L0 13L-4 4L-13 0L-4 -4Z" />
          </g>
        </g>
      </svg>
    </div>
  );
}
