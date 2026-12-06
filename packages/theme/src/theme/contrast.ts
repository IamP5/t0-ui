// WCAG 2 contrast for OKLCH colors: OKLCH -> OKLab -> linear sRGB (clipped to gamut) -> luminance.

import type { ColorToken, CompiledTheme } from './compile';

/** WCAG AA for body text. */
export const MIN_TEXT_CONTRAST = 4.5;

/** Text tokens and the surfaces they are drawn on. Every pair must reach `MIN_TEXT_CONTRAST`. */
export const CONTRAST_PAIRS: readonly (readonly [text: ColorToken, surface: ColorToken])[] = [
  ['foreground', 'background'],
  ['card-foreground', 'card'],
  ['popover-foreground', 'popover'],
  ['primary-foreground', 'primary'],
  ['secondary-foreground', 'secondary'],
  ['muted-foreground', 'muted'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'card'],
  ['accent-foreground', 'accent'],
  ['destructive', 'background'],
  ['destructive', 'card'],
  ['destructive', 'popover'],
  ['sidebar-foreground', 'sidebar'],
  ['sidebar-primary-foreground', 'sidebar-primary'],
  ['sidebar-accent-foreground', 'sidebar-accent'],
];

export type ThemeMode = 'light' | 'dark';

export interface ContrastIssue {
  readonly mode: ThemeMode;
  readonly text: ColorToken;
  readonly surface: ColorToken;
  readonly ratio: number;
  readonly min: number;
}

/** Channels as written, so an unchanged channel round-trips byte for byte. */
interface Oklch {
  readonly l: number;
  readonly c: number;
  readonly h: number;
  readonly alpha: number;
  readonly raw: { readonly c: string; readonly h: string; readonly alpha: string | undefined };
}

type Rgb = readonly [r: number, g: number, b: number];

const OKLCH = /^oklch\(\s*(\S+)\s+(\S+)\s+(\S+)\s*(?:\/\s*(\S+)\s*)?\)$/;

function channel(token: string, percentScale: number): number | undefined {
  if (token === 'none') return 0;
  const percent = token.endsWith('%');
  const n = Number(percent ? token.slice(0, -1) : token);
  if (!Number.isFinite(n)) return undefined;
  return percent ? (n / 100) * percentScale : n;
}

/** Parses `oklch(L C H)` or `oklch(L C H / A)`. Returns undefined for anything else. */
export function parseOklch(value: string): Oklch | undefined {
  const match = OKLCH.exec(value.trim());
  if (!match) return undefined;
  const [, lRaw, cRaw, hRaw, aRaw] = match;
  const l = channel(lRaw, 1);
  const c = channel(cRaw, 0.4);
  const h = hRaw.endsWith('deg') ? channel(hRaw.slice(0, -3), 1) : channel(hRaw, 1);
  const alpha = aRaw === undefined ? 1 : channel(aRaw, 1);
  if (l === undefined || c === undefined || h === undefined || alpha === undefined)
    return undefined;
  return { l, c, h, alpha, raw: { c: cRaw, h: hRaw, alpha: aRaw } };
}

function linearRgb({ l: L, c: C, h: H }: Oklch): Rgb {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clip = (v: number) => Math.min(1, Math.max(0, v));
  return [
    clip(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    clip(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    clip(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}

const encode = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const decode = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

/** Browsers composite in gamma-encoded sRGB, so blend there. */
function composite(top: Oklch, under: Rgb): Rgb {
  const rgb = linearRgb(top);
  if (top.alpha >= 1) return rgb;
  return rgb.map((v, i) =>
    decode(encode(v) * top.alpha + encode(under[i]) * (1 - top.alpha)),
  ) as unknown as Rgb;
}

const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

function ratio(x: number, y: number): number {
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

function parseOrThrow(value: string): Oklch {
  const parsed = parseOklch(value);
  if (!parsed) throw new Error(`not an oklch color: ${value}`);
  return parsed;
}

function opaqueRgb(surface: string): Rgb {
  const parsed = parseOrThrow(surface);
  if (parsed.alpha < 1) throw new Error(`surface must be opaque: ${surface}`);
  return linearRgb(parsed);
}

/** WCAG ratio of `foreground` on an opaque `surface`. A translucent foreground is composited first. */
export function contrastRatio(foreground: string, surface: string): number {
  const under = opaqueRgb(surface);
  return ratio(luminance(composite(parseOrThrow(foreground), under)), luminance(under));
}

const STEP = 1000;

/**
 * Returns `foreground` unchanged when it reaches `min` on every surface. Otherwise moves its
 * OKLCH lightness, darker or lighter, by the smallest 0.001 step count that passes, keeping hue
 * and alpha. Chroma drops only when no lightness passes at the current chroma.
 */
export function ensureContrast(
  foreground: string,
  surface: string | readonly string[],
  min: number,
): string {
  const unders = (typeof surface === 'string' ? [surface] : surface).map(opaqueRgb);
  return ensureOn(foreground, unders, min);
}

function ensureOn(foreground: string, unders: readonly Rgb[], min: number): string {
  const fg = parseOrThrow(foreground);
  const worst = (color: Oklch) =>
    Math.min(...unders.map((u) => ratio(luminance(composite(color, u)), luminance(u))));
  if (worst(fg) >= min) return foreground;

  const start = Math.round(fg.l * STEP);
  const at = (step: number, c: number): Oklch => ({ ...fg, l: step / STEP, c });
  for (let c = fg.c; c >= 0; c = Math.round((c - 1 / STEP) * STEP) / STEP) {
    if (worst(at(0, c)) < min && worst(at(STEP, c)) < min) continue;
    for (let k = 1; k <= STEP; k++) {
      // Equal distance on both sides: darker wins.
      for (const step of [start - k, start + k]) {
        if (step < 0 || step > STEP) continue;
        if (worst(at(step, c)) >= min) return format(fg, step / STEP, c === fg.c ? undefined : c);
      }
    }
  }
  return format(fg, worst(at(0, 0)) >= worst(at(STEP, 0)) ? 0 : 1, 0);
}

function format(fg: Oklch, l: number, c: number | undefined): string {
  const chroma = c === undefined ? fg.raw.c : String(Math.round(c * STEP) / STEP);
  const alpha = fg.raw.alpha === undefined ? '' : ` / ${fg.raw.alpha}`;
  return `oklch(${l} ${chroma} ${fg.raw.h}${alpha})`;
}

/** The opaque color a surface token shows: translucent surfaces sit on the page background. */
function surfaceColor(
  theme: Readonly<Record<ColorToken, string>>,
  mode: ThemeMode,
  token: ColorToken,
) {
  const page = parseOklch(theme.background);
  if (!page) return undefined;
  const canvas: Rgb = mode === 'light' ? [1, 1, 1] : [0, 0, 0];
  const pageRgb = composite(page, canvas);
  const own = token === 'background' ? page : parseOklch(theme[token]);
  if (!own) return undefined;
  return token === 'background' ? pageRgb : composite(own, pageRgb);
}

/**
 * Raises every text token in `theme` to `MIN_TEXT_CONTRAST` on all of its surfaces, except the
 * tokens in `fixed`. Text tokens are never surfaces, so the order of fixes does not matter.
 */
export function guardContrast(
  theme: Readonly<Record<ColorToken, string>>,
  mode: ThemeMode,
  fixed: ReadonlySet<ColorToken>,
): Record<ColorToken, string> {
  const result = { ...theme };
  const surfacesOf = new Map<ColorToken, ColorToken[]>();
  for (const [text, surface] of CONTRAST_PAIRS) {
    surfacesOf.set(text, [...(surfacesOf.get(text) ?? []), surface]);
  }
  for (const [text, surfaces] of surfacesOf) {
    if (fixed.has(text) || !parseOklch(theme[text])) continue;
    const unders = surfaces.map((s) => surfaceColor(theme, mode, s)).filter((u) => u !== undefined);
    if (unders.length > 0) result[text] = ensureOn(theme[text], unders, MIN_TEXT_CONTRAST);
  }
  return result;
}

/** Every pair below its minimum. Values that are not `oklch(...)` cannot be measured and are skipped. */
export function contrastIssues(compiled: CompiledTheme): ContrastIssue[] {
  const issues: ContrastIssue[] = [];
  for (const mode of ['light', 'dark'] as const) {
    const theme = compiled[mode];
    for (const [text, surface] of CONTRAST_PAIRS) {
      const under = surfaceColor(theme, mode, surface);
      const fg = parseOklch(theme[text]);
      if (!under || !fg) continue;
      const measured = ratio(luminance(composite(fg, under)), luminance(under));
      if (measured < MIN_TEXT_CONTRAST) {
        issues.push({ mode, text, surface, ratio: measured, min: MIN_TEXT_CONTRAST });
      }
    }
  }
  return issues;
}
