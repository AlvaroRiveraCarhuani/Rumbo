import { useEffect, useState } from 'react';
import { DEFAULT_THEME_PACK_ID, getThemePack, THEME_PACKS } from '../themes/registry';
import type { ThemePack } from '../themes/types';

export interface ThemePreferences {
  readonly packId: string;
  readonly animationsEnabled: boolean;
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
      };
    }
    const parsed = JSON.parse(raw) as Partial<ThemePreferences>;
    return {
      packId: typeof parsed.packId === 'string' ? parsed.packId : DEFAULT_THEME_PACK_ID,
      animationsEnabled:
        typeof parsed.animationsEnabled === 'boolean'
          ? parsed.animationsEnabled
          : detectDefaultMotion(),
    };
  } catch {
    return {
      packId: DEFAULT_THEME_PACK_ID,
      animationsEnabled: true,
    };
  }
}

export function useTheme() {
  const [prefs, setPrefs] = useState<ThemePreferences>(loadPreferences);
  const pack: ThemePack = getThemePack(prefs.packId);
  const animationsActive = prefs.animationsEnabled && pack.animations.supported;

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme-pack', pack.id);
    root.setAttribute('data-color-scheme', pack.colorScheme);
    root.setAttribute('data-motion', animationsActive ? 'on' : 'off');

    for (const [token, value] of Object.entries(pack.tokens)) {
      root.style.setProperty(token, value);
    }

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
    selectPack: (packId: string) => setPrefs((prev) => ({ ...prev, packId })),
    toggleAnimations: () =>
      setPrefs((prev) => ({ ...prev, animationsEnabled: !prev.animationsEnabled })),
  };
}
