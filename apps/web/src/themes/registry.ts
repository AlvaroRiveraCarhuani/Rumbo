import { atelierTheme } from './atelier';
import { cartografiaTheme } from './cartografia';
import { medievalTheme } from './medieval';
import type { ThemePack } from './types';

export const THEME_PACKS: readonly ThemePack[] = [
  cartografiaTheme,
  atelierTheme,
  medievalTheme,
];

export const DEFAULT_THEME_PACK_ID = cartografiaTheme.id;

export function getThemePack(id: string): ThemePack {
  return THEME_PACKS.find((pack) => pack.id === id) ?? cartografiaTheme;
}
