import type { ThemePack } from '../types';
import { TintaYLluviaAmbientLayer, TintaYLluviaNightAmbientLayer } from './AmbientLayer';
import { brandIcon, resolveTintaYLluviaIcon } from './icons';

export const tintaYLluviaTheme: ThemePack = {
  id: 'tinta-y-lluvia',
  name: 'Tinta y Lluvia',
  subtitle: 'Manga noir: tinta y cristal roto de día, lluvia carmesí de noche',
  colorScheme: 'light',
  previewSwatches: ['#efe9dc', '#2b3a5c', '#a8242c'],
  tierLabels: [
    { roman: 'I', label: 'Trazo' },
    { roman: 'II', label: 'Viñeta' },
    { roman: 'III', label: 'Capítulo' },
    { roman: 'IV', label: 'Tomo' },
  ],
  tokens: {
    '--font-display': '"Oswald", "Barlow Condensed", sans-serif',
    '--font-body': '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',

    '--bg-canvas': '#efe9dc',
    '--bg-surface': '#faf6ec',
    '--bg-subtle': '#e2dac8',
    '--border-default': '#c7bda7',
    '--border-strong': '#7d745f',
    '--text-primary': '#1b1a20',
    '--text-secondary': '#44424e',
    '--text-muted': '#6c6975',

    '--primary': '#2b3a5c',
    '--primary-hover': '#23304d',
    '--primary-soft': '#dde2ee',
    '--primary-fg': '#faf6ec',

    '--accent': '#a8242c',
    '--accent-hover': '#8d1e25',
    '--accent-soft': '#f3dcda',
    '--accent-fg': '#faf6ec',

    '--status-active': '#2c6a4f',
    '--status-active-bg': '#dce9e0',
    '--status-risk': '#8d5c10',
    '--status-risk-bg': '#efe2c9',
    '--status-conflict': '#a32a32',
    '--status-conflict-bg': '#f3d9d8',
    '--status-paused': '#605f6b',
    '--status-paused-bg': '#e5e2e8',
    '--status-blocked': '#7a6e5b',
    '--status-blocked-bg': '#e8e2d5',
    '--status-done': '#2c6a4f',
    '--status-done-bg': '#d5e6dc',

    '--edge-requires': '#44424e',
    '--edge-supports': '#2c6a4f',
    '--edge-competes': '#a32a32',

    '--shadow-tile': '5px 5px 0 rgba(27, 26, 32, 0.2)',
    '--shadow-hud': '7px 7px 0 rgba(27, 26, 32, 0.16)',
    '--mote-color': 'rgba(43, 58, 92, 0.45)',
  },
  background: {
    kind: 'image',
    imageUrl: '/themes/tinta-y-lluvia/bg-light.webp',
    overlayCss:
      'radial-gradient(circle at 50% 45%, rgba(248, 243, 232, 0.5), rgba(22, 22, 32, 0.42) 100%)',
    showGridDots: false,
  },
  icons: {
    brand: brandIcon,
    resolveGoalIcon: resolveTintaYLluviaIcon,
  },
  animations: {
    supported: true,
    label: 'Destello en el cristal, pulso de los ojos y esquirlas de vidrio',
    AmbientLayer: TintaYLluviaAmbientLayer,
    animateSynergyEdges: true,
  },
  tileClassName: 'tile-tinta-y-lluvia',
  tierBadgeClassName: 'tier-tinta-y-lluvia',
  night: {
    colorScheme: 'dark',
    previewSwatches: ['#0a0a0e', '#d9dde8', '#e23b45'],
    tokens: {
      '--font-display': '"Oswald", "Barlow Condensed", sans-serif',
      '--font-body': '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',

      '--bg-canvas': '#0a0a0e',
      '--bg-surface': '#15151c',
      '--bg-subtle': '#22222d',
      '--border-default': '#3a3a48',
      '--border-strong': '#7f7f95',
      '--text-primary': '#f2ede3',
      '--text-secondary': '#c6c1b8',
      '--text-muted': '#938f9b',

      '--primary': '#d9dde8',
      '--primary-hover': '#eef0f5',
      '--primary-soft': '#232837',
      '--primary-fg': '#0a0a0e',

      '--accent': '#e23b45',
      '--accent-hover': '#f05a63',
      '--accent-soft': '#37161b',
      '--accent-fg': '#0a0a0e',

      '--status-active': '#5cc28f',
      '--status-active-bg': '#153022',
      '--status-risk': '#e6b45c',
      '--status-risk-bg': '#33260f',
      '--status-conflict': '#ef7a7a',
      '--status-conflict-bg': '#35161a',
      '--status-paused': '#9c97ad',
      '--status-paused-bg': '#211f2a',
      '--status-blocked': '#b09a76',
      '--status-blocked-bg': '#2a2419',
      '--status-done': '#5cc28f',
      '--status-done-bg': '#153022',

      '--edge-requires': '#c6c1b8',
      '--edge-supports': '#5cc28f',
      '--edge-competes': '#ef7a7a',

      '--shadow-tile': '5px 5px 0 rgba(0, 0, 0, 0.5)',
      '--shadow-hud': '7px 7px 0 rgba(0, 0, 0, 0.45)',
      '--mote-color': 'rgba(226, 59, 69, 0.6)',
    },
    background: {
      kind: 'image',
      imageUrl: '/themes/tinta-y-lluvia/bg-dark.webp',
      overlayCss:
        'radial-gradient(circle at 50% 45%, rgba(10, 10, 14, 0.18), rgba(4, 4, 8, 0.6) 100%)',
      showGridDots: false,
    },
    animations: {
      supported: true,
      label: 'Lluvia en dos capas sobre la página nocturna',
      AmbientLayer: TintaYLluviaNightAmbientLayer,
      animateSynergyEdges: true,
    },
    tileClassName: 'tile-tinta-y-lluvia-night',
    tierBadgeClassName: 'tier-tinta-y-lluvia-night',
  },
};
