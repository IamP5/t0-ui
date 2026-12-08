import {
  ACCENTS,
  BASE_COLORS,
  DEFAULT_PRESET,
  FONT_DEFINITIONS,
  MIN_TEXT_CONTRAST,
  PRESET_AXES,
  compileTheme,
  contrastRatio,
  decodePreset,
  encodePreset,
  ensureContrast,
  parseOklch,
  type CompiledTheme,
  type Font,
  type PresetCodeError,
  type ThemeMode,
  type ThemeOverrides,
  type ThemePreset,
} from '@t0/theme';
import type { PreviewContext } from '@/blocks/preview-context';

/** Everything the builder holds. The compiled theme, CSS, code and contrast issues derive from it. */
export interface BuilderState {
  readonly preset: ThemePreset;
  /** A custom primary as `oklch(L C H)`, or null to take the preset's accent. Not part of the preset code. */
  readonly primary: string | null;
}

export const DEFAULT_STATE: BuilderState = { preset: DEFAULT_PRESET, primary: null };

export type Axis = (typeof PRESET_AXES)[number];
export type AxisKey = Axis['key'];

export function setAxis(state: BuilderState, key: AxisKey, value: string): BuilderState {
  const axis = PRESET_AXES.find((a) => a.key === key);
  if (!axis || !(axis.values as readonly string[]).includes(value)) return state;
  return {
    preset: { ...state.preset, [key]: value } as ThemePreset,
    // Picking a named accent replaces a custom color.
    primary: key === 'accent' ? null : state.primary,
  };
}

const LIGHT_TEXT = 'oklch(0.985 0 0)';
const DARK_TEXT = 'oklch(0.145 0 0)';

/** Reads any picker output as an opaque `oklch(L C H)`. Null for anything that is not OKLCH. */
export function parsePrimary(value: string): string | null {
  const color = parseOklch(value.startsWith('oklch(') ? value : `oklch(${value})`);
  if (!color) return null;
  const r = (n: number, d: number) => +n.toFixed(d);
  return `oklch(${r(color.l, 4)} ${r(color.c, 4)} ${r(color.h, 2)})`;
}

/** The light or dark text with more contrast on `surface`, moved until it reaches AA. */
export function readableOn(surface: string): string {
  const light = contrastRatio(LIGHT_TEXT, surface);
  const dark = contrastRatio(DARK_TEXT, surface);
  return ensureContrast(light >= dark ? LIGHT_TEXT : DARK_TEXT, surface, MIN_TEXT_CONTRAST);
}

export function overridesFor(state: BuilderState): ThemeOverrides {
  if (state.primary === null) return {};
  const foreground = readableOn(state.primary);
  const colors = {
    primary: state.primary,
    'primary-foreground': foreground,
    ring: state.primary,
    'sidebar-primary': state.primary,
    'sidebar-primary-foreground': foreground,
  };
  return { light: colors, dark: colors };
}

export function compileState(state: BuilderState): CompiledTheme {
  return compileTheme(state.preset, overridesFor(state));
}

/** Inline custom properties that restyle a container to `compiled` in one mode. */
export function themeStyle(compiled: CompiledTheme, mode: ThemeMode): Record<string, string> {
  const vars = {
    ...compiled.light,
    ...(mode === 'dark' ? compiled.dark : {}),
    ...compiled.theme,
  };
  return {
    ...Object.fromEntries(Object.entries(vars).map(([name, value]) => [`--${name}`, value])),
    ...compiled.motion,
  };
}

// URL: `?preset=<code>&primary=<L C H>`. The code alone carries every axis.

export interface UrlParams {
  readonly preset?: string | null;
  readonly primary?: string | null;
}

export type ParsedUrl =
  | { readonly ok: true; readonly state: BuilderState }
  | { readonly ok: false; readonly error: PresetCodeError };

export function parseUrl(params: UrlParams): ParsedUrl {
  let preset = DEFAULT_PRESET;
  if (params.preset != null) {
    const decoded = decodePreset(params.preset);
    if (!decoded.ok) return decoded;
    preset = decoded.preset;
  }
  const primary = params.primary ? parsePrimary(params.primary) : null;
  return { ok: true, state: { preset, primary } };
}

export function toUrl(state: BuilderState): { preset: string; primary: string | null } {
  return {
    preset: encodePreset(state.preset),
    primary: state.primary?.slice('oklch('.length, -1) ?? null,
  };
}

export function describeCodeError(code: string, error: PresetCodeError): string {
  switch (error.kind) {
    case 'empty':
      return 'The preset code is empty.';
    case 'unknown-version':
      return `“${code}” is not a preset code. Codes start with “a”, not “${error.version}”.`;
    case 'too-long':
      return `“${code}” is too long to be a preset code (${error.length} characters).`;
    case 'invalid-character':
      return `“${code}” has an invalid character “${error.character}” at position ${error.position + 1}.`;
    case 'unknown-value':
      return `“${code}” asks for ${humanize(error.axis).toLowerCase()} number ${error.index}, which does not exist.`;
  }
}

// Presentation. Every axis gets a control from PRESET_AXES alone; this table only adds labels,
// swatches and font samples where they help.

export const humanize = (key: string): string =>
  key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

const valueLabel = (value: string): string =>
  value === 'base'
    ? 'Base'
    : value
        .split('-')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');

export interface AxisOption {
  readonly value: string;
  readonly label: string;
  readonly swatch?: string;
  readonly font?: string;
}

const isFont = (value: string): value is Font => value in FONT_DEFINITIONS;

const primaryOf = (preset: ThemePreset): string => compileTheme(preset).light.primary;

/** Swatches show each value's primary in light mode, against the current base color. */
function swatchFor(key: AxisKey, value: string, preset: ThemePreset): string | undefined {
  if (key === 'accent' && (ACCENTS as readonly string[]).includes(value))
    return primaryOf({ ...preset, accent: value as ThemePreset['accent'] });
  if (key === 'baseColor' && (BASE_COLORS as readonly string[]).includes(value))
    return compileTheme({ ...preset, baseColor: value as ThemePreset['baseColor'], accent: 'base' })
      .light['muted-foreground'];
  return undefined;
}

export function axisOptions(axis: Axis, preset: ThemePreset): AxisOption[] {
  return axis.values.map((value) => ({
    value,
    label: isFont(value) ? FONT_DEFINITIONS[value].title : valueLabel(value),
    swatch: swatchFor(axis.key, value, preset),
    font: isFont(value) ? FONT_DEFINITIONS[value].stack : undefined,
  }));
}

/** Axes with this many values or fewer render as a segmented control, the rest as a select. */
export const SEGMENTED_MAX = 4;

/** The registry's theme items: the default, then one axis changed from it. See scripts/registry-manifest.ts. */
const THEME_ITEM_PREFIX: Partial<Record<keyof ThemePreset, string>> = {
  baseColor: 'theme-',
  accent: 'theme-',
  motion: 'theme-motion-',
};

/** The registry's theme item for a state it publishes, else null. */
export function themeItemName(state: BuilderState): string | null {
  if (state.primary) return null;
  const changed = (Object.keys(DEFAULT_PRESET) as (keyof ThemePreset)[]).filter(
    (key) => state.preset[key] !== DEFAULT_PRESET[key],
  );
  if (changed.length > 1) return null;
  const [key] = changed;
  const prefix = key ? THEME_ITEM_PREFIX[key] : undefined;
  if (key && !prefix) return null;
  return key ? `${prefix}${state.preset[key]}` : 'theme';
}

const themeItemUrl = (state: BuilderState, origin: string): string | null => {
  const name = themeItemName(state);
  return name && `${origin}/r/${name}.json`;
};

/** The `shadcn add` command for a state the registry publishes as an item, else null. */
export function shadcnAddCommand(state: BuilderState, origin: string): string | null {
  const url = themeItemUrl(state, origin);
  return url && `npx shadcn@4.24.1 add ${url}`;
}

/** The link that opens a published theme item in v0, else null. v0 fetches the item from `origin`. */
export function v0Url(state: BuilderState, origin: string): string | null {
  const url = themeItemUrl(state, origin);
  return url && `https://v0.dev/chat/api/open?${new URLSearchParams({ url, title: 't0-ui theme' })}`;
}

/** What a previewed block reads from the builder. The registry draws one style, Nova. */
export function previewContext({ preset }: BuilderState): PreviewContext {
  return {
    styleTitle: 'Nova',
    font: FONT_DEFINITIONS[preset.font].title,
    fontHeading: preset.fontHeading === 'inherit' ? null : FONT_DEFINITIONS[preset.fontHeading].title,
    rounded: preset.radius !== 'none',
  };
}
