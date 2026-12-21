import type { ThemePack } from '../types';
import { FinDelMundoAmbientLayer, FinDelMundoNightAmbientLayer } from './AmbientLayer';
import { brandIcon, resolveFinDelMundoIcon } from './icons';

export const finDelMundoTheme: ThemePack = {
  id: 'fin-del-mundo',
  name: 'Fin del Mundo',
  subtitle: 'Ceniza, ruinas ardientes y chatarra',
  colorScheme: 'light',
  previewSwatches: ['#e6dccb', '#a53c1c', '#8a6a14'],
  tierLabels: [
    { roman: 'I', label: 'Refugio' },
    { roman: 'II', label: 'Puesto' },
    { roman: 'III', label: 'Asentamiento' },
    { roman: 'IV', label: 'Legado' },
  ],
  tokens: {
    '--font-display': '"Oswald", "Barlow Condensed", sans-serif',
    '--font-body': '"Barlow", -apple-system, BlinkMacSystemFont, sans-serif',

    '--bg-canvas': '#e6dccb',
    '--bg-surface': '#f8f3e9',
    '--bg-subtle': '#d6c9b4',
    '--border-default': '#bcab93',
    '--border-strong': '#84705a',
    '--text-primary': '#2b1f17',
    '--text-secondary': '#55412e',
    '--text-muted': '#7a6552',

    '--primary': '#a53c1c',
    '--primary-hover': '#8e3418',
    '--primary-soft': '#f0d8c9',
    '--primary-fg': '#fbf6ea',

    '--accent': '#8a6a14',
    '--accent-hover': '#775b11',
    '--accent-soft': '#efe1bf',
    '--accent-fg': '#fffaf0',

    '--status-active': '#3c7a4b',
    '--status-active-bg': '#dee2d3',
    '--status-risk': '#8f6510',
    '--status-risk-bg': '#e9dfcb',
    '--status-conflict': '#a82f20',
    '--status-conflict-bg': '#edd8cd',
    '--status-paused': '#665d53',
    '--status-paused-bg': '#e4ded4',
    '--status-blocked': '#7a6448',
    '--status-blocked-bg': '#e6dfd2',
    '--status-done': '#8a6a14',
    '--status-done-bg': '#e6ddc7',

    '--edge-requires': '#55412e',
    '--edge-supports': '#3c7a4b',
    '--edge-competes': '#a82f20',

    '--flame': '#ee8526',
    '--smoke': 'rgba(108, 96, 82, 0.42)',
    '--shadow-tile': '0 4px 12px rgba(43, 31, 23, 0.18)',
    '--shadow-hud': '0 8px 24px rgba(43, 31, 23, 0.14)',
    '--mote-color': 'rgba(185, 173, 155, 0.55)',
  },
  background: {
    kind: 'image',
    imageUrl: '/themes/fin-del-mundo/bg-light.svg',
    overlayCss:
      'radial-gradient(circle at 50% 45%, rgba(248, 243, 233, 0.16), rgba(80, 60, 40, 0.26) 100%)',
    showGridDots: false,
  },
  icons: {
    brand: brandIcon,
    resolveGoalIcon: resolveFinDelMundoIcon,
  },
  animations: {
    supported: true,
    label: 'Halo del sol, llamas del bidón, humo y ceniza',
    AmbientLayer: FinDelMundoAmbientLayer,
    animateSynergyEdges: true,
  },
  tileClassName: 'tile-fin-del-mundo',
  tierBadgeClassName: 'tier-fin-del-mundo',
  night: {
    colorScheme: 'dark',
    previewSwatches: ['#130b0a', '#f0733a', '#f2b04a'],
    tokens: {
      '--font-display': '"Oswald", "Barlow Condensed", sans-serif',
      '--font-body': '"Barlow", -apple-system, BlinkMacSystemFont, sans-serif',

      '--bg-canvas': '#130b0a',
      '--bg-surface': '#1f1412',
      '--bg-subtle': '#301d18',
      '--border-default': '#4c2c24',
      '--border-strong': '#8f5a45',
      '--text-primary': '#f7e7d8',
      '--text-secondary': '#dabaa6',
      '--text-muted': '#aa8b79',

      '--primary': '#f0733a',
      '--primary-hover': '#f38c5e',
      '--primary-soft': '#3b1d13',
      '--primary-fg': '#130b0a',

      '--accent': '#f2b04a',
      '--accent-hover': '#f4be6b',
      '--accent-soft': '#3d2a11',
      '--accent-fg': '#130b0a',

      '--status-active': '#7bd29a',
      '--status-active-bg': '#30362a',
      '--status-risk': '#f2b04a',
      '--status-risk-bg': '#45301c',
      '--status-conflict': '#ff7f60',
      '--status-conflict-bg': '#472720',
      '--status-paused': '#a8968c',
      '--status-paused-bg': '#382b28',
      '--status-blocked': '#c0a184',
      '--status-blocked-bg': '#3c2d27',
      '--status-done': '#f2b04a',
      '--status-done-bg': '#49331d',

      '--edge-requires': '#dabaa6',
      '--edge-supports': '#7bd29a',
      '--edge-competes': '#ff7f60',

      '--flame': '#ff9a3c',
      '--smoke': 'rgba(26, 13, 11, 0.72)',
      '--shadow-tile': '0 4px 14px rgba(0, 0, 0, 0.45)',
      '--shadow-hud': '0 10px 28px rgba(0, 0, 0, 0.5)',
      '--mote-color': 'rgba(255, 130, 40, 0.85)',
    },
    background: {
      kind: 'image',
      imageUrl: '/themes/fin-del-mundo/bg-dark.svg',
      overlayCss:
        'radial-gradient(circle at 50% 45%, rgba(19, 11, 10, 0.26), rgba(5, 2, 2, 0.64) 100%)',
      showGridDots: false,
    },
    animations: {
      supported: true,
      label: 'Halo de fuego, llamas, humo y brasas',
      AmbientLayer: FinDelMundoNightAmbientLayer,
      animateSynergyEdges: true,
    },
    tileClassName: 'tile-fin-del-mundo-night',
    tierBadgeClassName: 'tier-fin-del-mundo-night',
  },
};
