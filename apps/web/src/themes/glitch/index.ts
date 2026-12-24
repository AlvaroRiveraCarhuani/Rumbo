import type { ThemePack } from '../types';
import { GlitchAmbientLayer, GlitchNightAmbientLayer } from './AmbientLayer';
import { brandIcon, resolveGlitchIcon } from './icons';

export const glitchTheme: ThemePack = {
  id: 'glitch',
  name: 'Glitch Art',
  subtitle: 'Señal desplazada en cian y magenta, pista de seguimiento y neón corrupto',
  colorScheme: 'light',
  previewSwatches: ['#f2efe9', '#0b6f8f', '#b8176f'],
  tierLabels: [
    { roman: 'I', label: 'Señal' },
    { roman: 'II', label: 'Canal' },
    { roman: 'III', label: 'Trama' },
    { roman: 'IV', label: 'Núcleo' },
  ],
  tokens: {
    '--font-display': '"Chakra Petch", ui-sans-serif, system-ui, sans-serif',
    '--font-body': '"Space Grotesk", ui-sans-serif, system-ui, sans-serif',

    '--bg-canvas': '#f2efe9',
    '--bg-surface': '#fffdf8',
    '--bg-subtle': '#e4dfd6',
    '--border-default': '#c3bdb2',
    '--border-strong': '#4a444f',
    '--text-primary': '#16121c',
    '--text-secondary': '#3a3342',
    '--text-muted': '#5b5364',

    '--primary': '#0b6f8f',
    '--primary-hover': '#095c77',
    '--primary-soft': '#d6eef3',
    '--primary-fg': '#fffdf8',

    '--accent': '#b8176f',
    '--accent-hover': '#9a125c',
    '--accent-soft': '#fbe0ee',
    '--accent-fg': '#fffdf8',

    '--status-active': '#0c7a5f',
    '--status-active-bg': '#d7ebe4',
    '--status-risk': '#9a5b00',
    '--status-risk-bg': '#f2e5ce',
    '--status-conflict': '#b31b2c',
    '--status-conflict-bg': '#f5d8dc',
    '--status-paused': '#57505e',
    '--status-paused-bg': '#e6e3e9',
    '--status-blocked': '#6d5a2e',
    '--status-blocked-bg': '#eae4d5',
    '--status-done': '#b8176f',
    '--status-done-bg': '#f8dce9',

    '--edge-requires': '#3a3342',
    '--edge-supports': '#0c7a5f',
    '--edge-competes': '#b31b2c',

    '--shadow-tile': '5px 5px 0 rgba(184, 23, 111, 0.28)',
    '--shadow-hud': '6px 6px 0 rgba(184, 23, 111, 0.22)',
    '--mote-color': 'rgba(11, 111, 143, 0.45)',
  },
  background: {
    kind: 'image',
    imageUrl: '/themes/glitch/bg-light.svg',
    overlayCss:
      'radial-gradient(circle at 50% 45%, rgba(255, 253, 248, 0.3), rgba(22, 18, 28, 0.12) 100%)',
    showGridDots: false,
  },
  icons: {
    brand: brandIcon,
    resolveGoalIcon: resolveGlitchIcon,
  },
  animations: {
    supported: true,
    label: 'Señal glitch en vivo, barra de seguimiento, indicadores y fragmentos RGB',
    AmbientLayer: GlitchAmbientLayer,
    animateSynergyEdges: true,
  },
  tileClassName: 'tile-glitch',
  tierBadgeClassName: 'tier-glitch',
  night: {
    colorScheme: 'dark',
    previewSwatches: ['#06040b', '#35e6d6', '#ff4fb5'],
    tokens: {
      '--font-display': '"Chakra Petch", ui-sans-serif, system-ui, sans-serif',
      '--font-body': '"Space Grotesk", ui-sans-serif, system-ui, sans-serif',

      '--bg-canvas': '#06040b',
      '--bg-surface': '#100c18',
      '--bg-subtle': '#1a1326',
      '--border-default': '#32274a',
      '--border-strong': '#7d63b8',
      '--text-primary': '#f4eeff',
      '--text-secondary': '#cbbce8',
      '--text-muted': '#9f8fc0',

      '--primary': '#35e6d6',
      '--primary-hover': '#5cf0e3',
      '--primary-soft': '#0c2c30',
      '--primary-fg': '#06040b',

      '--accent': '#ff4fb5',
      '--accent-hover': '#ff73c4',
      '--accent-soft': '#3a1230',
      '--accent-fg': '#06040b',

      '--status-active': '#35e6d6',
      '--status-active-bg': '#0f2d32',
      '--status-risk': '#ffc24d',
      '--status-risk-bg': '#322512',
      '--status-conflict': '#ff5c7c',
      '--status-conflict-bg': '#341422',
      '--status-paused': '#a295bb',
      '--status-paused-bg': '#20192e',
      '--status-blocked': '#d3ab6e',
      '--status-blocked-bg': '#2a221c',
      '--status-done': '#ff4fb5',
      '--status-done-bg': '#36142e',

      '--edge-requires': '#cbbce8',
      '--edge-supports': '#35e6d6',
      '--edge-competes': '#ff5c7c',

      '--shadow-tile': '5px 5px 0 rgba(255, 79, 181, 0.36)',
      '--shadow-hud': '6px 6px 0 rgba(255, 79, 181, 0.28)',
      '--mote-color': 'rgba(53, 230, 214, 0.65)',
    },
    background: {
      kind: 'image',
      imageUrl: '/themes/glitch/bg-dark.svg',
      overlayCss:
        'radial-gradient(circle at 50% 45%, rgba(6, 4, 11, 0.34), rgba(2, 1, 5, 0.66) 100%)',
      showGridDots: false,
    },
    animations: {
      supported: true,
      label: 'Texto glitch RGB, barra de seguimiento, barrido de pantalla y bloques de datos',
      AmbientLayer: GlitchNightAmbientLayer,
      animateSynergyEdges: true,
    },
    tileClassName: 'tile-glitch-night',
    tierBadgeClassName: 'tier-glitch-night',
  },
};
