// Every axis is an append-only value array. Never reorder or remove a value: preset codes store
// indexes, so old codes must keep their meaning. Index 0 is what a code that leaves the axis out
// decodes to. It was the default when the axis was added, and DEFAULT_PRESET names today's.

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

/**
 * shadcn's styles: what each `cn-*` name of a component draws. Rhea is first, and not in shadcn's
 * order, because a code written before this axis was made on a page that drew rhea. STYLE_ORDER
 * is the order to list them in.
 */
export const STYLES = ['rhea', 'vega', 'nova', 'maia', 'lyra', 'mira', 'luma', 'sera'] as const;

/**
 * shadcn's MENU_COLORS of apps/v4/registry/config.ts, in the order of its preset code. `inverted`
 * draws a menu in the dark tokens on a light page, and `-translucent` draws it over a blur of what
 * is behind it.
 */
export const MENU_COLORS = ['default', 'inverted', 'default-translucent', 'inverted-translucent'] as const;

/** shadcn's MENU_ACCENTS. `bold` highlights a menu item in the primary color: `--accent` is `--primary`. */
export const MENU_ACCENTS = ['subtle', 'bold'] as const;

/**
 * The colors a chart is drawn in, `--chart-1` to `--chart-5`: `base` is the base color's own
 * grays, and the rest are the charts of an accent. shadcn's chart color is one of its themes, as
 * its theme is, so the values are those of ACCENTS.
 */
export const CHART_COLORS = ACCENTS;

/**
 * shadcn's icon libraries, `iconLibraries` of its registry/icons, in the order of its preset code.
 * Lucide is first there and here, so a code written before this axis decodes to the one library
 * t0 drew then.
 */
export const ICON_LIBRARIES = ['lucide', 'hugeicons', 'tabler', 'phosphor', 'remixicon'] as const;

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
  { key: 'style', values: STYLES },
  { key: 'menuColor', values: MENU_COLORS },
  { key: 'menuAccent', values: MENU_ACCENTS },
  { key: 'chartColor', values: CHART_COLORS },
  { key: 'iconLibrary', values: ICON_LIBRARIES },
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
export type Style = ThemePreset['style'];
export type MenuColor = ThemePreset['menuColor'];
export type MenuAccent = ThemePreset['menuAccent'];
export type ChartColor = ThemePreset['chartColor'];
export type IconLibrary = ThemePreset['iconLibrary'];

/** The libraries in the order shadcn's icon library picker lists them, `iconLibraries` of shadcn/icons. */
export const ICON_LIBRARY_ORDER = ['lucide', 'tabler', 'hugeicons', 'phosphor', 'remixicon'] as const satisfies readonly IconLibrary[];

/** shadcn's title of each library, and the package an app draws it from: the icon data, with no binding for a framework. */
export const ICON_LIBRARY_DEFINITIONS: Readonly<Record<IconLibrary, { readonly title: string; readonly package: string }>> = {
  lucide: { title: 'Lucide', package: '@lucide/angular' },
  tabler: { title: 'Tabler Icons', package: '@tabler/icons' },
  hugeicons: { title: 'HugeIcons', package: '@hugeicons/core-free-icons' },
  phosphor: { title: 'Phosphor Icons', package: '@phosphor-icons/core' },
  remixicon: { title: 'Remix Icon', package: 'remixicon' },
};

/** The styles in the order of shadcn's registry/styles.tsx, which its style picker lists them in. */
export const STYLE_ORDER = ['vega', 'nova', 'maia', 'lyra', 'mira', 'luma', 'sera', 'rhea'] as const satisfies readonly Style[];

/** What a preset code that names no value for an axis decodes to: index 0 of every axis. */
export const CODE_ZERO_PRESET = Object.fromEntries(
  PRESET_AXES.map((axis) => [axis.key, axis.values[0]]),
) as ThemePreset;

/**
 * The default preset: shadcn's DEFAULT_CONFIG of apps/v4/registry/config.ts on every axis t0 has.
 * It differs from CODE_ZERO_PRESET in the font, which was Geist until the default became Inter.
 * The menu is shadcn's `default` with the accent `subtle`, and the charts are in the base color.
 */
export const DEFAULT_PRESET: ThemePreset = { ...CODE_ZERO_PRESET, style: 'rhea', font: 'inter' };

/**
 * shadcn's preset of each style on the ui-sdk base, PRESETS of apps/v4/registry/config.ts, on the
 * axes t0 has: maia and mira draw Hugeicons, lyra Phosphor. Sera's body font upstream is Noto Sans, which
 * t0 does not list: Inter stands for it. The radius is what `settlePreset` leaves of shadcn's
 * `default`.
 */
export const STYLE_PRESETS: Readonly<Record<Style, ThemePreset>> = {
  vega: { ...DEFAULT_PRESET, style: 'vega', font: 'inter' },
  nova: { ...DEFAULT_PRESET, style: 'nova', font: 'geist' },
  maia: { ...DEFAULT_PRESET, style: 'maia', font: 'figtree', iconLibrary: 'hugeicons' },
  lyra: { ...DEFAULT_PRESET, style: 'lyra', font: 'jetbrains-mono', radius: 'none', iconLibrary: 'phosphor' },
  mira: { ...DEFAULT_PRESET, style: 'mira', font: 'inter', iconLibrary: 'hugeicons' },
  luma: { ...DEFAULT_PRESET, style: 'luma', font: 'inter' },
  rhea: DEFAULT_PRESET,
  sera: { ...DEFAULT_PRESET, style: 'sera', baseColor: 'taupe', font: 'inter', fontHeading: 'playfair-display', radius: 'none' },
};

/** The styles with square corners only. shadcn's radius picker is disabled in them. */
export const SQUARE_STYLES: readonly Style[] = ['lyra', 'sera'];

/** shadcn's `isTranslucentMenuColor` of app/(app)/(create)/lib/search-params.ts. */
export const isTranslucentMenu = (menuColor: MenuColor): boolean => menuColor === 'default-translucent' || menuColor === 'inverted-translucent';

/** Whether the menu is drawn in the dark tokens on a light page. */
export const isInvertedMenu = (menuColor: MenuColor): boolean => menuColor === 'inverted' || menuColor === 'inverted-translucent';

/** shadcn's `getMenuColorValue` of components/menu-picker.tsx: the menu color of the two things its picker asks. */
export const menuColorOf = (inverted: boolean, translucent: boolean): MenuColor =>
  inverted ? (translucent ? 'inverted-translucent' : 'inverted') : translucent ? 'default-translucent' : 'default';

/** Whether a menu color draws a menu accent. shadcn's accent picker has no `bold` on a translucent menu. */
export const menuAccentAllowed = (menuColor: MenuColor, menuAccent: MenuAccent): boolean => menuAccent === 'subtle' || !isTranslucentMenu(menuColor);

/** Whether a style draws a radius. shadcn's rhea has no `large`. */
export const radiusAllowed = (style: Style, radius: Radius): boolean =>
  SQUARE_STYLES.includes(style) ? radius === 'none' : !(style === 'rhea' && radius === 'large');

/**
 * A preset as shadcn's create page leaves it. design-system-provider.tsx: lyra and sera have the
 * radius `none`, and rhea's `large` is `default`. `normalizeDesignSystemParams` of
 * lib/search-params.ts: a translucent menu has the accent `subtle`. Every other preset is
 * returned as it is. shadcn also checks the theme and the chart color against the base color,
 * which no preset here can fail: `base` is the base color's own, whatever it is.
 */
export function settlePreset(preset: ThemePreset): ThemePreset {
  const radius = radiusAllowed(preset.style, preset.radius);
  const menuAccent = menuAccentAllowed(preset.menuColor, preset.menuAccent);
  if (radius && menuAccent) return preset;
  return {
    ...preset,
    ...(radius ? {} : { radius: SQUARE_STYLES.includes(preset.style) ? 'none' : 'default' }),
    ...(menuAccent ? {} : { menuAccent: 'subtle' }),
  };
}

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
