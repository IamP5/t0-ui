import { guardContrast } from './contrast';
import { motionLevelVars, type MotionVar } from '../motion';
import { PALETTES } from './palette-data';
import {
  DEFAULT_MONO_FONT,
  FONT_DEFINITIONS,
  RADIUS_VALUES,
  SHADOW_PARAMS,
  TRACKING_VALUES,
  isInvertedMenu,
  isTranslucentMenu,
  type MenuColor,
  type ShadowParams,
  type ThemePreset,
} from './preset';

/** shadcn's 31 color tokens, in shadcn's order. */
export const COLOR_TOKENS = [
  'background',
  'foreground',
  'card',
  'card-foreground',
  'popover',
  'popover-foreground',
  'primary',
  'primary-foreground',
  'secondary',
  'secondary-foreground',
  'muted',
  'muted-foreground',
  'accent',
  'accent-foreground',
  'destructive',
  'border',
  'input',
  'ring',
  'chart-1',
  'chart-2',
  'chart-3',
  'chart-4',
  'chart-5',
  'sidebar',
  'sidebar-foreground',
  'sidebar-primary',
  'sidebar-primary-foreground',
  'sidebar-accent',
  'sidebar-accent-foreground',
  'sidebar-border',
  'sidebar-ring',
] as const;

export type ColorToken = (typeof COLOR_TOKENS)[number];

/** Keys of `light`. `radius` sits in `light` because shadcn writes it there. */
export type LightVar = ColorToken | 'radius';

export const THEME_VARS = [
  'font-sans',
  'font-serif',
  'font-heading',
  'font-mono',
  'shadow-2xs',
  'shadow-xs',
  'shadow-sm',
  'shadow',
  'shadow-md',
  'shadow-lg',
  'shadow-xl',
  'shadow-2xl',
  'tracking-tighter',
  'tracking-tight',
  'tracking-normal',
  'tracking-wide',
  'tracking-wider',
  'tracking-widest',
] as const;

/** Keys of `theme`, which lands in `@theme inline` as literal values. */
export type ThemeVar = (typeof THEME_VARS)[number];

/** The font utilities of Tailwind that a font of shadcn's FONT_DEFINITIONS is drawn with. */
export type FontUtility = 'font-sans' | 'font-serif' | 'font-mono';

/** The variables of `theme` that a preset may leave out: the font variables but `--font-heading`. */
type OptionalThemeVar = FontUtility;

/** shadcn's `cssVars` shape. Keys are variable names without the leading `--`. */
export interface CompiledTheme {
  /**
   * The fonts are what shadcn writes for its `registry:base` item and the `registry:font` items it
   * names (apps/v4/registry/config.ts `buildRegistryBase`, apps/v4/registry/fonts.ts): the body
   * font in its own variable, `--font-sans`, `--font-serif` or `--font-mono`, and an inherited
   * heading as `var()` of that variable. So a serif body leaves `--font-sans` unset, as upstream.
   * `--font-mono` is Geist Mono unless the body font is a mono font, which is t0's own.
   */
  readonly theme: Readonly<Omit<Record<ThemeVar, string>, OptionalThemeVar> & Partial<Record<OptionalThemeVar, string>>>;
  /**
   * The utility the base layer applies to `html`: the body font's variable, as the CLI of shadcn
   * writes `@apply font-<sans|serif|mono>` on `html` for a `registry:font` item of that variable
   * (`massageTreeForFonts` of @shadcn/registry).
   */
  readonly body: FontUtility;
  readonly light: Readonly<Record<LightVar, string>>;
  readonly dark: Readonly<Record<ColorToken, string>>;
  /** Full variable names. Empty for the default level, which `motion.css` already sets. */
  readonly motion: Readonly<Partial<Record<MotionVar, string>>>;
  /** What `themeToCss` writes for the two menu classes. Nothing for `default`. */
  readonly menuColor: MenuColor;
}

/** Raw CSS values that win over the preset. Not part of the preset code. */
export interface ThemeOverrides {
  readonly theme?: Partial<Record<ThemeVar, string>>;
  readonly light?: Partial<Record<LightVar, string>>;
  readonly dark?: Partial<Record<ColorToken, string>>;
}

export const CHART_TOKENS = ['chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5'] as const satisfies readonly ColorToken[];

/**
 * Palette text colors are raised to WCAG contrast. Override values are used as given.
 *
 * The chart color and the menu accent are shadcn's `buildRegistryTheme` of
 * apps/v4/registry/config.ts: the five chart tokens are those of the chart color, and a bold menu
 * accent makes `accent` the primary and `accent-foreground` its text, in light and dark.
 */
export function compileTheme(preset: ThemePreset, overrides: ThemeOverrides = {}): CompiledTheme {
  const base = PALETTES[preset.baseColor];
  const accent = preset.accent === 'base' ? { light: {}, dark: {} } : PALETTES[preset.accent];
  const chart = PALETTES[preset.chartColor === 'base' ? preset.baseColor : preset.chartColor];
  const mode = (name: 'light' | 'dark'): Record<ColorToken, string> => {
    const given = defined(overrides[name] as Partial<Record<ColorToken, string>> | undefined);
    const charts = Object.fromEntries(CHART_TOKENS.map((token) => [token, chart[name][token]]));
    const colors = guardContrast(
      { ...base[name], ...accent[name], ...charts, ...given } as Record<ColorToken, string>,
      name,
      new Set(Object.keys(given) as ColorToken[]),
    );
    if (preset.menuAccent !== 'bold') return colors;
    return { ...colors, accent: given.accent ?? colors.primary, 'accent-foreground': given['accent-foreground'] ?? colors['primary-foreground'] };
  };
  return {
    theme: { ...themeVars(preset), ...defined(overrides.theme) },
    light: { ...mode('light'), radius: overrides.light?.radius ?? RADIUS_VALUES[preset.radius] },
    dark: mode('dark'),
    motion: preset.motion === 'default' ? {} : motionLevelVars(preset.motion),
    menuColor: preset.menuColor,
    body: bodyUtility(preset),
  };
}

const bodyUtility = (preset: ThemePreset): FontUtility => FONT_DEFINITIONS[preset.font].variable.slice(2) as FontUtility;

/**
 * A heading font that is the body font is inherited, as `buildRegistryBase` normalizes it, and an
 * inherited heading is `var()` of the body font's variable, `getInheritedHeadingFontValue` of
 * apps/v4/registry/config.ts.
 */
function themeVars(preset: ThemePreset): CompiledTheme['theme'] {
  const body = FONT_DEFINITIONS[preset.font];
  const own = bodyUtility(preset);
  const inherited = preset.fontHeading === 'inherit' || preset.fontHeading === preset.font;
  return {
    [own]: body.stack,
    'font-heading': inherited ? `var(${body.variable})` : FONT_DEFINITIONS[preset.fontHeading].stack,
    ...(own === 'font-mono' ? {} : { 'font-mono': FONT_DEFINITIONS[DEFAULT_MONO_FONT].stack }),
    ...shadowScale(preset.shadow === 'none' ? null : SHADOW_PARAMS[preset.shadow]),
    ...trackingScale(TRACKING_VALUES[preset.tracking]),
  };
}

function shadowScale(p: ShadowParams | null): Record<Extract<ThemeVar, `shadow${string}`>, string> {
  if (p === null) {
    const none = '0 0 #0000';
    return {
      'shadow-2xs': none,
      'shadow-xs': none,
      'shadow-sm': none,
      shadow: none,
      'shadow-md': none,
      'shadow-lg': none,
      'shadow-xl': none,
      'shadow-2xl': none,
    };
  }
  const color = (scale: number) => `oklch(${p.color} / ${round(p.opacity * scale)})`;
  const first = `${p.x}px ${p.y}px ${p.blur}px ${p.spread}px`;
  const layered = (y: number, blur: number) =>
    `${first} ${color(1)}, ${p.x}px ${y}px ${blur}px ${p.spread - 1}px ${color(1)}`;
  return {
    'shadow-2xs': `${first} ${color(0.5)}`,
    'shadow-xs': `${first} ${color(0.5)}`,
    'shadow-sm': layered(1, 2),
    shadow: layered(1, 2),
    'shadow-md': layered(2, 4),
    'shadow-lg': layered(4, 6),
    'shadow-xl': layered(8, 10),
    'shadow-2xl': `${first} ${color(2.5)}`,
  };
}

function trackingScale(normal: number): Record<Extract<ThemeVar, `tracking${string}`>, string> {
  const em = (offset: number) => `${round(normal + offset)}em`;
  return {
    'tracking-tighter': em(-0.05),
    'tracking-tight': em(-0.025),
    'tracking-normal': em(0),
    'tracking-wide': em(0.025),
    'tracking-wider': em(0.05),
    'tracking-widest': em(0.1),
  };
}

const round = (n: number) => Math.round(n * 10000) / 10000;

function defined<K extends string>(
  values: Partial<Record<K, string>> | undefined,
): Partial<Record<K, string>> {
  return Object.fromEntries(
    Object.entries(values ?? {}).filter(([, v]) => v !== undefined),
  ) as Partial<Record<K, string>>;
}

const RADIUS_SCALE = [
  ['sm', 0.6],
  ['md', 0.8],
  ['lg', 1],
  ['xl', 1.4],
  ['2xl', 1.8],
  ['3xl', 2.2],
  ['4xl', 2.6],
] as const;

/**
 * The two classes a menu part carries for the menu color: the content of a dropdown menu, a
 * context menu, a menubar, a select and a combobox, and the sub content of the first three.
 * shadcn's parts carry them too, and its CLI rewrites them when it adds a part to a project,
 * `transformMenu` of @shadcn/registry: `cn-menu-target` becomes `dark` for an inverted menu, and
 * `cn-menu-translucent` becomes the classes of MENU_TRANSLUCENT_TOKENS for a translucent one. It
 * finds them in the `className` of a JSX element, which an Angular part does not have, so here
 * the classes stay on the part and `themeToCss` writes what they mean.
 */
export const MENU_TARGET_CLASS = 'cn-menu-target';
export const MENU_TRANSLUCENT_CLASS = 'cn-menu-translucent';

/**
 * What a translucent menu draws: the rule of `cn-menu-translucent` in every style file of
 * projects/registry/src/styles, which is the constant of shadcn's `transformMenu` with
 * `transition-none!` for its `animate-none!` (see projects/registry/style-patches.json).
 * scripts/menu-color.test.ts holds it equal to the rule of each style.
 */
export const MENU_TRANSLUCENT_TOKENS = [
  'transition-none!',
  'relative',
  'bg-popover/70',
  'before:pointer-events-none',
  'before:absolute',
  'before:inset-0',
  'before:-z-1',
  'before:rounded-[inherit]',
  'before:backdrop-blur-2xl',
  'before:backdrop-saturate-150',
  '**:data-[slot$=-item]:focus:bg-foreground/10',
  '**:data-[slot$=-item]:data-highlighted:bg-foreground/10',
  '**:data-[slot$=-separator]:bg-foreground/5',
  '**:data-[slot$=-trigger]:focus:bg-foreground/10',
  '**:data-[slot$=-trigger]:aria-expanded:bg-foreground/10!',
  '**:data-[variant=destructive]:focus:bg-foreground/10!',
  '**:data-[variant=destructive]:text-accent-foreground!',
  '**:data-[variant=destructive]:**:text-accent-foreground!',
] as const;

/**
 * Renders a full Tailwind v4 stylesheet: tokens, dark variant, `@theme inline` mapping, base layer.
 *
 * An inverted menu is shadcn's `dark` class on the menu: the dark tokens are also those of
 * `.cn-menu-target`, and `dark:` also matches inside one. A translucent menu is the rule of
 * `.cn-menu-translucent`. It is in no layer, so it wins over the utilities of the part, as the
 * classes shadcn's CLI merges into the part replace the part's own.
 */
export function themeToCss(compiled: CompiledTheme): string {
  const decls = (record: Readonly<Record<string, string>>) =>
    Object.entries(record).map(([name, value]) => `  --${name}: ${value};`);
  const inverted = isInvertedMenu(compiled.menuColor);
  return [
    inverted ? `@custom-variant dark (&:is(.dark *, .${MENU_TARGET_CLASS} *));` : '@custom-variant dark (&:is(.dark *));',
    '',
    ':root {',
    '  color-scheme: light;',
    ...decls(compiled.light),
    '}',
    '',
    inverted ? `.dark,\n.${MENU_TARGET_CLASS} {` : '.dark {',
    '  color-scheme: dark;',
    ...decls(compiled.dark),
    '}',
    '',
    ...(isTranslucentMenu(compiled.menuColor) ? [`.${MENU_TRANSLUCENT_CLASS} {`, `  @apply ${MENU_TRANSLUCENT_TOKENS.join(' ')};`, '}', ''] : []),
    ...motionBlock(compiled.motion),
    '@theme inline {',
    ...COLOR_TOKENS.map((token) => `  --color-${token}: var(--${token});`),
    ...RADIUS_SCALE.map(([step, factor]) =>
      factor === 1
        ? `  --radius-${step}: var(--radius);`
        : `  --radius-${step}: calc(var(--radius) * ${factor});`,
    ),
    ...decls(compiled.theme),
    '}',
    '',
    '@layer base {',
    '  * {',
    '    border-color: var(--border);',
    '    outline-color: color-mix(in oklab, var(--ring) 50%, transparent);',
    '  }',
    '',
    '  body {',
    '    background-color: var(--background);',
    '    color: var(--foreground);',
    '    letter-spacing: var(--tracking-normal);',
    '  }',
    '',
    '  html {',
    `    @apply ${compiled.body};`,
    '  }',
    '}',
    '',
  ].join('\n');
}

/** An explicit `data-motion` on the root still wins, because this rule stops matching. */
export const MOTION_LEVEL_SELECTOR = ':root:not([data-motion])';

function motionBlock(motion: CompiledTheme['motion']): string[] {
  const entries = Object.entries(motion);
  if (entries.length === 0) return [];
  return [
    `${MOTION_LEVEL_SELECTOR} {`,
    ...entries.map(([name, value]) => `  ${name}: ${value};`),
    '}',
    '',
  ];
}
