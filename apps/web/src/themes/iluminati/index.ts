import type { ThemePack } from '../types';
import { IluminatiAmbientLayer, IluminatiNightAmbientLayer } from './AmbientLayer';
import { brandIcon, resolveIluminatiIcon } from './icons';

export const iluminatiTheme: ThemePack = {
  id: 'iluminati',
  name: 'Orden Iluminada',
  subtitle: 'Billete grabado en verde, sellos y miradas ocultas',
  colorScheme: 'light',
  previewSwatches: ['#e1e9d6', '#1c5c3a', '#7c5c12'],
  tierLabels: [
    { roman: 'I', label: 'Aprendiz' },
    { roman: 'II', label: 'Sello' },
    { roman: 'III', label: 'Cámara' },
    { roman: 'IV', label: 'Orden' },
  ],
  tokens: {
    '--font-display': '"Playfair Display", Georgia, serif',
    '--font-body': '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif',

    '--bg-canvas': '#e1e9d6',
    '--bg-surface': '#f4f8ee',
    '--bg-subtle': '#cddabd',
    '--border-default': '#a9ba98',
    '--border-strong': '#567a52',
    '--text-primary': '#10231a',
    '--text-secondary': '#324a38',
    '--text-muted': '#56705a',

    '--primary': '#1c5c3a',
    '--primary-hover': '#184f32',
    '--primary-soft': '#cfe2d2',
    '--primary-fg': '#f4f8ee',

    '--accent': '#7c5c12',
    '--accent-hover': '#6b4f0f',
    '--accent-soft': '#efe3c2',
    '--accent-fg': '#fffaf0',

    '--status-active': '#1f6b3f',
    '--status-active-bg': '#d6e4d6',
    '--status-risk': '#8f5c0e',
    '--status-risk-bg': '#e6e2cf',
    '--status-conflict': '#a52a2a',
    '--status-conflict-bg': '#e9dbd3',
    '--status-paused': '#5b6658',
    '--status-paused-bg': '#dfe4d9',
    '--status-blocked': '#6c6242',
    '--status-blocked-bg': '#e1e3d6',
    '--status-done': '#7c5c12',
    '--status-done-bg': '#e1dfcb',

    '--edge-requires': '#324a38',
    '--edge-supports': '#1f6b3f',
    '--edge-competes': '#a52a2a',

    '--shadow-tile': '0 4px 12px rgba(16, 35, 26, 0.14)',
    '--shadow-hud': '0 8px 24px rgba(16, 35, 26, 0.14)',
    '--mote-color': 'rgba(227, 195, 106, 0.55)',
  },
  background: {
    kind: 'image',
    imageUrl: '/themes/iluminati/bg-light.svg',
    overlayCss:
      'radial-gradient(circle at 50% 45%, rgba(244, 248, 238, 0.22), rgba(28, 92, 58, 0.24) 100%)',
    showGridDots: false,
  },
  icons: {
    brand: brandIcon,
    resolveGoalIcon: resolveIluminatiIcon,
  },
  animations: {
    supported: true,
    label: 'Ojos que parpadean, sello giratorio y rayos pulsantes',
    AmbientLayer: IluminatiAmbientLayer,
    animateSynergyEdges: true,
  },
  tileClassName: 'tile-iluminati',
  tierBadgeClassName: 'tier-iluminati',
  night: {
    colorScheme: 'dark',
    previewSwatches: ['#07130f', '#5fd394', '#e6c35c'],
    tokens: {
      '--font-display': '"Playfair Display", Georgia, serif',
      '--font-body': '"IBM Plex Sans", -apple-system, BlinkMacSystemFont, sans-serif',

      '--bg-canvas': '#07130f',
      '--bg-surface': '#0f2019',
      '--bg-subtle': '#183127',
      '--border-default': '#2c4a3c',
      '--border-strong': '#5f8a72',
      '--text-primary': '#e8f2e6',
      '--text-secondary': '#b4c9b8',
      '--text-muted': '#82998a',

      '--primary': '#5fd394',
      '--primary-hover': '#7cdba7',
      '--primary-soft': '#143126',
      '--primary-fg': '#07130f',

      '--accent': '#e6c35c',
      '--accent-hover': '#ebce79',
      '--accent-soft': '#332c14',
      '--accent-fg': '#07130f',

      '--status-active': '#5fd394',
      '--status-active-bg': '#1d402f',
      '--status-risk': '#e8b85c',
      '--status-risk-bg': '#363b25',
      '--status-conflict': '#ef7f72',
      '--status-conflict-bg': '#373129',
      '--status-paused': '#98a89c',
      '--status-paused-bg': '#283831',
      '--status-blocked': '#b3a071',
      '--status-blocked-bg': '#2d3729',
      '--status-done': '#e6c35c',
      '--status-done-bg': '#3a4126',

      '--edge-requires': '#b4c9b8',
      '--edge-supports': '#5fd394',
      '--edge-competes': '#ef7f72',

      '--shadow-tile': '0 4px 14px rgba(0, 0, 0, 0.45)',
      '--shadow-hud': '0 10px 28px rgba(0, 0, 0, 0.5)',
      '--mote-color': 'rgba(120, 240, 175, 0.55)',
    },
    background: {
      kind: 'image',
      imageUrl: '/themes/iluminati/bg-dark.svg',
      overlayCss:
        'radial-gradient(circle at 50% 45%, rgba(7, 19, 15, 0.24), rgba(1, 6, 4, 0.6) 100%)',
      showGridDots: false,
    },
    animations: {
      supported: true,
      label: 'Ojos que brillan, sello giratorio y chispas esmeralda',
      AmbientLayer: IluminatiNightAmbientLayer,
      animateSynergyEdges: true,
    },
    tileClassName: 'tile-iluminati-night',
    tierBadgeClassName: 'tier-iluminati-night',
  },
};
