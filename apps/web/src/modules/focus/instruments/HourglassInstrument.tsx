import { useEffect, useMemo, useRef } from 'react';
import { SandWhisperController, type HourglassEdition } from '../focusAudio';
import './focus-instruments.css';

interface HourglassPalette {
  readonly wood: readonly [string, string, string, string, string];
  readonly metal: readonly [string, string, string, string, string];
  readonly gasket: readonly [string, string, string];
  readonly sandHi: string;
  readonly sandMid: string;
  readonly sandDeep: string;
  readonly sandShadow: string;
  readonly sandSpark: string;
  readonly sandFunnelDark: string;
  readonly sandFunnelLit: string;
}

const EDITIONS: Readonly<Record<HourglassEdition, HourglassPalette>> = {
  brass: {
    wood: ['#2c190e', '#643d23', '#875534', '#4e2f1a', '#22130a'],
    metal: ['#66491c', '#e5c780', '#fcf0c7', '#9c7432', '#48310f'],
    gasket: ['#3b2513', '#946e34', '#2a190c'],
    sandHi: '#f6dfaf',
    sandMid: '#dfb471',
    sandDeep: '#a9773a',
    sandShadow: '#734c20',
    sandSpark: '#fff7e0',
    sandFunnelDark: '#8d5f2b',
    sandFunnelLit: '#f9e8c3',
  },
  obsidian: {
    wood: ['#121215', '#27282e', '#373942', '#1e1f24', '#0b0b0d'],
    metal: ['#5e2d1d', '#d88a68', '#f7c2a3', '#964f33', '#421d11'],
    gasket: ['#2a1812', '#8e4d34', '#1b0f0b'],
    sandHi: '#f2c3a4',
    sandMid: '#cf8860',
    sandDeep: '#8d4e30',
    sandShadow: '#542a17',
    sandSpark: '#ffeadb',
    sandFunnelDark: '#6e381f',
    sandFunnelLit: '#f7d3ba',
  },
  silver: {
    wood: ['#2b323a', '#4e5964', '#667482', '#3e4750', '#1f252b'],
    metal: ['#646e78', '#d2dbe4', '#f2f6fa', '#919ca7', '#48515a'],
    gasket: ['#374049', '#8c9aa8', '#272e35'],
    sandHi: '#cdeae4',
    sandMid: '#82bcb3',
    sandDeep: '#4a857d',
    sandShadow: '#29544e',
    sandSpark: '#effbf8',
    sandFunnelDark: '#3a6e67',
    sandFunnelLit: '#daf2ed',
  },
};

const W = 264;
const H = 392;
const CX = 132;
const Y_TOP = 47;
const Y_NECK = 196;
const Y_BOT = 345;
const BULB_H = Y_NECK - Y_TOP;

function glassHalfWidth(y: number): number {
  if (y < Y_TOP || y > Y_BOT) return 0;
  const u = Math.abs(y - Y_NECK) / BULB_H;
  const s = Math.sin((u * Math.PI) / 2);
  return 3.2 + Math.pow(s, 0.72) * 75.5;
}

function buildGlassPath(inset = 0): string {
  const left: string[] = [];
  const right: string[] = [];
  for (let y = Y_TOP; y <= Y_BOT; y += 2) {
    const hw = Math.max(1.8, glassHalfWidth(y) - inset);
    left.push(`${(CX - hw).toFixed(1)} ${y}`);
    right.unshift(`${(CX + hw).toFixed(1)} ${y}`);
  }
  return `M ${left[0]} L ${left.slice(1).join(' L ')} L ${right.join(' L ')} Z`;
}

export interface HourglassInstrumentProps {
  /** Fraction remaining in [0, 1]. */
  readonly fractionRemaining: number;
  readonly running: boolean;
  readonly flipping?: boolean;
  readonly edition: HourglassEdition;
  readonly soundEnabled: boolean;
}

export function HourglassInstrument({
  fractionRemaining,
  running,
  flipping = false,
  edition,
  soundEnabled,
}: HourglassInstrumentProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const whisperRef = useRef<SandWhisperController | null>(null);
  const propsRef = useRef({ fractionRemaining, running, flipping, edition });
  propsRef.current = { fractionRemaining, running, flipping, edition };

  const palette = EDITIONS[edition];
  const outerPath = useMemo(() => buildGlassPath(0), []);
  const innerPath = useMemo(() => buildGlassPath(2.2), []);

  // Manage delicate continuous quartz sand whisper while flowing
  useEffect(() => {
    if (!whisperRef.current) whisperRef.current = new SandWhisperController();
    if (running && soundEnabled && !flipping && fractionRemaining > 0.001) {
      whisperRef.current.start();
    } else {
      whisperRef.current.stop();
    }
  }, [flipping, fractionRemaining, running, soundEnabled]);

  useEffect(() => {
    return () => {
      whisperRef.current?.stop();
    };
  }, []);

  // HiDPI Silky Volumetric Sand + Kinetic Particle Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Pre-generate ultra-fine silica micro-grain overlay texture
    const grainCanvas = document.createElement('canvas');
    grainCanvas.width = W * 2;
    grainCanvas.height = H * 2;
    const gCtx = grainCanvas.getContext('2d');
    if (gCtx) {
      const img = gCtx.createImageData(grainCanvas.width, grainCanvas.height);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = Math.random();
        const v = r > 0.985 ? 255 : r < 0.04 ? 40 : 112 + Math.floor(r * 34);
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
        d[i + 3] = r > 0.985 ? 145 : 44;
      }
      gCtx.putImageData(img, 0, 0);
    }

    const streamParticles = Array.from({ length: 88 }, (_, i) => ({
      t: i / 88,
      xOff: (Math.random() - 0.5) * 1.4,
      r: 0.55 + Math.random() * 0.7,
      bright: Math.random() > 0.45,
      speedMul: 0.85 + Math.random() * 0.35,
    }));

    const funnelGrains = Array.from({ length: 42 }, () => ({
      side: Math.random() < 0.5 ? -1 : 1,
      progress: Math.random(),
      r: 0.55 + Math.random() * 0.65,
      yJitter: (Math.random() - 0.5) * 4,
      speed: 0.14 + Math.random() * 0.22,
    }));

    const rollingGrains: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      dir: number;
      r: number;
      life: number;
      onSlope: boolean;
      slopePos: number;
      bright: boolean;
    }> = [];

    const traceHalfBulb = (isTop: boolean) => {
      ctx.beginPath();
      const yStart = isTop ? Y_TOP + 1 : Y_NECK + 1;
      const yEnd = isTop ? Y_NECK - 1 : Y_BOT - 1;
      const left: Array<[number, number]> = [];
      const right: Array<[number, number]> = [];
      for (let y = yStart; y <= yEnd; y += 2) {
        const hw = Math.max(1.4, glassHalfWidth(y) - 2.4);
        left.push([CX - hw, y]);
        right.unshift([CX + hw, y]);
      }
      ctx.moveTo(left[0]![0], left[0]![1]);
      for (let i = 1; i < left.length; i++) ctx.lineTo(left[i]![0], left[i]![1]);
      for (let i = 0; i < right.length; i++) ctx.lineTo(right[i]![0], right[i]![1]);
      ctx.closePath();
    };

    let rafId = 0;
    let lastTs = 0;

    const render = (now: number) => {
      const dt = lastTs ? Math.min(0.05, (now - lastTs) / 1000) : 0.016;
      lastTs = now;

      const cur = propsRef.current;
      const ed = EDITIONS[cur.edition];

      ctx.save();
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const fracLeft = Math.max(0, Math.min(1, cur.fractionRemaining));
      const fracDone = 1 - fracLeft;
      const isFlowing = cur.running && !cur.flipping && fracLeft > 0.0005;

      const topHeight = Math.pow(fracLeft, 0.54) * 124;
      const topSurfaceY = Y_NECK - topHeight;
      const topHW = Math.max(4, glassHalfWidth(topSurfaceY) - 2.4);

      const coneHeight = Math.pow(fracDone, 0.54) * 108;
      const conePeakY = Y_BOT - 1 - coneHeight;
      const coneEdgeRise = Math.max(0, Math.pow(fracDone, 0.76) - 0.12) * 86;
      const coneEdgeY = Y_BOT - 1 - coneEdgeRise;
      const coneEdgeHW = Math.max(14, glassHalfWidth(coneEdgeY) - 2.4);

      // 1. Upper Bulb Volumetric Sand + Elliptical Funnel
      if (fracLeft > 0.001) {
        ctx.save();
        traceHalfBulb(true);
        ctx.clip();

        const ellipseRY = Math.max(3.5, Math.min(11, topHW * 0.145));
        const traceUpperSandMass = () => {
          ctx.beginPath();
          ctx.ellipse(CX, topSurfaceY, topHW + 2, ellipseRY, 0, Math.PI, Math.PI * 2);
          ctx.lineTo(CX + topHW + 6, Y_NECK + 4);
          ctx.lineTo(CX - topHW - 6, Y_NECK + 4);
          ctx.closePath();
        };

        const bodyGrad = ctx.createLinearGradient(CX - topHW, topSurfaceY, CX + topHW, Y_NECK);
        bodyGrad.addColorStop(0, ed.sandDeep);
        bodyGrad.addColorStop(0.24, ed.sandHi);
        bodyGrad.addColorStop(0.54, ed.sandMid);
        bodyGrad.addColorStop(0.84, ed.sandDeep);
        bodyGrad.addColorStop(1, ed.sandShadow);
        traceUpperSandMass();
        ctx.fillStyle = bodyGrad;
        ctx.fill();

        const funnelGrad = ctx.createRadialGradient(
          CX,
          topSurfaceY + ellipseRY * 0.25,
          1.2,
          CX,
          topSurfaceY - ellipseRY * 0.1,
          topHW * 1.04,
        );
        funnelGrad.addColorStop(0, ed.sandShadow);
        funnelGrad.addColorStop(0.22, ed.sandFunnelDark);
        funnelGrad.addColorStop(0.62, ed.sandMid);
        funnelGrad.addColorStop(0.92, ed.sandFunnelLit);
        funnelGrad.addColorStop(1, ed.sandDeep);
        ctx.beginPath();
        ctx.ellipse(CX, topSurfaceY, topHW + 1.5, ellipseRY, 0, 0, Math.PI * 2);
        ctx.fillStyle = funnelGrad;
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(CX, topSurfaceY, topHW * 0.94, ellipseRY * 0.92, 0, 0.12 * Math.PI, 0.88 * Math.PI);
        ctx.strokeStyle = ed.sandSpark;
        ctx.lineWidth = 1.25;
        ctx.globalAlpha = 0.48;
        ctx.stroke();
        ctx.globalAlpha = 1;

        ctx.save();
        traceUpperSandMass();
        ctx.clip();
        const aoTop = ctx.createRadialGradient(
          CX - 14,
          topSurfaceY + topHeight * 0.4,
          8,
          CX,
          topSurfaceY + topHeight * 0.5,
          topHW + 18,
        );
        aoTop.addColorStop(0, 'rgba(0,0,0,0)');
        aoTop.addColorStop(0.78, 'rgba(0,0,0,0)');
        aoTop.addColorStop(1, 'rgba(25,14,4,0.28)');
        ctx.fillStyle = aoTop;
        ctx.fillRect(0, topSurfaceY - ellipseRY - 2, W, Y_NECK - topSurfaceY + ellipseRY + 6);
        ctx.globalCompositeOperation = 'overlay';
        ctx.globalAlpha = 0.52;
        ctx.drawImage(grainCanvas, 0, 0, W, H);
        ctx.restore();

        if (isFlowing) {
          for (const fg of funnelGrains) {
            fg.progress += fg.speed * dt;
            if (fg.progress >= 1) {
              fg.progress = 0;
              fg.side = Math.random() < 0.5 ? -1 : 1;
            }
            const easeIn = fg.progress * fg.progress;
            const x = CX + fg.side * topHW * 0.84 * (1 - easeIn);
            const y = topSurfaceY + easeIn * (ellipseRY * 0.72) + fg.yJitter * 0.5 * (1 - easeIn);
            ctx.fillStyle = fg.side < 0 ? ed.sandSpark : ed.sandDeep;
            ctx.globalAlpha = Math.sin(fg.progress * Math.PI) * 0.62;
            ctx.beginPath();
            ctx.arc(x, y, fg.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      }

      // 2. Bottom Bulb Seamless Organic Cone
      if (fracDone > 0.001) {
        ctx.save();
        traceHalfBulb(false);
        ctx.clip();

        const pileSpread = Math.min(coneEdgeHW + 10, 26 + Math.pow(fracDone, 0.42) * 76);
        ctx.beginPath();
        ctx.moveTo(CX - pileSpread, coneEdgeY + 8);
        ctx.bezierCurveTo(
          CX - pileSpread * 0.56,
          coneEdgeY - (coneEdgeY - conePeakY) * 0.24,
          CX - 14,
          conePeakY + 3,
          CX,
          conePeakY,
        );
        ctx.bezierCurveTo(
          CX + 14,
          conePeakY + 3,
          CX + pileSpread * 0.56,
          coneEdgeY - (coneEdgeY - conePeakY) * 0.24,
          CX + pileSpread,
          coneEdgeY + 8,
        );
        ctx.lineTo(CX + pileSpread + 24, Y_BOT + 6);
        ctx.lineTo(CX - pileSpread - 24, Y_BOT + 6);
        ctx.closePath();

        const coneGrad = ctx.createLinearGradient(
          CX - pileSpread * 0.85,
          conePeakY,
          CX + pileSpread * 0.85,
          Y_BOT,
        );
        coneGrad.addColorStop(0, ed.sandDeep);
        coneGrad.addColorStop(0.28, ed.sandHi);
        coneGrad.addColorStop(0.5, ed.sandMid);
        coneGrad.addColorStop(0.76, ed.sandDeep);
        coneGrad.addColorStop(1, ed.sandShadow);
        ctx.fillStyle = coneGrad;
        ctx.fill();

        ctx.save();
        ctx.clip();
        const ridgeGrad = ctx.createLinearGradient(CX - 28, conePeakY, CX + 14, conePeakY + 34);
        ridgeGrad.addColorStop(0, ed.sandSpark);
        ridgeGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = ridgeGrad;
        ctx.globalAlpha = 0.26;
        ctx.fillRect(CX - pileSpread, conePeakY, pileSpread, Y_BOT - conePeakY);

        ctx.globalCompositeOperation = 'overlay';
        ctx.globalAlpha = 0.54;
        ctx.drawImage(grainCanvas, 0, 0, W, H);

        const baseAO = ctx.createLinearGradient(0, Y_BOT - 18, 0, Y_BOT);
        baseAO.addColorStop(0, 'rgba(25,14,4,0)');
        baseAO.addColorStop(1, 'rgba(25,14,4,0.34)');
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.fillStyle = baseAO;
        ctx.fillRect(0, Y_BOT - 18, W, 20);
        ctx.restore();
        ctx.restore();
      }

      // 3. Shimmering Stream & Kinetic Slope Avalanches
      if (isFlowing) {
        const streamTopY = Y_NECK - 2;
        const streamBotY = Math.min(Y_BOT - 2, conePeakY + 2);
        const streamLen = Math.max(8, streamBotY - streamTopY);

        const filamentGrad = ctx.createLinearGradient(CX, streamTopY, CX, streamBotY);
        filamentGrad.addColorStop(0, ed.sandDeep);
        filamentGrad.addColorStop(0.35, ed.sandMid);
        filamentGrad.addColorStop(0.75, ed.sandDeep);
        filamentGrad.addColorStop(1, ed.sandHi);

        ctx.beginPath();
        ctx.moveTo(CX - 1.35, streamTopY);
        ctx.lineTo(CX + 1.35, streamTopY);
        ctx.lineTo(CX + 0.85, streamBotY);
        ctx.lineTo(CX - 0.85, streamBotY);
        ctx.closePath();
        ctx.fillStyle = filamentGrad;
        ctx.globalAlpha = 0.92;
        ctx.fill();

        const flowSpeed = 0.72 * dt;
        for (const p of streamParticles) {
          p.t += flowSpeed * p.speedMul;
          if (p.t >= 1) {
            p.t -= 1;
            if (rollingGrains.length < 48 && Math.random() > 0.26) {
              const dir = Math.random() < 0.5 ? -1 : 1;
              rollingGrains.push({
                x: CX + (Math.random() - 0.5) * 2.4,
                y: streamBotY - 0.5,
                vx: dir * (10 + Math.random() * 26),
                vy: -(8 + Math.random() * 22),
                dir,
                r: 0.6 + Math.random() * 0.78,
                life: 1,
                onSlope: false,
                slopePos: 0,
                bright: Math.random() > 0.42,
              });
            }
          }
          const y = streamTopY + streamLen * Math.pow(p.t, 1.55);
          const jitter = p.xOff * (0.45 + p.t * 0.75);
          ctx.fillStyle = p.bright ? ed.sandSpark : ed.sandDeep;
          ctx.globalAlpha = 0.65 + (1 - p.t) * 0.35;
          ctx.beginPath();
          ctx.arc(CX + jitter, y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.save();
        traceHalfBulb(false);
        ctx.clip();
        const pileSpread = Math.min(coneEdgeHW + 10, 26 + Math.pow(fracDone, 0.42) * 76);
        for (let i = rollingGrains.length - 1; i >= 0; i--) {
          const rg = rollingGrains[i]!;
          if (!rg.onSlope) {
            rg.x += rg.vx * dt;
            rg.y += rg.vy * dt;
            rg.vy += 120 * dt;
            if (rg.y >= streamBotY + 1.5) {
              rg.onSlope = true;
              rg.slopePos = Math.min(0.15, Math.abs(rg.x - CX) / Math.max(12, pileSpread));
            }
          } else {
            rg.slopePos += (0.55 + Math.random() * 0.35) * dt;
            const sp = rg.slopePos;
            rg.x = CX + rg.dir * sp * pileSpread;
            rg.y = conePeakY + Math.pow(sp, 0.88) * (coneEdgeY - conePeakY) - 0.8;
            rg.life -= 1.35 * dt;
          }
          if (rg.life <= 0 || rg.slopePos >= 0.96) {
            rollingGrains.splice(i, 1);
          } else {
            ctx.fillStyle = rg.bright ? ed.sandSpark : ed.sandDeep;
            ctx.globalAlpha = Math.min(0.92, rg.life * 0.92);
            ctx.beginPath();
            ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="rf-hg-pedestal">
      <div className={`rf-hg-rig${flipping ? ' is-flipping' : ''}`}>
        <svg viewBox="0 0 264 392" aria-hidden="true">
          <defs>
            <linearGradient id={`hgWood-${edition}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={palette.wood[0]} />
              <stop offset="22%" stopColor={palette.wood[1]} />
              <stop offset="44%" stopColor={palette.wood[2]} />
              <stop offset="72%" stopColor={palette.wood[3]} />
              <stop offset="100%" stopColor={palette.wood[4]} />
            </linearGradient>
            <linearGradient id={`hgMetal-${edition}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={palette.metal[0]} />
              <stop offset="26%" stopColor={palette.metal[1]} />
              <stop offset="48%" stopColor={palette.metal[2]} />
              <stop offset="74%" stopColor={palette.metal[3]} />
              <stop offset="100%" stopColor={palette.metal[4]} />
            </linearGradient>
            <linearGradient id={`hgGasket-${edition}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={palette.gasket[0]} />
              <stop offset="50%" stopColor={palette.gasket[1]} />
              <stop offset="100%" stopColor={palette.gasket[2]} />
            </linearGradient>
            <linearGradient id="hgGlassTint" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.38" />
              <stop offset="16%" stopColor="#ffffff" stopOpacity="0.06" />
              <stop offset="50%" stopColor="#d2e4ee" stopOpacity="0.04" />
              <stop offset="84%" stopColor="#ffffff" stopOpacity="0.09" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.3" />
            </linearGradient>
            <radialGradient id="hgBulbAO" cx="50%" cy="50%" r="54%">
              <stop offset="68%" stopColor="#000000" stopOpacity="0" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.16" />
            </radialGradient>
          </defs>

          <rect x="129.5" y="42" width="5" height="308" fill={`url(#hgMetal-${edition})`} opacity="0.22" />
          <ellipse cx="132" cy="196" rx="5" ry="3" fill={`url(#hgMetal-${edition})`} opacity="0.26" />
          <path d={outerPath} fill="url(#hgGlassTint)" />
          <path d={outerPath} fill="url(#hgBulbAO)" />
        </svg>

        <canvas ref={canvasRef} width={528} height={784} />

        <svg viewBox="0 0 264 392" aria-hidden="true">
          <path d={outerPath} fill="none" stroke="rgba(255,255,255,0.58)" strokeWidth="2.3" />
          <path d={innerPath} fill="none" stroke="rgba(22,20,16,0.22)" strokeWidth="1.15" />

          <path d="M 60 64 C 58 112 94 148 122 182" fill="none" stroke="#ffffff" strokeWidth="6.2" strokeLinecap="round" opacity="0.46" />
          <path d="M 68 68 C 67 104 94 138 117 170" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.68" />
          <path d="M 60 328 C 58 280 94 244 122 210" fill="none" stroke="#ffffff" strokeWidth="5.2" strokeLinecap="round" opacity="0.34" />
          <path d="M 204 70 C 204 114 174 146 144 180" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.32" />
          <path d="M 204 322 C 204 278 174 246 144 212" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.24" />
          <path d="M 124 191 Q 126 196 124 201" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />

          <path d="M 46 43 Q 132 48 218 43 L 218 49 Q 132 53 46 49 Z" fill={`url(#hgGasket-${edition})`} />
          <path d="M 46 343 Q 132 339 218 343 L 218 349 Q 132 344 46 349 Z" fill={`url(#hgGasket-${edition})`} />

          {[32.75, 231.25].map((xPos) => (
            <g key={xPos}>
              <rect x={xPos - 3.75} y="42" width="7.5" height="308" rx="2" fill={`url(#hgMetal-${edition})`} />
              <ellipse cx={xPos} cy="50" rx="6.5" ry="3.5" fill={`url(#hgMetal-${edition})`} />
              <ellipse cx={xPos} cy="58" rx="5" ry="2.2" fill={`url(#hgMetal-${edition})`} />
              <ellipse cx={xPos} cy="190" rx="5.5" ry="2.6" fill={`url(#hgMetal-${edition})`} />
              <ellipse cx={xPos} cy="196" rx="7.5" ry="4" fill={`url(#hgMetal-${edition})`} />
              <ellipse cx={xPos} cy="202" rx="5.5" ry="2.6" fill={`url(#hgMetal-${edition})`} />
              <ellipse cx={xPos} cy="334" rx="5" ry="2.2" fill={`url(#hgMetal-${edition})`} />
              <ellipse cx={xPos} cy="342" rx="6.5" ry="3.5" fill={`url(#hgMetal-${edition})`} />
            </g>
          ))}

          <rect x="22" y="32" width="220" height="12" rx="5" fill={`url(#hgWood-${edition})`} />
          <rect x="13" y="19" width="238" height="15" rx="7" fill={`url(#hgWood-${edition})`} />
          <ellipse cx="132" cy="20.5" rx="112" ry="3" fill="rgba(255,255,255,0.16)" />
          <circle cx="32.75" cy="16" r="4.2" fill={`url(#hgMetal-${edition})`} />
          <circle cx="231.25" cy="16" r="4.2" fill={`url(#hgMetal-${edition})`} />

          <rect x="22" y="348" width="220" height="12" rx="5" fill={`url(#hgWood-${edition})`} />
          <rect x="13" y="358" width="238" height="17" rx="7" fill={`url(#hgWood-${edition})`} />
          <line x1="20" y1="360" x2="244" y2="360" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
          <rect x="92" y="362" width="80" height="10" rx="2.5" fill={`url(#hgMetal-${edition})`} />
          <text
            x="132"
            y="369.3"
            textAnchor="middle"
            fontFamily="ui-monospace, monospace"
            fontSize="6.2"
            fontWeight="700"
            letterSpacing="1.2"
            fill="#241507"
          >
            RUMBO · HG-25
          </text>
          <circle cx="32.75" cy="377" r="3.8" fill={`url(#hgMetal-${edition})`} />
          <circle cx="231.25" cy="377" r="3.8" fill={`url(#hgMetal-${edition})`} />
        </svg>
      </div>
      <div className="rf-hg-shadow" aria-hidden="true" />
    </div>
  );
}
