import { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_THEME_PACK_ID, getThemePack, THEME_PACKS } from '../themes/registry';
import type { ThemePack } from '../themes/types';

export type ColorMode = 'light' | 'dark';

export interface ThemePreferences {
  readonly packId: string;
  readonly animationsEnabled: boolean;
  readonly colorMode: ColorMode;
}

const STORAGE_KEY = 'rumbo-theme-pack-v1';

function detectDefaultMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function loadPreferences(): ThemePreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        packId: DEFAULT_THEME_PACK_ID,
        animationsEnabled: detectDefaultMotion(),
        colorMode: 'light',
      };
    }
    const parsed = JSON.parse(raw) as Partial<ThemePreferences>;
    return {
      packId: typeof parsed.packId === 'string' ? parsed.packId : DEFAULT_THEME_PACK_ID,
      animationsEnabled:
        typeof parsed.animationsEnabled === 'boolean'
          ? parsed.animationsEnabled
          : detectDefaultMotion(),
      colorMode: parsed.colorMode === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return {
      packId: DEFAULT_THEME_PACK_ID,
      animationsEnabled: true,
      colorMode: 'light',
    };
  }
}

function resolvePack(pack: ThemePack, mode: ColorMode): ThemePack {
  if (mode !== 'dark' || !pack.night) return pack;
  const night = pack.night;
  return {
    ...pack,
    colorScheme: night.colorScheme,
    previewSwatches: night.previewSwatches,
    tokens: night.tokens,
    background: night.background,
    animations: night.animations,
    tileClassName: night.tileClassName,
    tierBadgeClassName: night.tierBadgeClassName,
  };
}

export function useTheme() {
  const [prefs, setPrefs] = useState<ThemePreferences>(loadPreferences);
  const basePack = getThemePack(prefs.packId);
  const nightAvailable = Boolean(basePack.night);
  const activeMode: ColorMode = prefs.colorMode === 'dark' && nightAvailable ? 'dark' : 'light';
  const pack: ThemePack = useMemo(() => resolvePack(basePack, activeMode), [basePack, activeMode]);
  const animationsActive = prefs.animationsEnabled && pack.animations.supported;
  const appliedTokensRef = useRef<ReadonlySet<string>>(new Set());

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme-pack', pack.id);
    root.setAttribute('data-color-scheme', pack.colorScheme);
    root.setAttribute('data-motion', animationsActive ? 'on' : 'off');

    for (const token of appliedTokensRef.current) {
      if (!(token in pack.tokens)) root.style.removeProperty(token);
    }
    for (const [token, value] of Object.entries(pack.tokens)) {
      root.style.setProperty(token, value);
    }
    appliedTokensRef.current = new Set(Object.keys(pack.tokens));

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage failures
    }
  }, [pack, prefs, animationsActive]);

  return {
    pack,
    packs: THEME_PACKS,
    animationsEnabled: prefs.animationsEnabled,
    animationsActive,
    colorMode: activeMode,
    nightAvailable,
    selectPack: (packId: string) => setPrefs((prev) => ({ ...prev, packId })),
    toggleAnimations: () =>
      setPrefs((prev) => ({ ...prev, animationsEnabled: !prev.animationsEnabled })),
    toggleColorMode: () =>
      setPrefs((prev) => ({
        ...prev,
        colorMode: prev.colorMode === 'dark' ? 'light' : 'dark',
      })),
  };
}
