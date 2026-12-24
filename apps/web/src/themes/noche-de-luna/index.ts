import type { ThemePack } from '../types';
import { NocheDeLunaAmbientLayer, NocheDeLunaNightAmbientLayer } from './AmbientLayer';
import { brandIcon, resolveNocheDeLunaIcon } from './icons';

export const nocheDeLunaTheme: ThemePack = {
  id: 'noche-de-luna',
  name: 'Noche de Luna',
  subtitle: 'Luna pálida entre nubes, isla en silueta y espejo de agua',
  colorScheme: 'light',
  previewSwatches: ['#dcdfe3', '#3a4690', '#6f6448'],
  tierLabels: [
    { roman: 'I', label: 'Orilla' },
    { roman: 'II', label: 'Espejo' },
    { roman: 'III', label: 'Isla' },
    { roman: 'IV', label: 'Plenilunio' },
  ],
  tokens: {
    '--font-display': '"Cormorant Garamond", Georgia, serif',
    '--font-body': '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',

    '--bg-canvas': '#dcdfe3',
    '--bg-surface': '#f2f3f5',
    '--bg-subtle': '#c6cad1',
    '--border-default': '#adb3bc',
    '--border-strong': '#7a828e',
    '--text-primary': '#14171d',
    '--text-secondary': '#414855',
    '--text-muted': '#565e6b',

    '--primary': '#3a4690',
    '--primary-hover': '#303a7a',
    '--primary-soft': '#dce0f3',
    '--primary-fg': '#f6f7fb',

    '--accent': '#6f6448',
    '--accent-hover': '#5e543c',
    '--accent-soft': '#ece8db',
    '--accent-fg': '#fbfaf6',

    '--status-active': '#2c7a5b',
    '--status-active-bg': '#d8e7e0',
    '--status-risk': '#8f6418',
    '--status-risk-bg': '#ece3d2',
    '--status-conflict': '#9c4a43',
    '--status-conflict-bg': '#eedcd9',
    '--status-paused': '#566069',
    '--status-paused-bg': '#dfe2e6',
    '--status-blocked': '#6f6a5c',
    '--status-blocked-bg': '#e4e2dc',
    '--status-done': '#6f6448',
    '--status-done-bg': '#e9e5d8',

    '--edge-requires': '#414855',
    '--edge-supports': '#2c7a5b',
    '--edge-competes': '#9c4a43',

    '--shadow-tile': '0 4px 12px rgba(20, 23, 29, 0.16)',
    '--shadow-hud': '0 8px 24px rgba(20, 23, 29, 0.14)',
    '--mote-color': 'rgba(255, 255, 255, 0.65)',
  },
  background: {
    kind: 'image',
    imageUrl: '/themes/noche-de-luna/bg-light.svg',
    overlayCss:
      'radial-gradient(circle at 50% 45%, rgba(242, 243, 244, 0.22), rgba(95, 102, 111, 0.3) 100%)',
    showGridDots: false,
  },
  icons: {
    brand: brandIcon,
    resolveGoalIcon: resolveNocheDeLunaIcon,
  },
  animations: {
    supported: true,
    label: 'Sol velado, nubes suaves, ondas en el agua y bruma del alba',
    AmbientLayer: NocheDeLunaAmbientLayer,
    animateSynergyEdges: true,
  },
  tileClassName: 'tile-noche-de-luna',
  tierBadgeClassName: 'tier-noche-de-luna',
  night: {
    colorScheme: 'dark',
    previewSwatches: ['#05060a', '#9aa5ff', '#d9d2bd'],
    tokens: {
      '--font-display': '"Cormorant Garamond", Georgia, serif',
      '--font-body': '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',

      '--bg-canvas': '#05060a',
      '--bg-surface': '#0c0f16',
      '--bg-subtle': '#141924',
      '--border-default': '#1e2532',
      '--border-strong': '#364052',
      '--text-primary': '#e8ebf2',
      '--text-secondary': '#aab3c4',
      '--text-muted': '#7d879a',

      '--primary': '#9aa5ff',
      '--primary-hover': '#aeb7ff',
      '--primary-soft': '#161c33',
      '--primary-fg': '#05060a',

      '--accent': '#d9d2bd',
      '--accent-hover': '#e4decb',
      '--accent-soft': '#24221b',
      '--accent-fg': '#05060a',

      '--status-active': '#78c6a2',
      '--status-active-bg': '#172c26',
      '--status-risk': '#dbb26e',
      '--status-risk-bg': '#2b2419',
      '--status-conflict': '#e08d85',
      '--status-conflict-bg': '#2d1b1d',
      '--status-paused': '#97a1b3',
      '--status-paused-bg': '#1b212d',
      '--status-blocked': '#9c9585',
      '--status-blocked-bg': '#22211e',
      '--status-done': '#d9d2bd',
      '--status-done-bg': '#2a2821',

      '--edge-requires': '#aab3c4',
      '--edge-supports': '#78c6a2',
      '--edge-competes': '#e08d85',

      '--shadow-tile': '0 6px 16px rgba(0, 0, 0, 0.6)',
      '--shadow-hud': '0 10px 28px rgba(0, 0, 0, 0.55)',
      '--mote-color': 'rgba(210, 216, 226, 0.45)',
    },
    background: {
      kind: 'image',
      imageUrl: '/themes/noche-de-luna/bg-dark.svg',
      overlayCss:
        'radial-gradient(circle at 50% 45%, rgba(5, 6, 10, 0.3), rgba(0, 0, 0, 0.62) 100%)',
      showGridDots: false,
    },
    animations: {
      supported: true,
      label: 'Halo lunar, nubes oscuras, ondas en el lago, cuervo y ceniza lunar',
      AmbientLayer: NocheDeLunaNightAmbientLayer,
      animateSynergyEdges: true,
    },
    tileClassName: 'tile-noche-de-luna-night',
    tierBadgeClassName: 'tier-noche-de-luna-night',
  },
};
