import type { ThemePack } from '../types';
import { SakuraMedianocheAmbientLayer, SakuraMedianocheNightAmbientLayer } from './AmbientLayer';
import { brandIcon, resolveSakuraMedianocheIcon } from './icons';

export const sakuraMedianocheTheme: ThemePack = {
  id: 'sakura-medianoche',
  name: 'Sakura de Medianoche',
  subtitle: 'Luna carmesí, neón, faroles de papel y pétalos de sakura',
  colorScheme: 'light',
  previewSwatches: ['#eadfe8', '#a12763', '#0f5d71'],
  tierLabels: [
    { roman: 'I', label: 'Brote' },
    { roman: 'II', label: 'Torii' },
    { roman: 'III', label: 'Azotea' },
    { roman: 'IV', label: 'Floración' },
  ],
  tokens: {
    '--font-display': '"Shippori Mincho", Georgia, serif',
    '--font-body': '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',

    '--bg-canvas': '#eadfe8',
    '--bg-surface': '#fbf6f9',
    '--bg-subtle': '#dccbd8',
    '--border-default': '#8a7186',
    '--border-strong': '#6e5369',
    '--text-primary': '#241a30',
    '--text-secondary': '#4c3d58',
    '--text-muted': '#5c4e68',

    '--primary': '#a12763',
    '--primary-hover': '#8a2054',
    '--primary-soft': '#f6d9e6',
    '--primary-fg': '#fff7fb',

    '--accent': '#0f5d71',
    '--accent-hover': '#0c4d5e',
    '--accent-soft': '#d5edf2',
    '--accent-fg': '#f5fcfe',

    '--status-active': '#1e6443',
    '--status-active-bg': '#d8e8e0',
    '--status-risk': '#784b06',
    '--status-risk-bg': '#efe3cf',
    '--status-conflict': '#9c2436',
    '--status-conflict-bg': '#f2d9de',
    '--status-paused': '#584f6a',
    '--status-paused-bg': '#e4dfe9',
    '--status-blocked': '#655443',
    '--status-blocked-bg': '#e8e0d8',
    '--status-done': '#0f5d71',
    '--status-done-bg': '#d6eaef',

    '--edge-requires': '#4c3d58',
    '--edge-supports': '#1e6443',
    '--edge-competes': '#9c2436',

    '--shadow-tile': '0 4px 12px rgba(36, 26, 48, 0.16)',
    '--shadow-hud': '0 8px 24px rgba(36, 26, 48, 0.14)',
    '--mote-color': 'rgba(255, 183, 211, 0.7)',
  },
  background: {
    kind: 'image',
    imageUrl: '/themes/sakura-medianoche/bg-light.svg',
    overlayCss:
      'radial-gradient(circle at 50% 45%, rgba(253, 246, 249, 0.25), rgba(120, 96, 130, 0.28) 100%)',
    showGridDots: false,
  },
  icons: {
    brand: brandIcon,
    resolveGoalIcon: resolveSakuraMedianocheIcon,
  },
  animations: {
    supported: true,
    label: 'Faroles de papel, neón suave, gato en la azotea y pétalos',
    AmbientLayer: SakuraMedianocheAmbientLayer,
    animateSynergyEdges: true,
  },
  tileClassName: 'tile-sakura-medianoche',
  tierBadgeClassName: 'tier-sakura-medianoche',
  night: {
    colorScheme: 'dark',
    previewSwatches: ['#030208', '#ff7eb6', '#7de3ff'],
    tokens: {
      '--font-display': '"Shippori Mincho", Georgia, serif',
      '--font-body': '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',

      '--bg-canvas': '#030208',
      '--bg-surface': '#090711',
      '--bg-subtle': '#131020',
      '--border-default': '#2c2847',
      '--border-strong': '#625a94',
      '--text-primary': '#eee9f5',
      '--text-secondary': '#b9b1cc',
      '--text-muted': '#8a80a6',

      '--primary': '#ff7eb6',
      '--primary-hover': '#ff96c4',
      '--primary-soft': '#24101f',
      '--primary-fg': '#090711',

      '--accent': '#7de3ff',
      '--accent-hover': '#9beaff',
      '--accent-soft': '#0d2229',
      '--accent-fg': '#030208',

      '--status-active': '#6fe0a8',
      '--status-active-bg': '#132c22',
      '--status-risk': '#ffc266',
      '--status-risk-bg': '#2e2211',
      '--status-conflict': '#ff6b7a',
      '--status-conflict-bg': '#2e121a',
      '--status-paused': '#a29dbb',
      '--status-paused-bg': '#1d1a2c',
      '--status-blocked': '#b39a8a',
      '--status-blocked-bg': '#241d1c',
      '--status-done': '#7de3ff',
      '--status-done-bg': '#102833',

      '--edge-requires': '#b9b1cc',
      '--edge-supports': '#6fe0a8',
      '--edge-competes': '#ff6b7a',

      '--shadow-tile': '0 6px 18px rgba(0, 0, 0, 0.75)',
      '--shadow-hud': '0 12px 32px rgba(0, 0, 0, 0.75)',
      '--mote-color': 'rgba(255, 126, 182, 0.65)',
    },
    background: {
      kind: 'image',
      imageUrl: '/themes/sakura-medianoche/bg-dark-v2.svg',
      overlayCss:
        'radial-gradient(circle at 50% 45%, rgba(3, 2, 8, 0.42), rgba(0, 0, 0, 0.74) 100%)',
      showGridDots: false,
    },
    animations: {
      supported: true,
      label: 'Luna carmesí, letreros de neón, faroles, estrella fugaz y pétalos',
      AmbientLayer: SakuraMedianocheNightAmbientLayer,
      animateSynergyEdges: true,
    },
    tileClassName: 'tile-sakura-medianoche-night',
    tierBadgeClassName: 'tier-sakura-medianoche-night',
  },
};
