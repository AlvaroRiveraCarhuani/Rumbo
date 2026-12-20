import {
  Anchor,
  BookOpen,
  Coins,
  Compass,
  Crown,
  Flame,
  Heart,
  Map,
  MoonStar,
  ScrollText,
  Shield,
  Ship,
  UtensilsCrossed,
} from 'lucide-react';
import type { Goal } from '@rumbo/core';
import type { ThemePack } from '../types';
import { CartografiaAmbientLayer } from './AmbientLayer';

function resolveCartografiaIcon(goal: Goal) {
  const t = goal.title.toLowerCase();
  if (t.includes('dormir') || t.includes('sueño') || t.includes('descans')) return MoonStar;
  if (t.includes('cocin') || t.includes('comid') || t.includes('nutri')) return UtensilsCrossed;
  if (t.includes('entren') || t.includes('fuerza') || t.includes('gimnas')) return Shield;
  if (t.includes('invert') || t.includes('presupuest') || t.includes('ahorr') || t.includes('ibkr')) return Coins;
  if (t.includes('certif') || t.includes('estud') || t.includes('curso')) return ScrollText;
  if (t.includes('viaj') || t.includes('idiom')) return Ship;
  if (goal.tagIds.includes('tag-finance')) return Coins;
  if (goal.tagIds.includes('tag-health')) return Heart;
  if (goal.tagIds.includes('tag-study')) return BookOpen;
  if (goal.tagIds.includes('tag-work')) return Anchor;
  if (goal.kind === 'finite') return Crown;
  return Map;
}

export const cartografiaTheme: ThemePack = {
  id: 'cartografia',
  name: 'Cartografía',
  subtitle: 'Mapa náutico, tinta sepia y sellos de latón',
  colorScheme: 'light',
  previewSwatches: ['#e8d8b7', '#265c52', '#b8532a'],
  tierLabels: [
    { roman: 'I', label: 'Puerto Base' },
    { roman: 'II', label: 'Travesía' },
    { roman: 'III', label: 'Expedición' },
    { roman: 'IV', label: 'Legado' },
  ],
  tokens: {
    '--font-display': '"Fraunces", Georgia, serif',
    '--font-body': '"DM Sans", -apple-system, BlinkMacSystemFont, sans-serif',

    '--bg-canvas': '#e9dcc0',
    '--bg-surface': '#fbf6ea',
    '--bg-subtle': '#efe4cb',
    '--border-default': '#cbb68e',
    '--border-strong': '#a68b5b',
    '--text-primary': '#2c2115',
    '--text-secondary': '#5f4c34',
    '--text-muted': '#877052',
    '--ink-sepia': '#6b4e2e',

    '--primary': '#225e54',
    '--primary-hover': '#194941',
    '--primary-soft': '#dfeee9',
    '--primary-fg': '#fbf6ea',

    '--accent': '#b84f29',
    '--accent-hover': '#973e1e',
    '--accent-soft': '#f7e4da',
    '--accent-fg': '#fbf6ea',

    '--status-active': '#225e54',
    '--status-active-bg': '#dfeee9',
    '--status-risk': '#b56a12',
    '--status-risk-bg': '#faecd2',
    '--status-conflict': '#ad3932',
    '--status-conflict-bg': '#f8e1df',
    '--status-paused': '#6b645a',
    '--status-paused-bg': '#ebe5da',
    '--status-blocked': '#7d694f',
    '--status-blocked-bg': '#ede2cd',
    '--status-done': '#a67617',
    '--status-done-bg': '#f9ecc7',

    '--edge-requires': '#4f3b22',
    '--edge-supports': '#225e54',
    '--edge-competes': '#ad3932',

    '--shadow-tile': '0 4px 12px rgba(44, 33, 21, 0.14), 0 1px 2px rgba(44, 33, 21, 0.08)',
    '--shadow-hud': '0 8px 24px rgba(44, 33, 21, 0.16), 0 2px 6px rgba(44, 33, 21, 0.08)',
    '--mote-color': 'rgba(181, 134, 48, 0.45)',
  },
  background: {
    kind: 'image',
    imageUrl: '/themes/cartografia/map-bg.jpg',
    overlayCss:
      'radial-gradient(circle at 50% 45%, rgba(251, 246, 234, 0.12), rgba(92, 68, 35, 0.22) 100%)',
    showGridDots: false,
  },
  icons: {
    brand: Compass,
    resolveGoalIcon: resolveCartografiaIcon,
  },
  animations: {
    supported: true,
    label: 'Brújula y motas doradas',
    AmbientLayer: CartografiaAmbientLayer,
    animateSynergyEdges: true,
  },
  tileClassName: 'tile-cartografia',
  tierBadgeClassName: 'tier-cartografia',
};

export { Flame };
