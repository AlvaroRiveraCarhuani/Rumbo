import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { StopwatchSnapshot } from './useStopwatchEngine';
import { stopwatchSound, useStopwatchSound } from './soundEngine';

export type SportShellColor = 'obsidian' | 'yellow' | 'cobalt' | 'crimson';

const SHELL_VARS: Readonly<Record<SportShellColor, Readonly<Record<string, string>>>> = {
  obsidian: {
    '--shell-top': '#3e4249',
    '--shell-mid': '#272a2f',
    '--shell-bot': '#16181c',
    '--shell-stroke': '#111316',
    '--shell-highlight': 'rgba(255, 255, 255, 0.14)',
    '--pusher-top': '#464b53',
    '--pusher-bot': '#1c1e22',
    '--face-ring': '#1d2024',
    '--face-plate': '#22262c',
    '--face-accent': '#e8b339',
    '--cord-base': '#181a1d',
    '--cord-weave': '#383d46',
  },
  yellow: {
    '--shell-top': '#ffe033',
    '--shell-mid': '#f5c400',
    '--shell-bot': '#c99700',
    '--shell-stroke': '#8f6b00',
    '--shell-highlight': 'rgba(255, 255, 255, 0.48)',
    '--pusher-top': '#34383e',
    '--pusher-bot': '#141619',
    '--face-ring': '#181a1d',
    '--face-plate': '#121417',
    '--face-accent': '#ffd426',
    '--cord-base': '#181a1d',
    '--cord-weave': '#383d46',
  },
  cobalt: {
    '--shell-top': '#3b6fd8',
    '--shell-mid': '#244da6',
    '--shell-bot': '#15316e',
    '--shell-stroke': '#0e224d',
    '--shell-highlight': 'rgba(255, 255, 255, 0.28)',
    '--pusher-top': '#3b4048',
    '--pusher-bot': '#17191d',
    '--face-ring': '#161c26',
    '--face-plate': '#1b222e',
    '--face-accent': '#60a5fa',
    '--cord-base': '#181a1d',
    '--cord-weave': '#383d46',
  },
  crimson: {
    '--shell-top': '#d94141',
    '--shell-mid': '#a82424',
    '--shell-bot': '#6e1414',
    '--shell-stroke': '#4d0d0d',
    '--shell-highlight': 'rgba(255, 255, 255, 0.25)',
    '--pusher-top': '#3a3f47',
    '--pusher-bot': '#16181c',
    '--face-ring': '#1c1819',
    '--face-plate': '#211c1d',
    '--face-accent': '#fbbf24',
    '--cord-base': '#181a1d',
    '--cord-weave': '#383d46',
  },
};

const DIGIT_SEGMENTS: Readonly<Record<string, readonly number[]>> = {
  0: [1, 1, 1, 1, 1, 1, 0],
  1: [0, 1, 1, 0, 0, 0, 0],
  2: [1, 1, 0, 1, 1, 0, 1],
  3: [1, 1, 1, 1, 0, 0, 1],
  4: [0, 1, 1, 0, 0, 1, 1],
  5: [1, 0, 1, 1, 0, 1, 1],
  6: [1, 0, 1, 1, 1, 1, 1],
  7: [1, 1, 1, 0, 0, 0, 0],
  8: [1, 1, 1, 1, 1, 1, 1],
  9: [1, 1, 1, 1, 0, 1, 1],
};

const SEG_POLYS: readonly string[] = [
  '4,2 20,2 17,6 7,6',
  '21,3 23,5 21,18 19,19 17,17 18,7',
  '19,21 21,22 19,35 17,37 15,33 17,23',
  '4,38 16,38 14,34 6,34',
  '3,21 5,23 4,33 1,36 0,34 1,22',
  '5,3 7,7 6,17 3,19 1,18 3,5',
  '4,20 7,17.8 16,17.8 18.5,20 15.8,22.2 6.8,22.2',
];

const LCD_SLOTS: readonly { readonly x: number; readonly y: number; readonly scale: number }[] = [
  { x: 4, y: 0, scale: 0.96 },
  { x: 31, y: 0, scale: 0.96 },
  { x: 69, y: 0, scale: 0.96 },
  { x: 96, y: 0, scale: 0.96 },
  { x: 132, y: 12, scale: 0.66 },
  { x: 151, y: 12, scale: 0.66 },
];

const BEZEL_CIRCUMFERENCE = 2 * Math.PI * 114;

interface LanyardPoint {
  x: number;
  y: number;
  ox: number;
  oy: number;
}

interface SportStopwatchProps {
  readonly snap: StopwatchSnapshot;
  readonly shell?: SportShellColor;
  readonly previewMs?: number | null;
  readonly onToggle: () => void;
  readonly onSecondary: () => void;
  readonly onCycleTime: () => void;
  readonly onEditTime: () => void;
}

function buildSmoothPath(points: readonly LanyardPoint[]): string {
  if (points.length < 2) return '';
  let d = `M ${points[0]!.x.toFixed(1)} ${points[0]!.y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i]!;
    const next = points[i + 1]!;
    const xc = (p.x + next.x) * 0.5;
    const yc = (p.y + next.y) * 0.5;
    d += ` Q ${p.x.toFixed(1)} ${p.y.toFixed(1)}, ${xc.toFixed(1)} ${yc.toFixed(1)}`;
  }
  const last = points[points.length - 1]!;
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

export function SportStopwatch({
  snap,
  shell = 'obsidian',
  previewMs = null,
  onToggle,
  onSecondary,
  onCycleTime,
  onEditTime,
}: SportStopwatchProps) {
  const [backlight, setBacklight] = useState(false);
  const [alerting, setAlerting] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const cordHitRef = useRef<SVGPathElement | null>(null);
  const cordBaseRef = useRef<SVGPathElement | null>(null);
  const cordWeaveARef = useRef<SVGPathElement | null>(null);
  const cordWeaveBRef = useRef<SVGPathElement | null>(null);
  const tailARef = useRef<SVGPathElement | null>(null);
  const tailAWeaveRef = useRef<SVGPathElement | null>(null);
  const tailBRef = useRef<SVGPathElement | null>(null);
  const tailBWeaveRef = useRef<SVGPathElement | null>(null);
  const claspRef = useRef<SVGGElement | null>(null);
  const kickRef = useRef<((impulseX: number, impulseY?: number) => void) | null>(null);

  const { settings: soundSettings } = useStopwatchSound();
  const displayMs = previewMs ?? snap.displayMs;
  const mins = Math.floor(displayMs / 60_000) % 100;
  const secs = Math.floor(displayMs / 1000) % 60;
  const centis = Math.floor((displayMs % 1000) / 10);
  const digits = [
    Math.floor(mins / 10),
    mins % 10,
    Math.floor(secs / 10),
    secs % 10,
    Math.floor(centis / 10),
    centis % 10,
  ];
  const colonVisible =
    previewMs !== null || snap.status !== 'running' || displayMs % 1000 < 550;

  let ratio = 0;
  let arcColor = 'var(--face-accent)';
  if (previewMs !== null) {
    ratio = 1;
  } else if (snap.mode === 'stopwatch') {
    ratio = ((displayMs / 1000) % 60) / 60;
    if (displayMs > 0 && ratio === 0) ratio = 1;
  } else {
    const total = Math.max(1, snap.totalTargetMs);
    ratio = Math.min(1, Math.max(0, displayMs / total));
    if (snap.status === 'finished' || (snap.status === 'running' && displayMs <= 5000)) {
      arcColor = '#ef4444';
    } else if (snap.mode === 'interval' && snap.intervalPhase === 'rest') {
      arcColor = '#f59e0b';
    }
  }

  // Backlight keyboard shortcut (B)
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)
      ) {
        return;
      }
      if (event.key.toLowerCase() === 'b') {
        event.preventDefault();
        setBacklight((prev) => !prev);
        stopwatchSound.playButtonBeep(1800);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  // Finish alert (shockwave + shake + lanyard kick)
  useEffect(() => {
    if (snap.finishAlertId === 0) return;
    setAlerting(false);
    const raf = window.requestAnimationFrame(() => setAlerting(true));
    kickRef.current?.(5.5, -1.5);
    const timer = window.setTimeout(() => setAlerting(false), 1500);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [snap.finishAlertId]);

  // Interactive Verlet lanyard physics
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const numPoints = 19;
    const segLen = 18.5;
    const gravity = 0.62;
    const damping = 0.986;
    const baseLeft = { x: 205, y: 392 };
    const baseRight = { x: 235, y: 392 };
    const pts: LanyardPoint[] = [];
    for (let i = 0; i < numPoints; i++) {
      const t = i / (numPoints - 1);
      const angle = Math.PI * t;
      const x = 220 - Math.cos(angle) * 28 - Math.sin(angle) * 32;
      const y = 392 + Math.sin(angle) * 124;
      pts.push({ x, y, ox: x, oy: y });
    }
    const makeChain = (sx: number, sy: number, count: number, len: number): LanyardPoint[] => {
      const arr: LanyardPoint[] = [];
      for (let i = 0; i < count; i++) {
        arr.push({ x: sx - i * 4, y: sy + i * len, ox: sx - i * 4, oy: sy + i * len });
      }
      return arr;
    };
    const tailA = makeChain(pts[6]!.x, pts[6]!.y, 6, 11);
    const tailB = makeChain(pts[6]!.x, pts[6]!.y, 5, 10.5);

    let grabbed: { list: LanyardPoint[]; index: number } | null = null;
    const pointerSvg = { x: 220, y: 460 };
    const prevPointerSvg = { x: 220, y: 460 };

    const clientToSvg = (clientX: number, clientY: number) => {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const ctm = svg.getScreenCTM();
      if (!ctm) return { x: 220, y: 450 };
      const res = pt.matrixTransform(ctm.inverse());
      return { x: res.x, y: res.y };
    };

    const findClosestNode = (x: number, y: number, maxDist = 42) => {
      let best: { list: LanyardPoint[]; index: number } | null = null;
      let bestD = maxDist;
      for (let i = 1; i < pts.length - 1; i++) {
        const d = Math.hypot(pts[i]!.x - x, pts[i]!.y - y);
        if (d < bestD) {
          bestD = d;
          best = { list: pts, index: i };
        }
      }
      for (let i = 1; i < tailA.length; i++) {
        const d = Math.hypot(tailA[i]!.x - x, tailA[i]!.y - y);
        if (d < bestD) {
          bestD = d;
          best = { list: tailA, index: i };
        }
      }
      return best;
    };

    const startGrab = (event: PointerEvent) => {
      const pos = clientToSvg(event.clientX, event.clientY);
      const hit = findClosestNode(pos.x, pos.y, 48);
      if (!hit) return;
      event.preventDefault();
      grabbed = hit;
      pointerSvg.x = pos.x;
      pointerSvg.y = pos.y;
      cordHitRef.current?.classList.add('grabbing');
      claspRef.current?.classList.add('grabbing');
    };

    const hitEl = cordHitRef.current;
    const claspEl = claspRef.current;
    hitEl?.addEventListener('pointerdown', startGrab);
    claspEl?.addEventListener('pointerdown', startGrab);

    const handleMove = (event: PointerEvent) => {
      const pos = clientToSvg(event.clientX, event.clientY);
      const vx = pos.x - prevPointerSvg.x;
      const vy = pos.y - prevPointerSvg.y;
      prevPointerSvg.x = pos.x;
      prevPointerSvg.y = pos.y;
      pointerSvg.x = pos.x;
      pointerSvg.y = pos.y;

      if (grabbed) return;
      const speed = Math.hypot(vx, vy);
      if (speed > 1.5 && pos.y > 380) {
        for (let i = 2; i < pts.length - 2; i++) {
          const p = pts[i]!;
          const d = Math.hypot(p.x - pos.x, p.y - pos.y);
          if (d < 34) {
            const factor = (1 - d / 34) * 0.22;
            p.ox -= Math.max(-9, Math.min(9, vx * factor));
            p.oy -= Math.max(-9, Math.min(9, vy * factor));
          }
        }
      }
    };

    const releaseGrab = () => {
      if (!grabbed) return;
      grabbed = null;
      cordHitRef.current?.classList.remove('grabbing');
      claspRef.current?.classList.remove('grabbing');
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', releaseGrab);
    window.addEventListener('pointercancel', releaseGrab);

    kickRef.current = (impulseX: number, impulseY = 0) => {
      for (let i = 2; i < pts.length - 2; i++) {
        const p = pts[i]!;
        const weight = Math.sin((i / (pts.length - 1)) * Math.PI);
        p.ox -= impulseX * weight * (0.6 + Math.random() * 0.5);
        p.oy -= impulseY * weight;
      }
    };

    const solveTail = (chain: LanyardPoint[], rootX: number, rootY: number, len: number) => {
      chain[0]!.x = rootX;
      chain[0]!.y = rootY;
      for (let i = 0; i < chain.length - 1; i++) {
        const a = chain[i]!;
        const b = chain[i + 1]!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const diff = (dist - len) / dist;
        const aPinned = i === 0;
        const bPinned = !!grabbed && grabbed.list === chain && grabbed.index === i + 1;
        if (!aPinned && !bPinned) {
          a.x += dx * diff * 0.5;
          a.y += dy * diff * 0.5;
          b.x -= dx * diff * 0.5;
          b.y -= dy * diff * 0.5;
        } else if (!bPinned) {
          b.x -= dx * diff;
          b.y -= dy * diff;
        }
        if (b.y > 550) b.y = 550;
      }
    };

    const render = () => {
      const dLoop = buildSmoothPath(pts);
      cordHitRef.current?.setAttribute('d', dLoop);
      cordBaseRef.current?.setAttribute('d', dLoop);
      cordWeaveARef.current?.setAttribute('d', dLoop);
      cordWeaveBRef.current?.setAttribute('d', dLoop);
      const dA = buildSmoothPath(tailA);
      tailARef.current?.setAttribute('d', dA);
      tailAWeaveRef.current?.setAttribute('d', dA);
      const dB = buildSmoothPath(tailB);
      tailBRef.current?.setAttribute('d', dB);
      tailBWeaveRef.current?.setAttribute('d', dB);
      const cLeft = pts[2]!;
      const cRight = pts[pts.length - 3]!;
      const cx = (cLeft.x + cRight.x) * 0.5;
      const cy = (cLeft.y + cRight.y) * 0.5;
      const angle = (Math.atan2(cRight.y - cLeft.y, cRight.x - cLeft.x) * 180) / Math.PI;
      claspRef.current?.setAttribute(
        'transform',
        `translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${angle.toFixed(1)})`,
      );
    };

    const step = () => {
      for (let i = 1; i < pts.length - 1; i++) {
        const p = pts[i]!;
        const vx = (p.x - p.ox) * damping;
        const vy = (p.y - p.oy) * damping;
        p.ox = p.x;
        p.oy = p.y;
        p.x += vx;
        p.y += vy + gravity;
      }
      [tailA, tailB].forEach((chain) => {
        for (let i = 1; i < chain.length; i++) {
          const p = chain[i]!;
          const vx = (p.x - p.ox) * 0.978;
          const vy = (p.y - p.oy) * 0.978;
          p.ox = p.x;
          p.oy = p.y;
          p.x += vx;
          p.y += vy + gravity * 0.72;
        }
      });

      for (let iter = 0; iter < 8; iter++) {
        pts[0]!.x = baseLeft.x;
        pts[0]!.y = baseLeft.y;
        pts[pts.length - 1]!.x = baseRight.x;
        pts[pts.length - 1]!.y = baseRight.y;

        if (grabbed) {
          const gp = grabbed.list[grabbed.index]!;
          gp.x = pointerSvg.x;
          gp.y = Math.max(360, Math.min(552, pointerSvg.y));
        }

        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i]!;
          const b = pts[i + 1]!;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.001;
          const diff = (dist - segLen) / dist;
          const aPinned =
            i === 0 || (!!grabbed && grabbed.list === pts && grabbed.index === i);
          const bPinned =
            i + 1 === pts.length - 1 ||
            (!!grabbed && grabbed.list === pts && grabbed.index === i + 1);
          if (!aPinned && !bPinned) {
            a.x += dx * diff * 0.5;
            a.y += dy * diff * 0.5;
            b.x -= dx * diff * 0.5;
            b.y -= dy * diff * 0.5;
          } else if (!aPinned) {
            a.x += dx * diff;
            a.y += dy * diff;
          } else if (!bPinned) {
            b.x -= dx * diff;
            b.y -= dy * diff;
          }
        }

        const cLeft = pts[2]!;
        const cRight = pts[pts.length - 3]!;
        const cdx = cRight.x - cLeft.x;
        const cdy = cRight.y - cLeft.y;
        const cdist = Math.hypot(cdx, cdy) || 0.001;
        if (cdist > 18) {
          const cdiff = ((cdist - 18) / cdist) * 0.42;
          cLeft.x += cdx * cdiff;
          cLeft.y += cdy * cdiff;
          cRight.x -= cdx * cdiff;
          cRight.y -= cdy * cdiff;
        }

        for (let i = 1; i < pts.length - 1; i++) {
          const p = pts[i]!;
          if (p.y > 548) p.y = 548;
          if (p.x < 16) p.x = 16;
          if (p.x > 424) p.x = 424;
        }

        const knot = pts[6]!;
        solveTail(tailA, knot.x, knot.y, 11);
        solveTail(tailB, knot.x + 3, knot.y - 2, 10);
      }

      render();
    };

    let rafId = 0;
    const loop = () => {
      step();
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', releaseGrab);
      window.removeEventListener('pointercancel', releaseGrab);
      hitEl?.removeEventListener('pointerdown', startGrab);
      claspEl?.removeEventListener('pointerdown', startGrab);
      kickRef.current = null;
    };
  }, []);

  const stateText =
    snap.status === 'finished'
      ? 'TIEMPO CUMPLIDO'
      : snap.status === 'running'
        ? snap.mode === 'interval'
          ? snap.intervalPhase === 'work'
            ? 'TRABAJO'
            : 'DESCANSO'
          : 'EN CURSO'
        : snap.status === 'paused'
          ? 'PAUSA'
          : 'LISTO';
  const phaseText =
    snap.mode === 'interval'
      ? snap.intervalPhase === 'work'
        ? 'WORK'
        : 'REST'
      : snap.status === 'running'
        ? 'RUN'
        : 'STOP';
  const extraText =
    snap.mode === 'interval'
      ? `SET ${snap.intervalCurrentSet}/${snap.intervalTotalSets}`
      : snap.mode === 'stopwatch' && snap.laps.length > 0
        ? `LAP ${String(snap.laps.length).padStart(2, '0')}`
        : '1/100S';

  const styleVars = SHELL_VARS[shell] as CSSProperties;

  return (
    <div className="rumbo-sport flex flex-col items-center gap-1" style={styleVars}>
      <svg
        ref={svgRef}
        className="sport-svg"
        viewBox="0 0 440 560"
        role="img"
        aria-label="Cronómetro deportivo digital interactivo con cordón físico"
      >
        <defs>
          <linearGradient id="sportShellGrad" x1="18%" y1="4%" x2="82%" y2="96%">
            <stop offset="0%" stopColor="var(--shell-top)" />
            <stop offset="48%" stopColor="var(--shell-mid)" />
            <stop offset="100%" stopColor="var(--shell-bot)" />
          </linearGradient>
          <radialGradient id="sportFaceGrad" cx="46%" cy="34%" r="68%">
            <stop offset="0%" stopColor="#31363f" />
            <stop offset="68%" stopColor="var(--face-plate)" />
            <stop offset="100%" stopColor="#111316" />
          </radialGradient>
          <linearGradient id="sportPusherGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--pusher-top)" />
            <stop offset="100%" stopColor="var(--pusher-bot)" />
          </linearGradient>
          <linearGradient id="sportLcdNormal" x1="0%" y1="0%" x2="18%" y2="100%">
            <stop offset="0%" stopColor="#c9d2be" />
            <stop offset="48%" stopColor="#bcc6b0" />
            <stop offset="100%" stopColor="#aeb8a1" />
          </linearGradient>
          <linearGradient id="sportLcdBacklight" x1="0%" y1="0%" x2="18%" y2="100%">
            <stop offset="0%" stopColor="#8ff3d7" />
            <stop offset="50%" stopColor="#6ce2c5" />
            <stop offset="100%" stopColor="#53cdb0" />
          </linearGradient>
          <linearGradient id="sportLcdGlass" x1="0%" y1="0%" x2="70%" y2="85%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
            <stop offset="38%" stopColor="#ffffff" stopOpacity="0.06" />
            <stop offset="42%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.08" />
          </linearGradient>
          <filter id="sportLcdInset" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="2" stdDeviation="2.2" floodColor="#000000" floodOpacity="0.45" />
          </filter>
          <filter id="sportCordShadow" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="3" dy="8" stdDeviation="4.5" floodColor="#000000" floodOpacity="0.3" />
          </filter>
          <linearGradient id="sportClaspGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3c4048" />
            <stop offset="50%" stopColor="#22252b" />
            <stop offset="100%" stopColor="#131518" />
          </linearGradient>
        </defs>

        <circle
          className={`shock-ring ${alerting ? 'ringing' : ''}`}
          cx="220"
          cy="218"
          r="165"
          fill="none"
          stroke="#dc2626"
        />
        <circle
          className={`shock-ring ${alerting ? 'ringing-delay' : ''}`}
          cx="220"
          cy="218"
          r="165"
          fill="none"
          stroke="#f59e0b"
        />

        {/* Interactive lanyard with Verlet physics */}
        <g filter="url(#sportCordShadow)">
          <path
            ref={cordHitRef}
            className="lanyard-hit"
            fill="none"
            stroke="transparent"
            strokeWidth="34"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            ref={cordBaseRef}
            fill="none"
            stroke="var(--cord-base)"
            strokeWidth="11.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            pointerEvents="none"
          />
          <path
            ref={cordWeaveARef}
            fill="none"
            stroke="var(--cord-weave)"
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="2.6 5.2"
            pointerEvents="none"
          />
          <path
            ref={cordWeaveBRef}
            fill="none"
            stroke="#0c0d0f"
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="2.2 5.6"
            strokeDashoffset="3.2"
            pointerEvents="none"
          />
          <path ref={tailARef} fill="none" stroke="var(--cord-base)" strokeWidth="7.5" strokeLinecap="round" pointerEvents="none" />
          <path ref={tailAWeaveRef} fill="none" stroke="var(--cord-weave)" strokeWidth="5" strokeLinecap="round" strokeDasharray="2 4.2" pointerEvents="none" />
          <path ref={tailBRef} fill="none" stroke="var(--cord-base)" strokeWidth="7.5" strokeLinecap="round" pointerEvents="none" />
          <path ref={tailBWeaveRef} fill="none" stroke="var(--cord-weave)" strokeWidth="5" strokeLinecap="round" strokeDasharray="2 4.2" pointerEvents="none" />
          <g ref={claspRef} className="lanyard-hit" transform="translate(220, 442)">
            <rect x="-24" y="-17" width="48" height="34" rx="7" fill="url(#sportClaspGrad)" stroke="#0d0f12" strokeWidth="1.3" />
            <rect x="-21" y="-14" width="42" height="28" rx="5" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.9" />
            <circle cx="0" cy="0" r="10.5" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1.1" />
            <path d="M -6 -2 Q -3 -5 0 -2 T 6 -2 M -6 3 Q -3 0 0 3 T 6 3" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        </g>

        {/* Watch body */}
        <g className={`watch-body ${alerting ? 'shaking' : ''}`}>
          <g
            className="phys-btn btn-mode"
            role="button"
            tabIndex={0}
            aria-label="Cambiar al siguiente tiempo guardado"
            onClick={() => {
              stopwatchSound.playButtonBeep(1650);
              onCycleTime();
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                stopwatchSound.playButtonBeep(1650);
                onCycleTime();
              }
            }}
          >
            <rect x="200" y="34" width="40" height="22" rx="6" fill="url(#sportPusherGrad)" stroke="#111316" strokeWidth="1.2" />
            <line x1="208" y1="39" x2="232" y2="39" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" strokeLinecap="round" />
          </g>

          <g
            className="phys-btn btn-left"
            role="button"
            tabIndex={0}
            aria-label="Botón izquierdo: vuelta o reiniciar"
            onClick={() => {
              stopwatchSound.playButtonBeep(2100);
              onSecondary();
            }}
          >
            <g transform="translate(108, 72) rotate(-38)">
              <rect x="-28" y="-11" width="56" height="24" rx="7" fill="url(#sportPusherGrad)" stroke="#101215" strokeWidth="1.3" />
              {[-18, -9, 0, 9, 18].map((x) => (
                <line key={x} x1={x} y1="-6" x2={x} y2="2" stroke="rgba(255,255,255,0.2)" strokeWidth="1.6" strokeLinecap="round" />
              ))}
            </g>
          </g>

          <g
            className="phys-btn btn-right"
            role="button"
            tabIndex={0}
            aria-label="Botón derecho: iniciar o pausar"
            onClick={() => {
              stopwatchSound.playButtonBeep(2400);
              onToggle();
            }}
          >
            <g transform="translate(332, 72) rotate(38)">
              <rect x="-28" y="-11" width="56" height="24" rx="7" fill="url(#sportPusherGrad)" stroke="#101215" strokeWidth="1.3" />
              {[-18, -9, 0, 9, 18].map((x) => (
                <line key={x} x1={x} y1="-6" x2={x} y2="2" stroke="rgba(255,255,255,0.2)" strokeWidth="1.6" strokeLinecap="round" />
              ))}
            </g>
          </g>

          <path
            d="M 185 362 L 255 362 L 248 394 C 246 402, 238 406, 220 406 C 202 406, 194 402, 192 394 Z"
            fill="url(#sportShellGrad)"
            stroke="var(--shell-stroke)"
            strokeWidth="1.5"
          />
          <rect x="200" y="384" width="40" height="11" rx="5.5" fill="#0d0f12" stroke="rgba(255,255,255,0.12)" strokeWidth="0.9" />

          <path
            d="M 220 48 C 256 48, 280 54, 304 64 C 334 76, 360 100, 372 134 C 386 174, 384 226, 366 276 C 350 322, 316 358, 274 374 C 256 381, 240 384, 220 384 C 200 384, 184 381, 166 374 C 124 358, 90 322, 74 276 C 56 226, 54 174, 68 134 C 80 100, 106 76, 136 64 C 160 54, 184 48, 220 48 Z"
            fill="url(#sportShellGrad)"
            stroke="var(--shell-stroke)"
            strokeWidth="2"
          />
          <path d="M 76 168 C 68 202, 72 240, 86 274" fill="none" stroke="var(--shell-highlight)" strokeWidth="3" strokeLinecap="round" />
          <path d="M 364 168 C 372 202, 368 240, 354 274" fill="none" stroke="rgba(0,0,0,0.26)" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 132 69 C 164 56, 192 52, 220 52 C 248 52, 276 56, 308 69" fill="none" stroke="var(--shell-highlight)" strokeWidth="2.6" strokeLinecap="round" />

          <circle cx="220" cy="212" r="134" fill="var(--face-ring)" stroke="rgba(0,0,0,0.45)" strokeWidth="2.5" />
          <circle cx="220" cy="212" r="126" fill="url(#sportFaceGrad)" stroke="rgba(255,255,255,0.09)" strokeWidth="1" />

          {Array.from({ length: 60 }, (_, i) => {
            const rad = ((i * 6 - 90) * Math.PI) / 180;
            const isFive = i % 5 === 0;
            const r1 = 124;
            const r2 = isFive ? 117.5 : 120.2;
            return (
              <line
                key={i}
                x1={(220 + r1 * Math.cos(rad)).toFixed(2)}
                y1={(212 + r1 * Math.sin(rad)).toFixed(2)}
                x2={(220 + r2 * Math.cos(rad)).toFixed(2)}
                y2={(212 + r2 * Math.sin(rad)).toFixed(2)}
                stroke={isFive ? 'rgba(255,255,255,0.48)' : 'rgba(255,255,255,0.2)'}
                strokeWidth={isFive ? 1.6 : 0.9}
                strokeLinecap="round"
              />
            );
          })}

          <path d="M 118 190 A 104 104 0 0 1 176 118" fill="none" stroke="#3b82f6" strokeWidth="5.5" strokeLinecap="round" opacity="0.88" />
          <path d="M 186 114 A 104 104 0 0 1 254 114" fill="none" stroke="#eab308" strokeWidth="5.5" strokeLinecap="round" opacity="0.9" />
          <path d="M 264 118 A 104 104 0 0 1 322 190" fill="none" stroke="#ef4444" strokeWidth="5.5" strokeLinecap="round" opacity="0.88" />

          <circle cx="220" cy="212" r="114" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3.2" />
          <circle
            cx="220"
            cy="212"
            r="114"
            fill="none"
            stroke={arcColor}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeDasharray={BEZEL_CIRCUMFERENCE.toFixed(2)}
            strokeDashoffset={(BEZEL_CIRCUMFERENCE * (1 - ratio)).toFixed(2)}
            transform="rotate(-90 220 212)"
          />

          <g fontFamily="var(--font-mono)" fill="#e8ecef" textAnchor="middle" pointerEvents="none">
            <text x="220" y="131" fontSize="9.5" fontWeight="700" letterSpacing="1.2" fill="var(--face-accent)">TIEMPO</text>
            <text x="155" y="148" fontSize="9" fontWeight="600" letterSpacing="0.6" transform="rotate(-34 155 148)">LAP / RESET</text>
            <text x="285" y="148" fontSize="9" fontWeight="600" letterSpacing="0.6" transform="rotate(34 285 148)">START / STOP</text>
            <text x="220" y="158" fontFamily="var(--font-display)" fontSize="14" fontWeight="700" letterSpacing="0.8" fill="var(--face-accent)">Rumbo</text>
            <text x="220" y="170" fontSize="7.2" letterSpacing="1.2" fill="rgba(255,255,255,0.52)">CHRONO 1/100 · PRO</text>
            <text x="220" y="286" fontSize="9.5" fontWeight="600" letterSpacing="1.5" fill="rgba(255,255,255,0.72)">WATER ◆ RESIST</text>
            <text x="220" y="302" fontSize="8.5" fontWeight="700" letterSpacing="1.4" fill="var(--face-accent)">RS-60</text>
          </g>

          <g
            className="phys-btn"
            role="button"
            tabIndex={0}
            aria-label="Encender o apagar luz LCD"
            onClick={() => {
              setBacklight((prev) => !prev);
              stopwatchSound.playButtonBeep(1800);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                setBacklight((prev) => !prev);
                stopwatchSound.playButtonBeep(1800);
              }
            }}
          >
            <rect x="190" y="310" width="60" height="17" rx="8.5" fill="#14171b" stroke="rgba(255,255,255,0.16)" strokeWidth="0.9" />
            <text x="220" y="321.5" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="7.5" fontWeight="700" letterSpacing="1" fill={backlight ? '#5ce6d0' : 'rgba(255,255,255,0.68)'}>LUZ LCD</text>
          </g>

          <rect x="115" y="178" width="210" height="86" rx="11" fill="#0d0f12" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
          <rect
            x="121"
            y="183"
            width="198"
            height="76"
            rx="7"
            fill={backlight ? 'url(#sportLcdBacklight)' : 'url(#sportLcdNormal)'}
            filter="url(#sportLcdInset)"
            className="cursor-pointer"
            onClick={() => {
              stopwatchSound.playButtonBeep(2100);
              onEditTime();
            }}
          >
            <title>Tocá para ajustar el tiempo</title>
          </rect>

          <g fontFamily="var(--font-mono)" fontSize="7.5" fontWeight="700" fill="#1a2118" pointerEvents="none">
            <text x="131" y="195" opacity={snap.mode === 'stopwatch' ? 0.94 : 0.14}>STOPW</text>
            <text x="167" y="195" opacity={snap.mode === 'countdown' ? 0.94 : 0.14}>TIMER</text>
            <text x="203" y="195" opacity={snap.mode === 'interval' ? 0.94 : 0.14}>INTRV</text>
            <text x="242" y="195" opacity={snap.mode === 'interval' || snap.status === 'running' ? 0.94 : 0.68}>{phaseText}</text>
            <text x="309" y="195" textAnchor="end" opacity={soundSettings.enabled ? 0.88 : 0.14}>♪</text>
          </g>
          <line x1="128" y1="199" x2="312" y2="199" stroke="#1a2118" strokeWidth="0.6" opacity="0.22" />

          <g transform="translate(128, 206)" pointerEvents="none">
            {LCD_SLOTS.map((slot, idx) => {
              const pattern = DIGIT_SEGMENTS[String(digits[idx])] ?? DIGIT_SEGMENTS[0]!;
              return (
                <g key={idx} transform={`translate(${slot.x}, ${slot.y}) scale(${slot.scale}) skewX(-5)`}>
                  {SEG_POLYS.map((pts, segIdx) => (
                    <polygon key={segIdx} points={pts} fill="#182016" opacity={pattern[segIdx] ? '0.93' : '0.10'} />
                  ))}
                </g>
              );
            })}
            <rect x="59.5" y="11" width="4.5" height="4.5" rx="1" fill="#182016" opacity={colonVisible ? '0.92' : '0.16'} />
            <rect x="59.5" y="24" width="4.5" height="4.5" rx="1" fill="#182016" opacity={colonVisible ? '0.92' : '0.16'} />
          </g>

          <g fontFamily="var(--font-mono)" fontSize="7.2" fontWeight="700" fill="#1a2118" pointerEvents="none">
            <text x="131" y="253" opacity="0.78">{stateText}</text>
            <text x="309" y="253" textAnchor="end" opacity="0.78">{extraText}</text>
          </g>
          <rect x="121" y="183" width="198" height="76" rx="7" fill="url(#sportLcdGlass)" pointerEvents="none" />
        </g>
      </svg>

      <p className="watch-hint">Tocá el tiempo para ajustarlo.</p>
    </div>
  );
}
