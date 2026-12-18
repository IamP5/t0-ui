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
  // The rest of shadcn's FONT_DEFINITIONS of apps/v4/lib/font-definitions.ts, in its order.
  'noto-sans',
  'nunito-sans',
  'roboto',
  'raleway',
  'public-sans',
  'outfit',
  'oxanium',
  'manrope',
  'space-grotesk',
  'montserrat',
  'source-sans-3',
  'instrument-sans',
  'noto-serif',
  'roboto-slab',
  'merriweather',
  'eb-garamond',
  'instrument-serif',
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
 * What each `cn-*` name of a component draws: shadcn's eight styles, and t0, the one t0 designs
 * itself. Rhea is first, and not in shadcn's order, because a code written before this axis was made
 * on a page that drew rhea. A new style goes last, so no code changes its meaning. STYLE_ORDER is
 * the order to list them in.
 */
export const STYLES = ['rhea', 'vega', 'nova', 'maia', 'lyra', 'mira', 'luma', 'sera', 't0'] as const;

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

/** The style t0 designs itself, then shadcn's in the order of its registry/styles.tsx, which its style picker lists them in. */
export const STYLE_ORDER = ['t0', 'vega', 'nova', 'maia', 'lyra', 'mira', 'luma', 'sera', 'rhea'] as const satisfies readonly Style[];

/** What a preset code that names no value for an axis decodes to: index 0 of every axis. */
export const CODE_ZERO_PRESET = Object.fromEntries(
  PRESET_AXES.map((axis) => [axis.key, axis.values[0]]),
) as ThemePreset;

/**
 * shadcn's default: DEFAULT_CONFIG of apps/v4/registry/config.ts on every axis t0 has. It was t0's
 * default too until t0 had a style of its own, and a code or a config of shadcn that leaves a value
 * out still means this one. It differs from CODE_ZERO_PRESET in the font, which was Geist until the
 * default became Inter. The menu is shadcn's `default` with the accent `subtle`, and the charts are
 * in the base color.
 */
export const SHADCN_PRESET: ThemePreset = { ...CODE_ZERO_PRESET, style: 'rhea', font: 'inter' };

/** The default preset: the style t0 designs itself, which draws its menus translucent. Every other axis is shadcn's default. */
export const DEFAULT_PRESET: ThemePreset = { ...SHADCN_PRESET, style: 't0', menuColor: 'default-translucent' };

/**
 * shadcn's preset of each style on the ui-sdk base, PRESETS of apps/v4/registry/config.ts, on the
 * axes t0 has: maia and mira draw Hugeicons, lyra Phosphor. The radius is what `settlePreset` leaves of
 * shadcn's `default`. t0 is not one of shadcn's: its preset is the default one.
 */
export const STYLE_PRESETS: Readonly<Record<Style, ThemePreset>> = {
  t0: DEFAULT_PRESET,
  vega: { ...SHADCN_PRESET, style: 'vega', font: 'inter' },
  nova: { ...SHADCN_PRESET, style: 'nova', font: 'geist' },
  maia: { ...SHADCN_PRESET, style: 'maia', font: 'figtree', iconLibrary: 'hugeicons' },
  lyra: { ...SHADCN_PRESET, style: 'lyra', font: 'jetbrains-mono', radius: 'none', iconLibrary: 'phosphor' },
  mira: { ...SHADCN_PRESET, style: 'mira', font: 'inter', iconLibrary: 'hugeicons' },
  luma: { ...SHADCN_PRESET, style: 'luma', font: 'inter' },
  rhea: SHADCN_PRESET,
  sera: { ...SHADCN_PRESET, style: 'sera', baseColor: 'taupe', font: 'noto-sans', fontHeading: 'playfair-display', radius: 'none' },
};

/**
 * The preset the registry's own `init` and theme items of a style start from: t0's for t0, and
 * shadcn's default for each of shadcn's styles, whose menus are solid.
 */
export const basePresetOf = (style: Style): ThemePreset => (style === 't0' ? DEFAULT_PRESET : SHADCN_PRESET);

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

/** A font of shadcn's FONT_DEFINITIONS, apps/v4/lib/font-definitions.ts, with its values. */
export interface FontDefinition {
  readonly title: string;
  readonly type: 'sans' | 'serif' | 'mono';
  /** shadcn's `family`: the font-family value. */
  readonly stack: string;
  /** shadcn's `registryVariable`: the variable the font's `registry:font` item sets. */
  readonly variable: '--font-sans' | '--font-serif' | '--font-mono';
  /** shadcn's `import`: the font's name in next/font/google. */
  readonly import: string;
  /** shadcn's `dependency`: the npm package a user installs to self-host the font. */
  readonly package: string;
  /** The weights of a font that is not variable. */
  readonly weight?: readonly string[];
}

/** In the order of shadcn's FONT_DEFINITIONS. */
export const FONT_DEFINITIONS: Readonly<Record<Font, FontDefinition>> = {
  geist: {
    title: 'Geist',
    type: 'sans',
    stack: "'Geist Variable', sans-serif",
    variable: '--font-sans',
    import: 'Geist',
    package: '@fontsource-variable/geist',
  },
  inter: {
    title: 'Inter',
    type: 'sans',
    stack: "'Inter Variable', sans-serif",
    variable: '--font-sans',
    import: 'Inter',
    package: '@fontsource-variable/inter',
  },
  'noto-sans': {
    title: 'Noto Sans',
    type: 'sans',
    stack: "'Noto Sans Variable', sans-serif",
    variable: '--font-sans',
    import: 'Noto_Sans',
    package: '@fontsource-variable/noto-sans',
  },
  'nunito-sans': {
    title: 'Nunito Sans',
    type: 'sans',
    stack: "'Nunito Sans Variable', sans-serif",
    variable: '--font-sans',
    import: 'Nunito_Sans',
    package: '@fontsource-variable/nunito-sans',
  },
  figtree: {
    title: 'Figtree',
    type: 'sans',
    stack: "'Figtree Variable', sans-serif",
    variable: '--font-sans',
    import: 'Figtree',
    package: '@fontsource-variable/figtree',
  },
  roboto: {
    title: 'Roboto',
    type: 'sans',
    stack: "'Roboto Variable', sans-serif",
    variable: '--font-sans',
    import: 'Roboto',
    package: '@fontsource-variable/roboto',
  },
  raleway: {
    title: 'Raleway',
    type: 'sans',
    stack: "'Raleway Variable', sans-serif",
    variable: '--font-sans',
    import: 'Raleway',
    package: '@fontsource-variable/raleway',
  },
  'dm-sans': {
    title: 'DM Sans',
    type: 'sans',
    stack: "'DM Sans Variable', sans-serif",
    variable: '--font-sans',
    import: 'DM_Sans',
    package: '@fontsource-variable/dm-sans',
  },
  'public-sans': {
    title: 'Public Sans',
    type: 'sans',
    stack: "'Public Sans Variable', sans-serif",
    variable: '--font-sans',
    import: 'Public_Sans',
    package: '@fontsource-variable/public-sans',
  },
  outfit: {
    title: 'Outfit',
    type: 'sans',
    stack: "'Outfit Variable', sans-serif",
    variable: '--font-sans',
    import: 'Outfit',
    package: '@fontsource-variable/outfit',
  },
  oxanium: {
    title: 'Oxanium',
    type: 'sans',
    stack: "'Oxanium Variable', sans-serif",
    variable: '--font-sans',
    import: 'Oxanium',
    package: '@fontsource-variable/oxanium',
  },
  manrope: {
    title: 'Manrope',
    type: 'sans',
    stack: "'Manrope Variable', sans-serif",
    variable: '--font-sans',
    import: 'Manrope',
    package: '@fontsource-variable/manrope',
  },
  'space-grotesk': {
    title: 'Space Grotesk',
    type: 'sans',
    stack: "'Space Grotesk Variable', sans-serif",
    variable: '--font-sans',
    import: 'Space_Grotesk',
    package: '@fontsource-variable/space-grotesk',
  },
  montserrat: {
    title: 'Montserrat',
    type: 'sans',
    stack: "'Montserrat Variable', sans-serif",
    variable: '--font-sans',
    import: 'Montserrat',
    package: '@fontsource-variable/montserrat',
  },
  'ibm-plex-sans': {
    title: 'IBM Plex Sans',
    type: 'sans',
    stack: "'IBM Plex Sans Variable', sans-serif",
    variable: '--font-sans',
    import: 'IBM_Plex_Sans',
    package: '@fontsource-variable/ibm-plex-sans',
  },
  'source-sans-3': {
    title: 'Source Sans 3',
    type: 'sans',
    stack: "'Source Sans 3 Variable', sans-serif",
    variable: '--font-sans',
    import: 'Source_Sans_3',
    package: '@fontsource-variable/source-sans-3',
  },
  'instrument-sans': {
    title: 'Instrument Sans',
    type: 'sans',
    stack: "'Instrument Sans Variable', sans-serif",
    variable: '--font-sans',
    import: 'Instrument_Sans',
    package: '@fontsource-variable/instrument-sans',
  },
  'jetbrains-mono': {
    title: 'JetBrains Mono',
    type: 'mono',
    stack: "'JetBrains Mono Variable', monospace",
    variable: '--font-mono',
    import: 'JetBrains_Mono',
    package: '@fontsource-variable/jetbrains-mono',
  },
  'geist-mono': {
    title: 'Geist Mono',
    type: 'mono',
    stack: "'Geist Mono Variable', monospace",
    variable: '--font-mono',
    import: 'Geist_Mono',
    package: '@fontsource-variable/geist-mono',
  },
  'noto-serif': {
    title: 'Noto Serif',
    type: 'serif',
    stack: "'Noto Serif Variable', serif",
    variable: '--font-serif',
    import: 'Noto_Serif',
    package: '@fontsource-variable/noto-serif',
  },
  'roboto-slab': {
    title: 'Roboto Slab',
    type: 'serif',
    stack: "'Roboto Slab Variable', serif",
    variable: '--font-serif',
    import: 'Roboto_Slab',
    package: '@fontsource-variable/roboto-slab',
  },
  merriweather: {
    title: 'Merriweather',
    type: 'serif',
    stack: "'Merriweather Variable', serif",
    variable: '--font-serif',
    import: 'Merriweather',
    package: '@fontsource-variable/merriweather',
  },
  lora: {
    title: 'Lora',
    type: 'serif',
    stack: "'Lora Variable', serif",
    variable: '--font-serif',
    import: 'Lora',
    package: '@fontsource-variable/lora',
  },
  'playfair-display': {
    title: 'Playfair Display',
    type: 'serif',
    stack: "'Playfair Display Variable', serif",
    variable: '--font-serif',
    import: 'Playfair_Display',
    package: '@fontsource-variable/playfair-display',
  },
  'eb-garamond': {
    title: 'EB Garamond',
    type: 'serif',
    stack: "'EB Garamond Variable', serif",
    variable: '--font-serif',
    import: 'EB_Garamond',
    package: '@fontsource-variable/eb-garamond',
  },
  'instrument-serif': {
    title: 'Instrument Serif',
    type: 'serif',
    stack: "'Instrument Serif', serif",
    variable: '--font-serif',
    import: 'Instrument_Serif',
    package: '@fontsource/instrument-serif',
    weight: ['400'],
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
