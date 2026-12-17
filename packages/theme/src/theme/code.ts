import { ACCENTS, BASE_COLORS, CHART_COLORS, FONTS, FONT_HEADINGS, ICON_LIBRARIES, MENU_ACCENTS, MENU_COLORS, PRESET_AXES, RADII, SHADCN_PRESET, STYLES, type ThemePreset } from './preset';

// A preset has one of two codes.
//
// `b…` is shadcn's own code, bit for bit, so the shadcn CLI and ui.shadcn.com read it as the same
// preset. `encodePreset` writes it for every preset shadcn's format can hold: one whose shadow,
// tracking and motion are the defaults, which shadcn has no axis for, and whose style is one of
// shadcn's. SHADCN_PRESET is
// `b27GcrRo`, shadcn's default.
//
// `t…` is t0's own code, for a preset that sets shadow, tracking or motion, or a style of t0's own. It is a version
// letter, then one base62 digit per axis in PRESET_AXES order, holding the value's index. Trailing
// zeros are dropped. Codes stay valid when values or axes are appended: a missing digit decodes to
// index 0. shadcn's decoder reads the letters `a` and `b` only, so it rejects a `t` code instead of
// reading another preset from it.
//
// One digit does not follow that rule. A code written before the chart color had an axis was
// drawn with the charts of its accent, so a code with no chart color digit decodes to the chart
// color of its accent, as shadcn reads the chart color of a legacy code from its theme
// (`V1_CHART_COLOR_MAP`). `encodePreset` therefore keeps the digit, also when it is 0, for every
// preset whose chart color is not its accent.
//
// `a…` is what t0 wrote before 2026-12, in the layout of `t`. `decodePreset` still reads it with
// the meaning it had: `a` is CODE_ZERO_PRESET and `a0001` is SHADCN_PRESET. shadcn's legacy codes
// start with `a` too, and mean something else there. t0 never reads an `a` code as shadcn's.

export const PRESET_CODE_VERSION = 't';
/** The version letter of the codes t0 wrote before it wrote shadcn's. Read, never written. */
export const LEGACY_PRESET_CODE_VERSION = 'a';
/** The version letter of shadcn's code. */
export const SHADCN_PRESET_CODE_VERSION = 'b';

const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

/** Where the chart color is among the digits of a `t` code. */
const CHART_COLOR_DIGIT = PRESET_AXES.findIndex((axis) => axis.key === 'chartColor');

// shadcn's layout: `b`, then one base62 number whose bit fields, from the lowest, hold the index
// of each value. Copied from @shadcn/registry 0.3.1, dist/chunk-POUOXUYL.js, which the `shadcn`
// 4.24.1 CLI decodes a preset with. The lists are append-only there as here.
const SHADCN_THEMES = [
  'neutral', 'stone', 'zinc', 'gray', 'amber', 'blue', 'cyan', 'emerald', 'fuchsia', 'green', 'indigo', 'lime', 'orange',
  'pink', 'purple', 'red', 'rose', 'sky', 'teal', 'violet', 'yellow', 'mauve', 'olive', 'mist', 'taupe',
] as const;
const SHADCN_FONTS = [
  'inter', 'noto-sans', 'nunito-sans', 'figtree', 'roboto', 'raleway', 'dm-sans', 'public-sans', 'outfit', 'jetbrains-mono',
  'geist', 'geist-mono', 'lora', 'merriweather', 'playfair-display', 'noto-serif', 'roboto-slab', 'oxanium', 'manrope',
  'space-grotesk', 'montserrat', 'ibm-plex-sans', 'source-sans-3', 'instrument-sans', 'eb-garamond', 'instrument-serif',
] as const;
const SHADCN_AXES = [
  { key: 'menuColor', values: ['default', 'inverted', 'default-translucent', 'inverted-translucent'], bits: 3 },
  { key: 'menuAccent', values: ['subtle', 'bold'], bits: 3 },
  { key: 'radius', values: ['default', 'none', 'small', 'medium', 'large'], bits: 4 },
  { key: 'font', values: SHADCN_FONTS, bits: 6 },
  { key: 'iconLibrary', values: ['lucide', 'hugeicons', 'tabler', 'phosphor', 'remixicon'], bits: 6 },
  { key: 'theme', values: SHADCN_THEMES, bits: 6 },
  { key: 'baseColor', values: ['neutral', 'stone', 'zinc', 'gray', 'mauve', 'olive', 'mist', 'taupe'], bits: 6 },
  { key: 'style', values: ['nova', 'vega', 'maia', 'lyra', 'mira', 'luma', 'sera', 'rhea'], bits: 6 },
  { key: 'chartColor', values: SHADCN_THEMES, bits: 6 },
  { key: 'fontHeading', values: ['inherit', ...SHADCN_FONTS], bits: 5 },
] as const satisfies readonly { key: string; values: readonly string[]; bits: number }[];

const SHADCN_STYLES: readonly string[] = SHADCN_AXES.find((axis) => axis.key === 'style')!.values;

type ShadcnKey = (typeof SHADCN_AXES)[number]['key'];
type ShadcnConfig = Record<ShadcnKey, string>;

/** shadcn's `isPresetCode` takes ten characters at most. Every `b` code its encoder writes fits. */
const SHADCN_CODE_MAX_LENGTH = 10;

export type PresetCodeError =
  | { readonly kind: 'empty' }
  | { readonly kind: 'unknown-version'; readonly version: string }
  | { readonly kind: 'too-short'; readonly length: number }
  | { readonly kind: 'too-long'; readonly length: number }
  | { readonly kind: 'invalid-character'; readonly position: number; readonly character: string }
  | { readonly kind: 'unknown-value'; readonly axis: string; readonly index: number };

export type DecodePresetResult =
  | { readonly ok: true; readonly preset: ThemePreset }
  | { readonly ok: false; readonly error: PresetCodeError };

/** The preset as shadcn's config when shadcn's format holds all of it, else null. */
function toShadcn(preset: ThemePreset): ShadcnConfig | null {
  if (!SHADCN_STYLES.includes(preset.style)) return null;
  if (preset.shadow !== SHADCN_PRESET.shadow || preset.tracking !== SHADCN_PRESET.tracking || preset.motion !== SHADCN_PRESET.motion) return null;
  return {
    menuColor: preset.menuColor,
    menuAccent: preset.menuAccent,
    radius: preset.radius,
    font: preset.font,
    iconLibrary: preset.iconLibrary,
    // shadcn's theme of a base color is that base color, which is t0's accent `base`.
    theme: preset.accent === 'base' ? preset.baseColor : preset.accent,
    baseColor: preset.baseColor,
    style: preset.style,
    // As the theme: the chart color of a base color is that base color.
    chartColor: preset.chartColor === 'base' ? preset.baseColor : preset.chartColor,
    fontHeading: preset.fontHeading,
  };
}

const oneOf = <T extends string>(values: readonly T[], value: string, fallback: T): T =>
  (values as readonly string[]).includes(value) ? (value as T) : fallback;

/**
 * shadcn's config on the axes t0 has. A value t0 has no option for becomes the nearest t0 draws:
 * the base color `gray` is neutral, a theme that is not an accent is the base color's own, the
 * radius `medium` is `default`, which is the same 0.625rem. t0 lists every font of shadcn, so a
 * font and a heading font are read as they are. A chart color that is not an accent is the
 * base color's own, as the theme is: shadcn's `normalizeDesignSystemParams` reads a chart color
 * its base color does not have as the base color too.
 */
function fromShadcn(config: ShadcnConfig): ThemePreset {
  return {
    ...SHADCN_PRESET,
    baseColor: oneOf(BASE_COLORS, config.baseColor, SHADCN_PRESET.baseColor),
    accent: oneOf(ACCENTS, config.theme, 'base'),
    radius: oneOf(RADII, config.radius, 'default'),
    font: oneOf(FONTS, config.font, SHADCN_PRESET.font),
    fontHeading: oneOf(FONT_HEADINGS, config.fontHeading, 'inherit'),
    style: oneOf(STYLES, config.style, SHADCN_PRESET.style),
    menuColor: oneOf(MENU_COLORS, config.menuColor, 'default'),
    menuAccent: oneOf(MENU_ACCENTS, config.menuAccent, 'subtle'),
    chartColor: oneOf(CHART_COLORS, config.chartColor, 'base'),
    iconLibrary: oneOf(ICON_LIBRARIES, config.iconLibrary, 'lucide'),
  };
}

function encodeShadcn(config: ShadcnConfig): string {
  let number = 0;
  let offset = 0;
  for (const axis of SHADCN_AXES) {
    const index = (axis.values as readonly string[]).indexOf(config[axis.key]);
    if (index < 0) throw new RangeError(`${axis.key}: shadcn has no value ${config[axis.key]}`);
    number += index * 2 ** offset;
    offset += axis.bits;
  }
  let digits = '';
  for (let rest = number; rest > 0; rest = Math.floor(rest / 62)) digits = DIGITS[rest % 62] + digits;
  return SHADCN_PRESET_CODE_VERSION + (digits || '0');
}

// As shadcn's decodePreset reads it, in the same arithmetic: an index past the end of a list is
// the list's first value.
function decodeShadcn(code: string): DecodePresetResult {
  if (code.length < 2) return fail({ kind: 'too-short', length: code.length });
  if (code.length > SHADCN_CODE_MAX_LENGTH) return fail({ kind: 'too-long', length: code.length });
  let number = 0;
  for (let i = 1; i < code.length; i++) {
    const digit = DIGITS.indexOf(code[i]);
    if (digit < 0) return fail({ kind: 'invalid-character', position: i, character: code[i] });
    number = number * 62 + digit;
  }
  const config: Record<string, string> = {};
  let offset = 0;
  for (const axis of SHADCN_AXES) {
    const index = Math.floor(number / 2 ** offset) % 2 ** axis.bits;
    config[axis.key] = axis.values[index] ?? axis.values[0];
    offset += axis.bits;
  }
  return { ok: true, preset: fromShadcn(config as ShadcnConfig) };
}

export function encodePreset(preset: ThemePreset): string {
  const shadcn = toShadcn(preset);
  if (shadcn) return encodeShadcn(shadcn);
  const digits = PRESET_AXES.map((axis) => {
    const index = (axis.values as readonly string[]).indexOf(preset[axis.key]);
    if (index < 0) throw new RangeError(`${axis.key}: unknown value ${String(preset[axis.key])}`);
    return DIGITS[index];
  });
  const trimmed = digits.join('').replace(/0+$/, '');
  // A code that stops before the chart color digit means the chart color of the accent.
  const kept = preset.chartColor === preset.accent ? trimmed.length : Math.max(trimmed.length, CHART_COLOR_DIGIT + 1);
  return PRESET_CODE_VERSION + digits.join('').slice(0, kept);
}

export function decodePreset(code: string): DecodePresetResult {
  if (code.length === 0) return fail({ kind: 'empty' });
  if (code[0] === SHADCN_PRESET_CODE_VERSION) return decodeShadcn(code);
  if (code[0] !== PRESET_CODE_VERSION && code[0] !== LEGACY_PRESET_CODE_VERSION) return fail({ kind: 'unknown-version', version: code[0] });
  const digits = code.slice(1);
  if (digits.length > PRESET_AXES.length) return fail({ kind: 'too-long', length: code.length });

  const preset: Record<string, string> = {};
  for (const [i, axis] of PRESET_AXES.entries()) {
    const character = digits[i] ?? '0';
    const index = DIGITS.indexOf(character);
    if (index < 0) return fail({ kind: 'invalid-character', position: i + 1, character });
    const value = axis.values[index];
    if (value === undefined) return fail({ kind: 'unknown-value', axis: axis.key, index });
    preset[axis.key] = value;
  }
  if (digits.length <= CHART_COLOR_DIGIT) preset['chartColor'] = preset['accent'];
  return { ok: true, preset: preset as ThemePreset };
}

const fail = (error: PresetCodeError): DecodePresetResult => ({ ok: false, error });
