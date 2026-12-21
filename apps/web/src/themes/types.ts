import type { ComponentType } from 'react';
import type { Goal } from '@rumbo/core';

export type IconComponent = ComponentType<{ readonly className?: string }>;

export interface ThemeBackgroundConfig {
  readonly kind: 'image' | 'gradient';
  readonly imageUrl?: string;
  readonly gradientCss?: string;
  readonly overlayCss?: string;
  readonly showGridDots?: boolean;
}

export interface ThemeAnimationConfig {
  readonly supported: boolean;
  readonly label: string;
  readonly AmbientLayer?: ComponentType;
  readonly animateSynergyEdges: boolean;
}

export interface ThemeIconSet {
  readonly brand: IconComponent;
  readonly resolveGoalIcon: (goal: Goal) => IconComponent;
}

export interface ThemeModeVariant {
  readonly colorScheme: 'light' | 'dark';
  readonly previewSwatches: readonly [string, string, string];
  readonly tokens: Readonly<Record<string, string>>;
  readonly background: ThemeBackgroundConfig;
  readonly animations: ThemeAnimationConfig;
  readonly tileClassName: string;
  readonly tierBadgeClassName: string;
}

export interface ThemePack {
  readonly id: string;
  readonly name: string;
  readonly subtitle: string;
  readonly colorScheme: 'light' | 'dark';
  readonly previewSwatches: readonly [string, string, string];
  readonly tierLabels: readonly { readonly roman: string; readonly label: string }[];
  readonly tokens: Readonly<Record<string, string>>;
  readonly background: ThemeBackgroundConfig;
  readonly icons: ThemeIconSet;
  readonly animations: ThemeAnimationConfig;
  readonly tileClassName: string;
  readonly tierBadgeClassName: string;
  readonly night?: ThemeModeVariant;
}
