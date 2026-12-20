import type { Goal } from '@rumbo/core';
import type { ThemePack } from '../types';
import { MedievalAmbientLayer } from './AmbientLayer';
import {
  MedievalBannerIcon,
  MedievalCastleIcon,
  MedievalCauldronIcon,
  MedievalCoinIcon,
  MedievalCrownIcon,
  MedievalHeartIcon,
  MedievalKeyIcon,
  MedievalMoonIcon,
  MedievalScrollIcon,
  MedievalShieldIcon,
  MedievalSwordIcon,
} from './icons';

function resolveMedievalIcon(goal: Goal) {
  const t = goal.title.toLowerCase();
  if (t.includes('dormir') || t.includes('sueño') || t.includes('descans')) return MedievalMoonIcon;
  if (t.includes('cocin') || t.includes('comid') || t.includes('nutri')) return MedievalCauldronIcon;
  if (t.includes('entren') || t.includes('fuerza') || t.includes('gimnas')) return MedievalSwordIcon;
  if (t.includes('invert') || t.includes('presupuest') || t.includes('ahorr') || t.includes('ibkr')) {
    return MedievalCoinIcon;
  }
  if (t.includes('certif') || t.includes('estud') || t.includes('curso')) return MedievalScrollIcon;
  if (t.includes('viaj') || t.includes('idiom')) return MedievalBannerIcon;
  if (goal.tagIds.includes('tag-finance')) return MedievalCoinIcon;
  if (goal.tagIds.includes('tag-health')) return MedievalHeartIcon;
  if (goal.tagIds.includes('tag-study')) return MedievalScrollIcon;
  if (goal.tagIds.includes('tag-work')) return MedievalKeyIcon;
  if (goal.kind === 'finite') return MedievalCrownIcon;
  return MedievalShieldIcon;
}

export const medievalTheme: ThemePack = {
  id: 'medieval',
  name: 'Reino Medieval',
  subtitle: 'Pergamino, hierro forjado y brasas de chimenea',
  colorScheme: 'light',
  previewSwatches: ['#e6d5b3', '#7c231e', '#8a5a0c'],
  tierLabels: [
    { roman: 'I', label: 'Aldea' },
    { roman: 'II', label: 'Feudo' },
    { roman: 'III', label: 'Bastión' },
    { roman: 'IV', label: 'Reino' },
  ],
  tokens: {
    '--font-display': '"Cinzel", "Fraunces", Georgia, serif',
    '--font-body': '"DM Sans", -apple-system, BlinkMacSystemFont, sans-serif',

    '--bg-canvas': '#e6d5b3',
    '--bg-surface': '#f8efdc',
    '--bg-subtle': '#dcc9a4',
    '--border-default': '#c2aa7f',
    '--border-strong': '#96784a',
    '--text-primary': '#2a1e12',
    '--text-secondary': '#59452c',
    '--text-muted': '#7f6847',

    '--primary': '#7c231e',
    '--primary-hover': '#641a16',
    '--primary-soft': '#f0dcd6',
    '--primary-fg': '#fbf4e4',

    '--accent': '#8a5a0c',
    '--accent-hover': '#6f4708',
    '--accent-soft': '#f3e3c0',
    '--accent-fg': '#fbf4e4',

    '--status-active': '#3f6b35',
    '--status-active-bg': '#e3ecd4',
    '--status-risk': '#9a5a10',
    '--status-risk-bg': '#f6e2c0',
    '--status-conflict': '#a32620',
    '--status-conflict-bg': '#f5d8d4',
    '--status-paused': '#5f5a4f',
    '--status-paused-bg': '#e8e1d2',
    '--status-blocked': '#7a6242',
    '--status-blocked-bg': '#eee0c6',
    '--status-done': '#8a5a0c',
    '--status-done-bg': '#f5e6c4',

    '--edge-requires': '#4a331c',
    '--edge-supports': '#3f6b35',
    '--edge-competes': '#a32620',

    '--shadow-tile': '0 4px 12px rgba(42, 30, 18, 0.14), 0 1px 2px rgba(42, 30, 18, 0.08)',
    '--shadow-hud': '0 8px 24px rgba(42, 30, 18, 0.18), 0 2px 6px rgba(42, 30, 18, 0.08)',
    '--mote-color': 'rgba(210, 140, 40, 0.55)',
  },
  background: {
    kind: 'image',
    imageUrl: '/themes/medieval/bg-light.svg',
    overlayCss:
      'radial-gradient(circle at 50% 45%, rgba(248, 239, 220, 0.18), rgba(74, 51, 28, 0.26) 100%)',
    showGridDots: false,
  },
  icons: {
    brand: MedievalCastleIcon,
    resolveGoalIcon: resolveMedievalIcon,
  },
  animations: {
    supported: true,
    label: 'Brasas de chimenea y luz de antorcha',
    AmbientLayer: MedievalAmbientLayer,
    animateSynergyEdges: true,
  },
  tileClassName: 'tile-medieval',
  tierBadgeClassName: 'tier-medieval',
};
