import { guardContrast } from './contrast';
import { motionLevelVars, type MotionVar } from '../motion';
import { PALETTES } from './palette-data';
import {
  DEFAULT_MONO_FONT,
  FONT_DEFINITIONS,
  RADIUS_VALUES,
  SHADOW_PARAMS,
  TRACKING_VALUES,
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

/** shadcn's `cssVars` shape. Keys are variable names without the leading `--`. */
export interface CompiledTheme {
  readonly theme: Readonly<Record<ThemeVar, string>>;
  readonly light: Readonly<Record<LightVar, string>>;
  readonly dark: Readonly<Record<ColorToken, string>>;
  /** Full variable names. Empty for the default level, which `motion.css` already sets. */
  readonly motion: Readonly<Partial<Record<MotionVar, string>>>;
}

/** Raw CSS values that win over the preset. Not part of the preset code. */
export interface ThemeOverrides {
  readonly theme?: Partial<Record<ThemeVar, string>>;
  readonly light?: Partial<Record<LightVar, string>>;
  readonly dark?: Partial<Record<ColorToken, string>>;
}

/** Palette text colors are raised to WCAG contrast. Override values are used as given. */
export function compileTheme(preset: ThemePreset, overrides: ThemeOverrides = {}): CompiledTheme {
  const base = PALETTES[preset.baseColor];
  const accent = preset.accent === 'base' ? { light: {}, dark: {} } : PALETTES[preset.accent];
  const light = defined(overrides.light);
  const dark = defined(overrides.dark);
  return {
    theme: { ...themeVars(preset), ...defined(overrides.theme) },
    light: {
      ...guardContrast(
        { ...base.light, ...accent.light, ...light } as Record<ColorToken, string>,
        'light',
        new Set(Object.keys(light) as ColorToken[]),
      ),
      radius: light.radius ?? RADIUS_VALUES[preset.radius],
    },
    dark: guardContrast(
      { ...base.dark, ...accent.dark, ...dark } as Record<ColorToken, string>,
      'dark',
      new Set(Object.keys(dark) as ColorToken[]),
    ),
    motion: preset.motion === 'default' ? {} : motionLevelVars(preset.motion),
  };
}

function themeVars(preset: ThemePreset): Record<ThemeVar, string> {
  const body = FONT_DEFINITIONS[preset.font];
  const mono = body.type === 'mono' ? body : FONT_DEFINITIONS[DEFAULT_MONO_FONT];
  return {
    'font-sans': body.stack,
    'font-heading':
      preset.fontHeading === 'inherit' ? body.stack : FONT_DEFINITIONS[preset.fontHeading].stack,
    'font-mono': mono.stack,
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

/** Renders a full Tailwind v4 stylesheet: tokens, dark variant, `@theme inline` mapping, base layer. */
export function themeToCss(compiled: CompiledTheme): string {
  const decls = (record: Readonly<Record<string, string>>) =>
    Object.entries(record).map(([name, value]) => `  --${name}: ${value};`);
  return [
    '@custom-variant dark (&:is(.dark *));',
    '',
    ':root {',
    '  color-scheme: light;',
    ...decls(compiled.light),
    '}',
    '',
    '.dark {',
    '  color-scheme: dark;',
    ...decls(compiled.dark),
    '}',
    '',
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
