import type { ThemeOverrides } from './compile';
import { MIN_TEXT_CONTRAST, contrastRatio, ensureContrast, parseOklch } from './contrast';

const LIGHT_TEXT = 'oklch(0.985 0 0)';
const DARK_TEXT = 'oklch(0.145 0 0)';

/** Reads `oklch(L C H)` or `L C H` as an opaque `oklch(L C H)`. Null for anything that is not OKLCH. */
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

/** What a custom primary changes in a theme. A preset code does not hold one, so it travels beside the code. */
export function primaryOverrides(primary: string | null): ThemeOverrides {
  if (primary === null) return {};
  const foreground = readableOn(primary);
  const colors = {
    primary,
    'primary-foreground': foreground,
    ring: primary,
    'sidebar-primary': primary,
    'sidebar-primary-foreground': foreground,
  };
  return { light: colors, dark: colors };
}
