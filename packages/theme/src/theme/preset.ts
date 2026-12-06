// Every axis is an append-only value array. Index 0 is the default. Never reorder or
// remove a value: preset codes store indexes, so old codes must keep their meaning.

import type { MotionLevel } from '../motion';

export const BASE_COLORS = ['neutral', 'stone', 'zinc', 'mauve', 'olive', 'mist', 'taupe'] as const;

/** `base` keeps the base color's own primary. The rest overlay a chromatic primary. */
export const ACCENTS = [
  'base',
  'amber',
  'blue',
  'cyan',
  'emerald',
  'fuchsia',
  'green',
  'indigo',
  'lime',
  'orange',
  'pink',
  'purple',
  'red',
  'rose',
  'sky',
  'teal',
  'violet',
  'yellow',
] as const;

export const RADII = ['default', 'none', 'small', 'large'] as const;

export const FONTS = [
  'geist',
  'inter',
  'figtree',
  'dm-sans',
  'ibm-plex-sans',
  'lora',
  'playfair-display',
  'geist-mono',
  'jetbrains-mono',
] as const;

export const FONT_HEADINGS = ['inherit', ...FONTS] as const;

export const SHADOWS = ['default', 'none', 'soft', 'hard'] as const;

export const TRACKINGS = ['normal', 'tight', 'wide'] as const;

export const MOTION_LEVELS = [
  'default',
  'subtle',
  'expressive',
  'none',
] as const satisfies readonly MotionLevel[];

/** Axis order is the preset code layout. Append new axes at the end. */
export const PRESET_AXES = [
  { key: 'baseColor', values: BASE_COLORS },
  { key: 'accent', values: ACCENTS },
  { key: 'radius', values: RADII },
  { key: 'font', values: FONTS },
  { key: 'fontHeading', values: FONT_HEADINGS },
  { key: 'shadow', values: SHADOWS },
  { key: 'tracking', values: TRACKINGS },
  { key: 'motion', values: MOTION_LEVELS },
] as const;

type Axis = (typeof PRESET_AXES)[number];

export type ThemePreset = { readonly [A in Axis as A['key']]: A['values'][number] };

export type BaseColor = ThemePreset['baseColor'];
export type Accent = ThemePreset['accent'];
export type Radius = ThemePreset['radius'];
export type Font = (typeof FONTS)[number];
export type FontHeading = ThemePreset['fontHeading'];
export type Shadow = ThemePreset['shadow'];
export type Tracking = ThemePreset['tracking'];
export type Motion = ThemePreset['motion'];

export const DEFAULT_PRESET = Object.fromEntries(
  PRESET_AXES.map((axis) => [axis.key, axis.values[0]]),
) as ThemePreset;

export interface FontDefinition {
  readonly title: string;
  readonly type: 'sans' | 'serif' | 'mono';
  readonly stack: string;
  /** The npm package a user installs to self-host the font. */
  readonly package: string;
}

const SANS = 'ui-sans-serif, system-ui, sans-serif';
const SERIF = 'ui-serif, Georgia, serif';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

export const FONT_DEFINITIONS: Readonly<Record<Font, FontDefinition>> = {
  geist: {
    title: 'Geist',
    type: 'sans',
    stack: `'Geist Variable', ${SANS}`,
    package: '@fontsource-variable/geist',
  },
  inter: {
    title: 'Inter',
    type: 'sans',
    stack: `'Inter Variable', ${SANS}`,
    package: '@fontsource-variable/inter',
  },
  figtree: {
    title: 'Figtree',
    type: 'sans',
    stack: `'Figtree Variable', ${SANS}`,
    package: '@fontsource-variable/figtree',
  },
  'dm-sans': {
    title: 'DM Sans',
    type: 'sans',
    stack: `'DM Sans Variable', ${SANS}`,
    package: '@fontsource-variable/dm-sans',
  },
  'ibm-plex-sans': {
    title: 'IBM Plex Sans',
    type: 'sans',
    stack: `'IBM Plex Sans Variable', ${SANS}`,
    package: '@fontsource-variable/ibm-plex-sans',
  },
  lora: {
    title: 'Lora',
    type: 'serif',
    stack: `'Lora Variable', ${SERIF}`,
    package: '@fontsource-variable/lora',
  },
  'playfair-display': {
    title: 'Playfair Display',
    type: 'serif',
    stack: `'Playfair Display Variable', ${SERIF}`,
    package: '@fontsource-variable/playfair-display',
  },
  'geist-mono': {
    title: 'Geist Mono',
    type: 'mono',
    stack: `'Geist Mono Variable', ${MONO}`,
    package: '@fontsource-variable/geist-mono',
  },
  'jetbrains-mono': {
    title: 'JetBrains Mono',
    type: 'mono',
    stack: `'JetBrains Mono Variable', ${MONO}`,
    package: '@fontsource-variable/jetbrains-mono',
  },
};

/** Used for `--font-mono` unless the body font is itself a mono font. */
export const DEFAULT_MONO_FONT: Font = 'geist-mono';

export const RADIUS_VALUES: Readonly<Record<Radius, string>> = {
  default: '0.625rem',
  none: '0',
  small: '0.45rem',
  large: '0.875rem',
};

/** tweakcn's shadow model. Lengths are px. */
export interface ShadowParams {
  /** OKLCH channels of the shadow color, such as `0 0 0`. */
  readonly color: string;
  readonly opacity: number;
  readonly blur: number;
  readonly spread: number;
  readonly x: number;
  readonly y: number;
}

/** `none` is handled apart: every step becomes `0 0 #0000`. */
export const SHADOW_PARAMS: Readonly<Record<Exclude<Shadow, 'none'>, ShadowParams>> = {
  default: { color: '0 0 0', opacity: 0.1, blur: 3, spread: 0, x: 0, y: 1 },
  soft: { color: '0 0 0', opacity: 0.06, blur: 12, spread: 0, x: 0, y: 4 },
  hard: { color: '0 0 0', opacity: 1, blur: 0, spread: 0, x: 3, y: 3 },
};

/** Value of `--tracking-normal` in em. The other steps are offsets from it. */
export const TRACKING_VALUES: Readonly<Record<Tracking, number>> = {
  normal: 0,
  tight: -0.025,
  wide: 0.025,
};
