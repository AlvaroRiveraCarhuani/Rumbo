import {
  Award,
  Briefcase,
  Coins,
  Dumbbell,
  GraduationCap,
  Heart,
  Leaf,
  Moon,
  Sprout,
  Utensils,
} from 'lucide-react';
import type { Goal } from '@rumbo/core';
import type { ThemePack } from '../types';
import { AtelierAmbientLayer } from './AmbientLayer';

function resolveAtelierIcon(goal: Goal) {
  const t = goal.title.toLowerCase();
  if (t.includes('dormir') || t.includes('sueño') || t.includes('descans')) return Moon;
  if (t.includes('cocin') || t.includes('comid') || t.includes('nutri')) return Utensils;
  if (t.includes('entren') || t.includes('fuerza') || t.includes('gimnas')) return Dumbbell;
  if (t.includes('invert') || t.includes('presupuest') || t.includes('ahorr') || t.includes('ibkr')) return Coins;
  if (t.includes('certif') || t.includes('estud') || t.includes('curso')) return GraduationCap;
  if (goal.tagIds.includes('tag-finance')) return Coins;
  if (goal.tagIds.includes('tag-health')) return Heart;
  if (goal.tagIds.includes('tag-study')) return GraduationCap;
  if (goal.tagIds.includes('tag-work')) return Briefcase;
  if (goal.kind === 'finite') return Award;
  return Sprout;
}

export const atelierTheme: ThemePack = {
  id: 'atelier',
  name: 'Atelier Botánico',
  subtitle: 'Lino cálido, verde salvia y trazos limpios',
  colorScheme: 'light',
  previewSwatches: ['#f6f4ee', '#1e7a63', '#e06b42'],
  tierLabels: [
    { roman: 'I', label: 'Raíces' },
    { roman: 'II', label: 'Tallos' },
    { roman: 'III', label: 'Ramas' },
    { roman: 'IV', label: 'Frutos' },
  ],
  tokens: {
    '--font-display': '"Bricolage Grotesque", -apple-system, BlinkMacSystemFont, sans-serif',
    '--font-body': '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',

    '--bg-canvas': '#f6f4ee',
    '--bg-surface': '#ffffff',
    '--bg-subtle': '#ede9df',
    '--border-default': '#dfd8ca',
    '--border-strong': '#c6bca9',
    '--text-primary': '#1a231f',
    '--text-secondary': '#516059',
    '--text-muted': '#7d8a84',

    '--primary': '#1e7a63',
    '--primary-hover': '#16614e',
    '--primary-soft': '#e2f4ee',
    '--primary-fg': '#ffffff',

    '--accent': '#e06b42',
    '--accent-hover': '#c5552f',
    '--accent-soft': '#fdebe4',
    '--accent-fg': '#ffffff',

    '--status-active': '#1c8056',
    '--status-active-bg': '#e4f6ee',
    '--status-risk': '#c27411',
    '--status-risk-bg': '#fef2dd',
    '--status-conflict': '#cd4842',
    '--status-conflict-bg': '#fdeae9',
    '--status-paused': '#606d7a',
    '--status-paused-bg': '#eceff2',
    '--status-blocked': '#85745e',
    '--status-blocked-bg': '#f2ece2',
    '--status-done': '#c48a14',
    '--status-done-bg': '#fdf4db',

    '--edge-requires': '#1e7a63',
    '--edge-supports': '#e06b42',
    '--edge-competes': '#cd4842',

    '--shadow-tile': '0 4px 12px rgba(24, 34, 28, 0.07), 0 1px 2px rgba(24, 34, 28, 0.04)',
    '--shadow-hud': '0 8px 24px rgba(24, 34, 28, 0.1), 0 2px 6px rgba(24, 34, 28, 0.05)',
    '--mote-color': 'rgba(30, 122, 99, 0.28)',
  },
  background: {
    kind: 'gradient',
    gradientCss:
      'radial-gradient(circle at 14% 18%, rgba(30, 122, 99, 0.08), transparent 42%), radial-gradient(circle at 86% 82%, rgba(224, 107, 66, 0.08), transparent 44%), #f6f4ee',
    showGridDots: true,
  },
  icons: {
    brand: Leaf,
    resolveGoalIcon: resolveAtelierIcon,
  },
  animations: {
    supported: true,
    label: 'Aura botánica suave',
    AmbientLayer: AtelierAmbientLayer,
    animateSynergyEdges: true,
  },
  tileClassName: 'tile-atelier',
  tierBadgeClassName: 'tier-atelier',
};
