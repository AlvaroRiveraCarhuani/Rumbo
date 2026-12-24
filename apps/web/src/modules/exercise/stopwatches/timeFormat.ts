import { MAX_SECONDS, MIN_SECONDS } from './useStopwatchEngine';

/** Maximum number of saved countdown times. */
export const MAX_SAVED_TIMES = 3;

export function formatPreset(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export interface ParsedCustomTime {
  readonly seconds: number | null;
  readonly error: string | null;
}

/**
 * Parses minutes/seconds text into total seconds.
 * Seconds above 59 are accepted and normalized on save (90 s -> 1:30).
 * Out-of-range values return an error instead of being silently clamped.
 */
export function parseCustomTime(minRaw: string, secRaw: string): ParsedCustomTime {
  const minText = minRaw.trim();
  const secText = secRaw.trim();
  if (minText === '' && secText === '') return { seconds: null, error: null };
  const min = minText === '' ? 0 : Number(minText);
  const sec = secText === '' ? 0 : Number(secText);
  if (!Number.isFinite(min) || !Number.isFinite(sec) || min < 0 || sec < 0) {
    return { seconds: null, error: 'Usá solo números.' };
  }
  const total = Math.round(min) * 60 + Math.round(sec);
  if (total > MAX_SECONDS) {
    return { seconds: null, error: `El máximo es ${formatPreset(MAX_SECONDS)}.` };
  }
  if (total < MIN_SECONDS) {
    return { seconds: null, error: `El mínimo es 0:0${MIN_SECONDS}.` };
  }
  return { seconds: total, error: null };
}

/**
 * Folds seconds >= 60 into minutes when the total fits the allowed range.
 * Returns null when there is nothing to fold or the total is invalid.
 */
export function normalizeTimeFields(
  minRaw: string,
  secRaw: string,
): { readonly min: string; readonly sec: string } | null {
  const min = Number(minRaw) || 0;
  const sec = Number(secRaw) || 0;
  if (sec < 60) return null;
  const total = Math.round(min) * 60 + Math.round(sec);
  if (total < MIN_SECONDS || total > MAX_SECONDS) return null;
  return {
    min: String(Math.floor(total / 60)),
    sec: String(total % 60),
  };
}
