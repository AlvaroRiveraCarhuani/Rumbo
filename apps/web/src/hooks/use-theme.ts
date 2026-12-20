import { useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';
export type ThemePalette = 'salvia' | 'botanica' | 'indigo';
export type ThemeFont = 'bricolage' | 'nunito' | 'outfit' | 'fraunces';

export interface ThemeSettings {
  readonly mode: ThemeMode;
  readonly palette: ThemePalette;
  readonly font: ThemeFont;
}

const STORAGE_KEY = 'rumbo-theme-v1';

const DEFAULT_THEME: ThemeSettings = {
  mode: 'light',
  palette: 'salvia',
  font: 'bricolage',
};

function loadTheme(): ThemeSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_THEME;
    const parsed = JSON.parse(raw) as Partial<ThemeSettings>;
    return {
      mode: parsed.mode === 'dark' ? 'dark' : 'light',
      palette:
        parsed.palette === 'botanica' || parsed.palette === 'indigo'
          ? parsed.palette
          : 'salvia',
      font:
        parsed.font === 'nunito' || parsed.font === 'outfit' || parsed.font === 'fraunces'
          ? parsed.font
          : 'bricolage',
    };
  } catch {
    return DEFAULT_THEME;
  }
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeSettings>(loadTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme.mode);
    root.setAttribute('data-palette', theme.palette);
    root.setAttribute('data-font', theme.font);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(theme));
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [theme]);

  return {
    theme,
    setMode: (mode: ThemeMode) => setTheme((prev) => ({ ...prev, mode })),
    toggleMode: () =>
      setTheme((prev) => ({ ...prev, mode: prev.mode === 'light' ? 'dark' : 'light' })),
    setPalette: (palette: ThemePalette) => setTheme((prev) => ({ ...prev, palette })),
    setFont: (font: ThemeFont) => setTheme((prev) => ({ ...prev, font })),
  };
}
