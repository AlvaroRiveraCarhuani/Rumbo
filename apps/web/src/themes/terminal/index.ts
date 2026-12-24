import type { ThemePack } from '../types';
import { TerminalAmbientLayer, TerminalNightAmbientLayer } from './AmbientLayer';
import { brandIcon, resolveTerminalIcon } from './icons';

export const terminalTheme: ThemePack = {
  id: 'terminal',
  name: 'Terminal',
  subtitle: 'Papel continuo de día y CRT de fósforo verde de noche',
  colorScheme: 'light',
  previewSwatches: ['#f4f1e1', '#1f6f4a', '#9a5800'],
  tierLabels: [
    { roman: 'I', label: 'Init' },
    { roman: 'II', label: 'Proceso' },
    { roman: 'III', label: 'Sistema' },
    { roman: 'IV', label: 'Release' },
  ],
  tokens: {
    '--font-display': '"Space Mono", ui-monospace, "Courier New", monospace',
    '--font-body': '"IBM Plex Mono", ui-monospace, "Courier New", monospace',

    '--bg-canvas': '#f4f1e1',
    '--bg-surface': '#fbf9ee',
    '--bg-subtle': '#e6e1cc',
    '--border-default': '#c2bb9e',
    '--border-strong': '#6e6a52',
    '--text-primary': '#17271e',
    '--text-secondary': '#3d5148',
    '--text-muted': '#56675d',

    '--primary': '#1f6f4a',
    '--primary-hover': '#185a3b',
    '--primary-soft': '#dce9dc',
    '--primary-fg': '#fbf9ee',

    '--accent': '#9a5800',
    '--accent-hover': '#7f4800',
    '--accent-soft': '#f5e6c8',
    '--accent-fg': '#fffbf2',

    '--status-active': '#1f7a4c',
    '--status-active-bg': '#dcead9',
    '--status-risk': '#8f5c00',
    '--status-risk-bg': '#f2e5c9',
    '--status-conflict': '#a3232b',
    '--status-conflict-bg': '#f2dad8',
    '--status-paused': '#545c62',
    '--status-paused-bg': '#e6e5de',
    '--status-blocked': '#6b5c3a',
    '--status-blocked-bg': '#eae4d3',
    '--status-done': '#9a5800',
    '--status-done-bg': '#f1e4c9',

    '--edge-requires': '#3d5148',
    '--edge-supports': '#1f7a4c',
    '--edge-competes': '#a3232b',

    '--shadow-tile': '3px 3px 0 rgba(110, 106, 82, 0.3)',
    '--shadow-hud': '0 6px 0 rgba(110, 106, 82, 0.18)',
    '--mote-color': 'rgba(31, 111, 74, 0.55)',
  },
  background: {
    kind: 'image',
    imageUrl: '/themes/terminal/bg-light.svg',
    overlayCss:
      'radial-gradient(circle at 50% 45%, rgba(251, 249, 238, 0.28), rgba(31, 111, 74, 0.18) 100%)',
    showGridDots: false,
  },
  icons: {
    brand: brandIcon,
    resolveGoalIcon: resolveTerminalIcon,
  },
  animations: {
    supported: true,
    label: 'Prompt en vivo, cabezal de impresora, indicadores y marcas de tinta',
    AmbientLayer: TerminalAmbientLayer,
    animateSynergyEdges: true,
  },
  tileClassName: 'tile-terminal',
  tierBadgeClassName: 'tier-terminal',
  night: {
    colorScheme: 'dark',
    previewSwatches: ['#04100a', '#4be08a', '#ffb84d'],
    tokens: {
      '--font-display': '"Space Mono", ui-monospace, "Courier New", monospace',
      '--font-body': '"IBM Plex Mono", ui-monospace, "Courier New", monospace',

      '--bg-canvas': '#04100a',
      '--bg-surface': '#0a1d14',
      '--bg-subtle': '#112e20',
      '--border-default': '#1d4a35',
      '--border-strong': '#3f8a64',
      '--text-primary': '#dcffe9',
      '--text-secondary': '#a8d9bd',
      '--text-muted': '#7fb79a',

      '--primary': '#4be08a',
      '--primary-hover': '#6be8a0',
      '--primary-soft': '#0f2c1d',
      '--primary-fg': '#04100a',

      '--accent': '#ffb84d',
      '--accent-hover': '#ffc770',
      '--accent-soft': '#33270f',
      '--accent-fg': '#04100a',

      '--status-active': '#4be08a',
      '--status-active-bg': '#103020',
      '--status-risk': '#ffb84d',
      '--status-risk-bg': '#2e2310',
      '--status-conflict': '#ff7a70',
      '--status-conflict-bg': '#2e1717',
      '--status-paused': '#93a89b',
      '--status-paused-bg': '#182921',
      '--status-blocked': '#b99a6b',
      '--status-blocked-bg': '#262318',
      '--status-done': '#ffb84d',
      '--status-done-bg': '#332710',

      '--edge-requires': '#a8d9bd',
      '--edge-supports': '#4be08a',
      '--edge-competes': '#ff7a70',

      '--shadow-tile': '0 0 0 1px rgba(75, 224, 138, 0.35), 0 0 18px rgba(75, 224, 138, 0.22)',
      '--shadow-hud': '0 6px 0 rgba(0, 0, 0, 0.45)',
      '--mote-color': 'rgba(75, 224, 138, 0.7)',
    },
    background: {
      kind: 'image',
      imageUrl: '/themes/terminal/bg-dark.svg',
      overlayCss:
        'radial-gradient(circle at 50% 45%, rgba(4, 16, 10, 0.34), rgba(1, 5, 3, 0.66) 100%)',
      showGridDots: false,
    },
    animations: {
      supported: true,
      label: 'Prompt CRT, haz de barrido, indicadores y lluvia de glifos',
      AmbientLayer: TerminalNightAmbientLayer,
      animateSynergyEdges: true,
    },
    tileClassName: 'tile-terminal-night',
    tierBadgeClassName: 'tier-terminal-night',
  },
};
