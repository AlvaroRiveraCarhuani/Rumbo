import { astralTheme } from './astral';
import { atelierTheme } from './atelier';
import { cartografiaTheme } from './cartografia';
import { draculaTheme } from './dracula';
import { finDelMundoTheme } from './fin-del-mundo';
import { iluminatiTheme } from './iluminati';
import { medievalTheme } from './medieval';
import type { ThemePack } from './types';

export const THEME_PACKS: readonly ThemePack[] = [
  cartografiaTheme,
  atelierTheme,
  medievalTheme,
  astralTheme,
  draculaTheme,
  finDelMundoTheme,
  iluminatiTheme,
];

export const DEFAULT_THEME_PACK_ID = cartografiaTheme.id;

export function getThemePack(id: string): ThemePack {
  return THEME_PACKS.find((pack) => pack.id === id) ?? cartografiaTheme;
}
