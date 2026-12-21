import type { ThemePack } from '../types';
import { DraculaAmbientLayer, DraculaNightAmbientLayer } from './AmbientLayer';
import { brandIcon, resolveDraculaIcon } from './icons';

export const draculaTheme: ThemePack = {
  id: 'dracula',
  name: 'Noche de Drácula',
  subtitle: 'Alba brumosa, castillo gótico y velas carmesí',
  colorScheme: 'light',
  previewSwatches: ['#ece5e2', '#8f1f3a', '#96601a'],
  tierLabels: [
    { roman: 'I', label: 'Aldea' },
    { roman: 'II', label: 'Cripta' },
    { roman: 'III', label: 'Castillo' },
    { roman: 'IV', label: 'Linaje' },
  ],
  tokens: {
    '--font-display': '"Cinzel", Georgia, serif',
    '--font-body': '"Spectral", Georgia, serif',

    '--bg-canvas': '#ece5e2',
    '--bg-surface': '#faf6f4',
    '--bg-subtle': '#ddd1ce',
    '--border-default': '#c6b3b2',
    '--border-strong': '#8c7078',
    '--text-primary': '#2a1a22',
    '--text-secondary': '#57404a',
    '--text-muted': '#7d6670',

    '--primary': '#8f1f3a',
    '--primary-hover': '#7b1b32',
    '--primary-soft': '#f0d6dc',
    '--primary-fg': '#fbf6ea',

    '--accent': '#96601a',
    '--accent-hover': '#815316',
    '--accent-soft': '#f3e3cb',
    '--accent-fg': '#fffaf0',

    '--status-active': '#2e7d57',
    '--status-active-bg': '#dde5de',
    '--status-risk': '#96601a',
    '--status-risk-bg': '#ece1d5',
    '--status-conflict': '#a3252e',
    '--status-conflict-bg': '#eed9d8',
    '--status-paused': '#625a68',
    '--status-paused-bg': '#e5e0e0',
    '--status-blocked': '#7d6a4a',
    '--status-blocked-bg': '#e8e2dc',
    '--status-done': '#96601a',
    '--status-done-bg': '#eaded1',

    '--edge-requires': '#57404a',
    '--edge-supports': '#2e7d57',
    '--edge-competes': '#a3252e',

    '--shadow-tile': '0 4px 12px rgba(42, 26, 34, 0.16)',
    '--shadow-hud': '0 8px 24px rgba(42, 26, 34, 0.14)',
    '--mote-color': 'rgba(150, 30, 50, 0.4)',
  },
  background: {
    kind: 'image',
    imageUrl: '/themes/dracula/bg-light.svg',
    overlayCss:
      'radial-gradient(circle at 50% 45%, rgba(250, 246, 244, 0.2), rgba(96, 72, 90, 0.24) 100%)',
    showGridDots: false,
  },
  icons: {
    brand: brandIcon,
    resolveGoalIcon: resolveDraculaIcon,
  },
  animations: {
    supported: true,
    label: 'Halo de luna, cuervos, niebla y gotas carmesí',
    AmbientLayer: DraculaAmbientLayer,
    animateSynergyEdges: true,
  },
  tileClassName: 'tile-dracula',
  tierBadgeClassName: 'tier-dracula',
  night: {
    colorScheme: 'dark',
    previewSwatches: ['#140b16', '#e8728a', '#e8ab68'],
    tokens: {
      '--font-display': '"Cinzel", Georgia, serif',
      '--font-body': '"Spectral", Georgia, serif',

      '--bg-canvas': '#140b16',
      '--bg-surface': '#1f1221',
      '--bg-subtle': '#2e1a2c',
      '--border-default': '#4d2b45',
      '--border-strong': '#8a5c78',
      '--text-primary': '#f6e9e3',
      '--text-secondary': '#d6bcc6',
      '--text-muted': '#a98fa0',

      '--primary': '#e8728a',
      '--primary-hover': '#ec8b9f',
      '--primary-soft': '#331a2c',
      '--primary-fg': '#140b16',

      '--accent': '#e8ab68',
      '--accent-hover': '#ecba83',
      '--accent-soft': '#3a2718',
      '--accent-fg': '#140b16',

      '--status-active': '#6fd09a',
      '--status-active-bg': '#2d3437',
      '--status-risk': '#eab55e',
      '--status-risk-bg': '#442f2c',
      '--status-conflict': '#f27a7a',
      '--status-conflict-bg': '#452531',
      '--status-paused': '#a294a8',
      '--status-paused-bg': '#372939',
      '--status-blocked': '#b89b7a',
      '--status-blocked-bg': '#3b2b31',
      '--status-done': '#e8ab68',
      '--status-done-bg': '#47312f',

      '--edge-requires': '#d6bcc6',
      '--edge-supports': '#6fd09a',
      '--edge-competes': '#f27a7a',

      '--shadow-tile': '0 4px 14px rgba(0, 0, 0, 0.4)',
      '--shadow-hud': '0 10px 28px rgba(0, 0, 0, 0.45)',
      '--mote-color': 'rgba(220, 50, 75, 0.55)',
    },
    background: {
      kind: 'image',
      imageUrl: '/themes/dracula/bg-dark.svg',
      overlayCss:
        'radial-gradient(circle at 50% 45%, rgba(20, 11, 22, 0.24), rgba(6, 3, 10, 0.6) 100%)',
      showGridDots: false,
    },
    animations: {
      supported: true,
      label: 'Halo carmesí, murciélagos, velas y niebla',
      AmbientLayer: DraculaNightAmbientLayer,
      animateSynergyEdges: true,
    },
    tileClassName: 'tile-dracula-night',
    tierBadgeClassName: 'tier-dracula-night',
  },
};
