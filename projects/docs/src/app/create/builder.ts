import {
  ACCENTS,
  BASE_COLORS,
  DEFAULT_PRESET,
  FONTS,
  FONT_DEFINITIONS,
  ICON_LIBRARY_DEFINITIONS,
  ICON_LIBRARY_ORDER,
  MIN_TEXT_CONTRAST,
  MOTION_LEVELS,
  PRESET_AXES,
  RADII,
  SHADOWS,
  STYLE_ORDER,
  STYLE_PRESETS,
  TRACKINGS,
  compileTheme,
  contrastRatio,
  decodePreset,
  encodePreset,
  ensureContrast,
  isInvertedMenu,
  isTranslucentMenu,
  menuColorOf,
  parseOklch,
  radiusAllowed,
  settlePreset,
  type CompiledTheme,
  type IconLibrary,
  type MenuAccent,
  type MenuColor,
  type PresetCodeError,
  type Style,
  type ThemeMode,
  type ThemeOverrides,
  type ThemePreset,
} from '@t0/theme';
import type { PreviewContext } from '@/blocks/preview-context';
import { SHUFFLE_PRESETS } from './shuffle-presets';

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
    // A style changes the style alone, but for the radius it cannot draw.
    preset: settlePreset({ ...state.preset, [key]: value } as ThemePreset),
    // Picking a named accent replaces a custom color.
    primary: key === 'accent' ? null : state.primary,
  };
}

/** The two things upstream's menu picker asks, which make one menu color between them. */
export const MENU_CHOICES = { color: ['default', 'inverted'], surface: ['solid', 'translucent'] } as const;
export type MenuChoice = keyof typeof MENU_CHOICES;

/**
 * Upstream's components/menu-picker.tsx `setColor` and `setSurface`. A translucent menu has the
 * subtle accent. A menu made solid again takes the accent the solid menu had last, `solidAccent`,
 * which the page keeps as upstream's picker keeps `lastSolidMenuAccentRef`.
 */
export function setMenuChoice(state: BuilderState, choice: MenuChoice, value: string, solidAccent: MenuAccent): BuilderState {
  if (!(MENU_CHOICES[choice] as readonly string[]).includes(value)) return state;
  const { menuColor } = state.preset;
  const inverted = choice === 'color' ? value === 'inverted' : isInvertedMenu(menuColor);
  const translucent = choice === 'surface' ? value === 'translucent' : isTranslucentMenu(menuColor);
  const menuAccent = translucent ? 'subtle' : choice === 'surface' ? solidAccent : state.preset.menuAccent;
  return { ...state, preset: settlePreset({ ...state.preset, menuColor: menuColorOf(inverted, translucent), menuAccent }) };
}

/**
 * What a highlighted item of a picker would set, which the preview draws until the list is left:
 * an axis and its value, or one half of the menu color with the solid accent a click would use.
 */
export type PreviewPick =
  | { readonly key: AxisKey; readonly value: string }
  | { readonly choice: MenuChoice; readonly value: string; readonly solidAccent: MenuAccent };

export const samePick = (a: PreviewPick | null, b: PreviewPick | null): boolean =>
  a === b || (a !== null && b !== null && JSON.stringify(a) === JSON.stringify(b));

/**
 * The state the preview draws: the committed one with the highlighted item's value over it, as a
 * click would set it. menu-picker.tsx's previewColor and previewSurface mirror setColor and
 * setSurface, the accent included, and so does this.
 */
export function previewOf(state: BuilderState, pick: PreviewPick | null): BuilderState {
  if (!pick) return state;
  return 'choice' in pick ? setMenuChoice(state, pick.choice, pick.value, pick.solidAccent) : setAxis(state, pick.key, pick.value);
}

/**
 * Upstream's hooks/use-locks.tsx LockableParam, by the key of t0's row: upstream's `theme` is
 * t0's `accent`.
 */
export const LOCKABLE = ['style', 'baseColor', 'accent', 'chartColor', 'iconLibrary', 'font', 'fontHeading', 'menuAccent', 'menuColor', 'radius'] as const;
export type LockKey = (typeof LOCKABLE)[number];
export const isLockable = (key: string): key is LockKey => (LOCKABLE as readonly string[]).includes(key);

/** Upstream's hooks/use-reset.tsx: the preset of the style that is chosen, which stays chosen. Locks do not hold here, as upstream's do not. */
export const resetState = (state: BuilderState): BuilderState => ({ preset: STYLE_PRESETS[state.preset.style], primary: null });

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
    ...previewTheme(compiled),
  };
  return {
    ...Object.fromEntries(Object.entries(vars).map(([name, value]) => [`--${name}`, value])),
    ...compiled.motion,
  };
}

/**
 * The theme variables of the preview. Upstream's design-system-provider.tsx sets `--font-sans` to
 * the body font whatever its type ("the font type is metadata for the CLI updater"), and
 * `--font-heading` to the heading font, or to the body font when the heading inherits. The theme
 * names a serif or mono body in its own variable and an inherited heading as `var()` of it, which
 * the preview reads back to the font itself. `--font-serif` stays the page's.
 */
function previewTheme(compiled: CompiledTheme): Record<string, string> {
  const { 'font-serif': _serif, ...theme } = compiled.theme;
  const body = compiled.theme[compiled.body] ?? '';
  const heading = compiled.theme['font-heading'];
  return {
    ...theme,
    'font-sans': body,
    'font-heading': heading === `var(--${compiled.body})` ? body : heading,
    'font-mono': compiled.theme['font-mono'] ?? body,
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
    preset = settlePreset(decoded.preset);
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
      return `“${code}” is not a preset code. Codes start with “b” or “t”, not “${error.version}”.`;
    case 'too-short':
      return `“${code}” is too short to be a preset code.`;
    case 'too-long':
      return `“${code}” is too long to be a preset code (${error.length} characters).`;
    case 'invalid-character':
      return `“${code}” has an invalid character “${error.character}” at position ${error.position + 1}.`;
    case 'unknown-value':
      return `“${code}” asks for ${humanize(error.axis).toLowerCase()} number ${error.index}, which does not exist.`;
  }
}

/** `state` with the preset of a shuffle code: shadow, tracking and motion, which upstream has no axis for, are kept. */
function applyShuffleCode(state: BuilderState, code: string): BuilderState {
  const decoded = decodePreset(code);
  if (!decoded.ok) return state;
  const { shadow, tracking, motion } = state.preset;
  // The code sets the theme, so a custom primary is dropped, as a named accent drops it.
  return { preset: settlePreset({ ...decoded.preset, shadow, tracking, motion }), primary: null };
}

const samePreset = (a: ThemePreset, b: ThemePreset): boolean => encodePreset(a) === encodePreset(b);

/**
 * Upstream's hooks/use-random.tsx `randomize`: one preset of SHUFFLE_PRESETS at random, but not the
 * one applied now, unless every one is. Upstream sets only its own axes, so t0's shadow, tracking
 * and motion stay. Upstream compares codes; t0 compares what a code decodes to, since a shadcn code
 * that names a value t0 lacks does not come back from t0's encoder as the same code.
 *
 * Each locked axis keeps its value over the drawn preset's. As upstream, the preset that is skipped
 * is the one applied now, compared before the locks: with locks, the result can still equal the
 * state, as upstream's can. A locked theme keeps a custom primary too, since t0's primary stands in
 * for the theme. The preset is then settled, so a locked radius a drawn style cannot draw, or a
 * locked bold accent on a drawn translucent menu, gives way as it does when picked.
 */
export function shuffle(state: BuilderState, random: () => number = Math.random, locks: ReadonlySet<LockKey> = new Set()): BuilderState {
  const available = SHUFFLE_PRESETS.filter((code) => !samePreset(applyShuffleCode(state, code).preset, state.preset));
  const codes = available.length > 0 ? available : SHUFFLE_PRESETS;
  const drawn = applyShuffleCode(state, codes[Math.floor(random() * codes.length)]);
  if (locks.size === 0) return drawn;
  const preset: Record<string, unknown> = { ...drawn.preset };
  for (const key of locks) if (key in preset) preset[key] = state.preset[key as keyof ThemePreset];
  return { preset: settlePreset(preset as unknown as ThemePreset), primary: locks.has('accent') ? state.primary : null };
}

/** What the preset button shows and copies, and what Open Preset reads back. */
export const presetCommand = (state: BuilderState): string => `--preset ${toUrl(state).preset}`;

/** Reads `b27GcrRo` or `--preset b27GcrRo`. Keeps a custom primary: a code does not hold one. */
export function parsePresetInput(input: string, state: BuilderState): BuilderState | null {
  const code = input.trim().replace(/^--preset\s+/, '');
  if (!code) return null;
  const decoded = decodePreset(code);
  return decoded.ok ? { preset: settlePreset(decoded.preset), primary: state.primary } : null;
}

// Presentation. Every row of the customizer is one picker: upstream's rows in upstream's order,
// each with the t0 axis it stands for when there is one, then the axes upstream does not have.

export const humanize = (key: string): string =>
  key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

const valueLabel = (value: string): string =>
  value
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

export interface PickerOption {
  readonly value: string;
  readonly label: string;
  /** True for a value the chosen style cannot draw. */
  readonly disabled?: boolean;
}

/** A group of a picker's list. Groups are drawn with a separator between them. */
export interface PickerGroup {
  readonly label?: string;
  readonly options: readonly PickerOption[];
  /**
   * Set for a group that is a choice of its own, as the two of upstream's menu picker are: its
   * name, and the option that is chosen in it. A row of such groups says which group was picked in.
   */
  readonly choice?: { readonly name: string; readonly value: string };
}

/**
 * What a row draws at its end: a color, the letters `Aa`, or an icon the page knows by name. Upstream
 * gives `Aa` the font of the row as `var(--font-<name>), '<Name> Variable', …`, but the page around
 * its preview frame defines none of those variables, so the declaration fails and `Aa` is drawn in
 * the site's font at every preset. So it is here: the row names no font.
 */
export type PickerGlyph =
  | { readonly kind: 'swatch'; readonly color: string }
  | { readonly kind: 'font' }
  | { readonly kind: 'icon'; readonly name: PickerIcon; /** accent-picker.tsx fills its mark: faintly, and in full for the bold accent. */ readonly fill?: 'faint' | 'full' }
  /** icon-library-picker.tsx's `logos`: the mark of the chosen library. */
  | { readonly kind: 'logo'; readonly library: IconLibrary }
  /** menu-picker.tsx's Menu02Icon, which is an icon of Hugeicons as the lock of a row is. */
  | { readonly kind: 'menu' };

export type PickerIcon = `style-${Style}` | 'radius' | 'menu-accent' | 'shadow' | 'tracking' | 'motion';

export interface PickerRow {
  /** The axis the row sets. */
  readonly key: AxisKey;
  readonly label: string;
  readonly value: string;
  readonly valueLabel: string;
  readonly groups: readonly PickerGroup[];
  readonly glyph: PickerGlyph;
  /** True for a row the chosen style leaves one value: its list does not open. */
  readonly disabled?: boolean;
  /** A separator is drawn before the row, as upstream groups its pickers. */
  readonly separated: boolean;
}

const dark = (preset: ThemePreset) => compileTheme(preset).dark;

/** The fonts of the Font and Heading pickers: FONTS of upstream's app/(app)/(create)/lib/fonts.ts, in its order. */
export const PICKER_FONTS = [
  'geist',
  'inter',
  'noto-sans',
  'nunito-sans',
  'figtree',
  'roboto',
  'raleway',
  'dm-sans',
  'public-sans',
  'outfit',
  'oxanium',
  'manrope',
  'space-grotesk',
  'montserrat',
  'ibm-plex-sans',
  'source-sans-3',
  'instrument-sans',
  'geist-mono',
  'jetbrains-mono',
  'noto-serif',
  'roboto-slab',
  'merriweather',
  'lora',
  'playfair-display',
  'eb-garamond',
  'instrument-serif',
] as const satisfies readonly (typeof FONTS)[number][];

/** font-picker.tsx's `groupedFonts`: one group per type, in the order its first font comes in the list. */
const fontGroups = (): PickerGroup[] => {
  const types = [...new Set(PICKER_FONTS.map((font) => FONT_DEFINITIONS[font].type))];
  return types.map((type) => ({
    label: valueLabel(type),
    options: PICKER_FONTS.filter((font) => FONT_DEFINITIONS[font].type === type).map((font) => ({
      value: font,
      label: FONT_DEFINITIONS[font].title,
    })),
  }));
};

const plain = (values: readonly string[]): PickerOption[] => values.map((value) => ({ value, label: valueLabel(value) }));

/** menu-picker.tsx's MENU_OPTIONS. */
const MENU_LABELS: Readonly<Record<MenuColor, string>> = {
  default: 'Default / Solid',
  'default-translucent': 'Default / Translucent',
  inverted: 'Inverted / Solid',
  'inverted-translucent': 'Inverted / Translucent',
};

/**
 * Upstream's rows in upstream's order with upstream's labels, then Shadow, Tracking and Motion.
 * `darkPage` is whether the page is drawn dark: menu-picker.tsx disables Inverted there, where
 * every menu is dark already.
 */
export function pickerRows({ preset }: BuilderState, darkPage = false): PickerRow[] {
  const baseTitle = valueLabel(preset.baseColor);
  // Upstream's swatches show the dark theme: the panel is dark in both schemes.
  const baseSwatch = dark({ ...preset, accent: 'base' })['muted-foreground'];
  const bodyFont = FONT_DEFINITIONS[preset.font];
  const axis = (key: AxisKey, label: string, groups: PickerGroup[], glyph: PickerGlyph, separated = false): PickerRow => {
    const value = preset[key] as string;
    const option = groups.flatMap((group) => group.options).find((o) => o.value === value);
    return { key, label, value, valueLabel: option?.label ?? valueLabel(value), groups, glyph, separated };
  };
  const icon = (name: PickerIcon): PickerGlyph => ({ kind: 'icon', name });
  // radius-picker.tsx: a style with square corners only has the picker disabled, and rhea has no large radius.
  const radius = (value: ThemePreset['radius']): PickerOption => ({ value, label: valueLabel(value), disabled: !radiusAllowed(preset.style, value) });
  return [
    axis('style', 'Style', [{ options: plain(STYLE_ORDER) }], icon(`style-${preset.style}`)),
    axis('baseColor', 'Base Color', [{ options: plain(BASE_COLORS) }], { kind: 'swatch', color: baseSwatch }, true),
    // Upstream's first theme is the base color itself, which is t0's accent `base`.
    axis(
      'accent',
      'Theme',
      [{ options: [{ value: 'base', label: baseTitle }] }, { options: plain(ACCENTS.filter((accent) => accent !== 'base')) }],
      { kind: 'swatch', color: preset.accent === 'base' ? baseSwatch : dark(preset).primary },
    ),
    // chart-color-picker.tsx: the same list as the theme's, and the same swatch.
    axis(
      'chartColor',
      'Chart Color',
      [{ options: [{ value: 'base', label: baseTitle }] }, { options: plain(ACCENTS.filter((accent) => accent !== 'base')) }],
      { kind: 'swatch', color: preset.chartColor === 'base' ? baseSwatch : dark({ ...preset, accent: preset.chartColor }).primary },
    ),
    // Upstream names the body font for a heading that inherits it.
    axis('fontHeading', 'Heading', [{ options: [{ value: 'inherit', label: bodyFont.title }] }, ...fontGroups()], { kind: 'font' }, true),
    axis('font', 'Font', fontGroups(), { kind: 'font' }),
    // icon-library-picker.tsx: `iconLibraries` of shadcn/icons in its order, each by its title.
    axis(
      'iconLibrary',
      'Icon Library',
      [{ options: ICON_LIBRARY_ORDER.map((library) => ({ value: library, label: ICON_LIBRARY_DEFINITIONS[library].title })) }],
      { kind: 'logo', library: preset.iconLibrary },
      true,
    ),
    {
      ...axis('radius', 'Radius', [{ options: [radius('default')] }, { options: RADII.filter((value) => value !== 'default').map(radius) }], icon('radius')),
      disabled: RADII.every((value) => value === preset.radius || !radiusAllowed(preset.style, value)),
    },
    {
      key: 'menuColor',
      label: 'Menu',
      value: preset.menuColor,
      valueLabel: MENU_LABELS[preset.menuColor],
      groups: [
        {
          label: 'Color',
          choice: { name: 'color', value: isInvertedMenu(preset.menuColor) ? 'inverted' : 'default' },
          options: [
            { value: 'default', label: 'Default' },
            { value: 'inverted', label: 'Inverted', disabled: darkPage },
          ],
        },
        {
          label: 'Appearance',
          choice: { name: 'surface', value: isTranslucentMenu(preset.menuColor) ? 'translucent' : 'solid' },
          options: plain(MENU_CHOICES.surface),
        },
      ],
      glyph: { kind: 'menu' },
      separated: true,
    },
    // accent-picker.tsx: a translucent menu has the subtle accent only.
    axis(
      'menuAccent',
      'Menu Accent',
      [
        {
          options: [
            { value: 'subtle', label: 'Subtle' },
            { value: 'bold', label: 'Bold', disabled: isTranslucentMenu(preset.menuColor) },
          ],
        },
      ],
      { kind: 'icon', name: 'menu-accent', fill: preset.menuAccent === 'bold' ? 'full' : 'faint' },
    ),
    axis('shadow', 'Shadow', [{ options: plain(SHADOWS) }], icon('shadow'), true),
    axis('tracking', 'Tracking', [{ options: plain(TRACKINGS) }], icon('tracking')),
    axis('motion', 'Motion', [{ options: plain(MOTION_LEVELS) }], icon('motion')),
  ];
}

/** The registry's theme items: the default, then one axis changed from it. See scripts/registry-manifest.ts. */
const THEME_ITEM_PREFIX: Partial<Record<keyof ThemePreset, string>> = {
  baseColor: 'theme-',
  accent: 'theme-',
  motion: 'theme-motion-',
};

/**
 * The registry's theme item for a state it publishes, else null. A theme item holds tokens, which
 * neither a style nor an icon library changes, so neither is asked: the item of a state is the item
 * of the same state in another style, with other icons.
 */
export function themeItemName(state: BuilderState): string | null {
  if (state.primary) return null;
  const changed = (Object.keys(DEFAULT_PRESET) as (keyof ThemePreset)[]).filter(
    (key) => key !== 'style' && key !== 'iconLibrary' && state.preset[key] !== DEFAULT_PRESET[key],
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

/**
 * The command that sets a new app up with the components of the state's style, drawn in its icon
 * library. The registry serves a style in `r/styles/ui-sdk-<style>/`, where it draws Lucide, and
 * in a folder of that one for each other library: scripts/registry-manifest.ts.
 */
export function initCommand(state: BuilderState, origin: string): string {
  const { style, iconLibrary } = state.preset;
  const folder = iconLibrary === 'lucide' ? `ui-sdk-${style}` : `ui-sdk-${style}/${iconLibrary}`;
  return `npx shadcn@4.24.1 add ${origin}/r/styles/${folder}/init.json --overwrite`;
}

/** The link that opens a published theme item in v0, else null. v0 fetches the item from `origin`. */
export function v0Url(state: BuilderState, origin: string): string | null {
  const url = themeItemUrl(state, origin);
  return url && `https://v0.dev/chat/api/open?${new URLSearchParams({ url, title: 't0-ui theme' })}`;
}

/** What a previewed block reads from the builder. */
export function previewContext({ preset }: BuilderState): PreviewContext {
  return {
    styleTitle: valueLabel(preset.style),
    font: FONT_DEFINITIONS[preset.font].title,
    fontHeading: preset.fontHeading === 'inherit' ? null : FONT_DEFINITIONS[preset.fontHeading].title,
    rounded: preset.radius !== 'none',
  };
}
