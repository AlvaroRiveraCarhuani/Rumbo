import type { ThemePack } from '../types';
import { AstralAmbientLayer, AstralNightAmbientLayer } from './AmbientLayer';
import { brandIcon, resolveAstralIcon } from './icons';

export const astralTheme: ThemePack = {
  id: 'astral',
  name: 'Cielo Astral',
  subtitle: 'Carta celeste, azul sereno y oro estelar',
  colorScheme: 'light',
  previewSwatches: ['#e9e3d4', '#2f4a8a', '#8f6210'],
  tierLabels: [
    { roman: 'I', label: 'Semilla' },
    { roman: 'II', label: 'Órbita' },
    { roman: 'III', label: 'Constelación' },
    { roman: 'IV', label: 'Zenit' },
  ],
  tokens: {
    '--font-display': '"Cormorant Garamond", Georgia, serif',
    '--font-body': '"Manrope", -apple-system, BlinkMacSystemFont, sans-serif',

    '--bg-canvas': '#e9e3d4',
    '--bg-surface': '#faf7ef',
    '--bg-subtle': '#dcd5c2',
    '--border-default': '#c3baa4',
    '--border-strong': '#8a8068',
    '--text-primary': '#1d2438',
    '--text-secondary': '#4a5168',
    '--text-muted': '#6e7488',

    '--primary': '#2f4a8a',
    '--primary-hover': '#284077',
    '--primary-soft': '#dbe3f5',
    '--primary-fg': '#fbf6ea',

    '--accent': '#8f6210',
    '--accent-hover': '#7b540e',
    '--accent-soft': '#f3e6c8',
    '--accent-fg': '#fffaf0',

    '--status-active': '#2f7a55',
    '--status-active-bg': '#dee6d9',
    '--status-risk': '#956010',
    '--status-risk-bg': '#ece2d0',
    '--status-conflict': '#a32a32',
    '--status-conflict-bg': '#eedad5',
    '--status-paused': '#5f6474',
    '--status-paused-bg': '#e4e2de',
    '--status-blocked': '#7d6a4a',
    '--status-blocked-bg': '#e8e3d8',
    '--status-done': '#8f6210',
    '--status-done-bg': '#e9dfcb',

    '--edge-requires': '#4a5168',
    '--edge-supports': '#2f7a55',
    '--edge-competes': '#a32a32',

    '--shadow-tile': '0 4px 12px rgba(29, 36, 56, 0.14)',
    '--shadow-hud': '0 8px 24px rgba(29, 36, 56, 0.14)',
    '--mote-color': 'rgba(242, 201, 106, 0.55)',
  },
  background: {
    kind: 'image',
    imageUrl: '/themes/astral/bg-light.svg',
    overlayCss:
      'radial-gradient(circle at 50% 45%, rgba(250, 247, 239, 0.22), rgba(47, 74, 138, 0.24) 100%)',
    showGridDots: false,
  },
  icons: {
    brand: brandIcon,
    resolveGoalIcon: resolveAstralIcon,
  },
  animations: {
    supported: true,
    label: 'Rueda zodiacal girando, constelación que parpadea y estrella fugaz',
    AmbientLayer: AstralAmbientLayer,
    animateSynergyEdges: true,
  },
  tileClassName: 'tile-astral',
  tierBadgeClassName: 'tier-astral',
  night: {
    colorScheme: 'dark',
    previewSwatches: ['#0b1024', '#8fa8f5', '#e8c26a'],
    tokens: {
      '--font-display': '"Cormorant Garamond", Georgia, serif',
      '--font-body': '"Manrope", -apple-system, BlinkMacSystemFont, sans-serif',

      '--bg-canvas': '#0b1024',
      '--bg-surface': '#151b36',
      '--bg-subtle': '#232b4d',
      '--border-default': '#3c4771',
      '--border-strong': '#7c8ab8',
      '--text-primary': '#f1ecdf',
      '--text-secondary': '#c9c3d8',
      '--text-muted': '#948fb0',

      '--primary': '#e8c26a',
      '--primary-hover': '#f0cf7e',
      '--primary-soft': 'rgba(232, 194, 106, 0.14)',
      '--primary-fg': '#14110a',

      '--accent': '#8fa8f5',
      '--accent-hover': '#a3b8f7',
      '--accent-soft': 'rgba(143, 168, 245, 0.14)',
      '--accent-fg': '#0b1024',

      '--status-active': '#5fc48f',
      '--status-active-bg': '#223946',
      '--status-risk': '#e6b45c',
      '--status-risk-bg': '#3b373d',
      '--status-conflict': '#ef7a7a',
      '--status-conflict-bg': '#3c2c42',
      '--status-paused': '#9c97ad',
      '--status-paused-bg': '#2d314b',
      '--status-blocked': '#b09a76',
      '--status-blocked-bg': '#313242',
      '--status-done': '#e8c26a',
      '--status-done-bg': '#3f3c40',

      '--edge-requires': '#c9c3d8',
      '--edge-supports': '#5fc48f',
      '--edge-competes': '#ef7a7a',

      '--shadow-tile': '0 4px 14px rgba(0, 0, 0, 0.4)',
      '--shadow-hud': '0 10px 28px rgba(0, 0, 0, 0.45)',
      '--mote-color': 'rgba(190, 210, 255, 0.55)',
    },
    background: {
      kind: 'image',
      imageUrl: '/themes/astral/bg-dark.svg',
      overlayCss:
        'radial-gradient(circle at 50% 45%, rgba(11, 16, 36, 0.24), rgba(2, 4, 12, 0.58) 100%)',
      showGridDots: false,
    },
    animations: {
      supported: true,
      label: 'Rueda zodiacal dorada, constelación y estrella fugaz',
      AmbientLayer: AstralNightAmbientLayer,
      animateSynergyEdges: true,
    },
    tileClassName: 'tile-astral-night',
    tierBadgeClassName: 'tier-astral-night',
  },
};
