import type { ComponentType } from 'react';
import type { ThemePack } from '../themes/types';

interface ThemeBackdropProps {
  readonly pack: ThemePack;
  /** 0–100: how strongly the themed background shows over the canvas color. */
  readonly opacity?: number;
  /** 50–150 (%): CSS brightness filter for the themed background. */
  readonly brightness?: number;
  /** 0–20 (px): CSS blur filter for the themed background. */
  readonly blur?: number;
  /** Optional ambient animation layer drawn above the background. */
  readonly ambientLayer?: ComponentType;
  readonly className?: string;
}

/**
 * Renders the active theme pack background (image, gradient and overlay) and,
 * when provided, its ambient animation layer. Used by the global canvas and by
 * the Pomodoro and Stopwatch screens with their own opacity, brightness and blur.
 */
export function ThemeBackdrop({
  pack,
  opacity = 100,
  brightness = 100,
  blur = 0,
  ambientLayer: AmbientLayer,
  className = '',
}: ThemeBackdropProps) {
  const { background } = pack;
  const hasImage = background.kind === 'image' && Boolean(background.imageUrl);
  const hasGradient = background.kind === 'gradient' && Boolean(background.gradientCss);
  const hasBackdrop = hasImage || hasGradient || Boolean(background.overlayCss);
  if (!hasBackdrop && !AmbientLayer) return null;

  const safeOpacity = Math.min(100, Math.max(0, opacity));
  const safeBlur = Math.max(0, blur);
  const filters: string[] = [];
  if (brightness !== 100) filters.push(`brightness(${brightness}%)`);
  if (safeBlur > 0) filters.push(`blur(${safeBlur}px)`);

  return (
    <>
      {hasBackdrop && (
        <div
          className={`pointer-events-none fixed inset-0 ${className}`}
          style={{
            opacity: safeOpacity / 100,
            filter: filters.length > 0 ? filters.join(' ') : undefined,
            transform: safeBlur > 0 ? 'scale(1.08)' : undefined,
          }}
          aria-hidden="true"
        >
          {hasImage && (
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${background.imageUrl})` }}
            />
          )}
          {hasGradient && (
            <div className="absolute inset-0" style={{ background: background.gradientCss }} />
          )}
          {background.overlayCss && (
            <div className="absolute inset-0" style={{ background: background.overlayCss }} />
          )}
        </div>
      )}
      {AmbientLayer && (
        <div
          className={`pointer-events-none fixed inset-0 overflow-hidden ${className}`}
          style={{ opacity: safeOpacity / 100 }}
          aria-hidden="true"
        >
          <AmbientLayer />
        </div>
      )}
    </>
  );
}
