// Color math for the text-contrast check, written apart from packages/theme/src/theme/contrast.ts
// so the two can be compared. check.ts fails when they disagree.

/** OKLab with alpha. */
export interface Lab {
  readonly L: number;
  readonly a: number;
  readonly b: number;
  readonly alpha: number;
}

/** Gamma-encoded sRGB in 0..1, opaque. */
export type Rgb = readonly [number, number, number];

const OKLCH = /^oklch\(\s*(\S+)\s+(\S+)\s+(\S+)\s*(?:\/\s*(\S+)\s*)?\)$/;

function channel(token: string, percentScale: number): number {
  if (token === 'none') return 0;
  const percent = token.endsWith('%');
  const n = Number(percent ? token.slice(0, -1) : token);
  if (!Number.isFinite(n)) throw new Error(`not a number: ${token}`);
  return percent ? (n / 100) * percentScale : n;
}

export function parseOklch(value: string): Lab {
  const match = OKLCH.exec(value.trim());
  if (!match) throw new Error(`not an oklch() color: ${value}`);
  const L = channel(match[1]!, 1);
  const C = channel(match[2]!, 0.4);
  const H = channel(match[3]!.replace(/deg$/, ''), 1);
  const alpha = match[4] === undefined ? 1 : channel(match[4], 1);
  const rad = (H * Math.PI) / 180;
  return { L, a: C * Math.cos(rad), b: C * Math.sin(rad), alpha };
}

export const BLACK: Lab = { L: 0, a: 0, b: 0, alpha: 1 };
export const WHITE: Lab = { L: 1, a: 0, b: 0, alpha: 1 };

/** Tailwind's `/N` modifier: `color-mix(in oklab, <color> N%, transparent)`. */
export function withAlpha(color: Lab, factor: number): Lab {
  return { ...color, alpha: color.alpha * factor };
}

/** `color-mix(in oklab, x, y <shareOfY>)`, on premultiplied channels as CSS does. */
export function mixOklab(x: Lab, y: Lab, shareOfY: number): Lab {
  const wx = x.alpha * (1 - shareOfY);
  const wy = y.alpha * shareOfY;
  const alpha = wx + wy;
  if (alpha === 0) return { L: 0, a: 0, b: 0, alpha: 0 };
  return {
    L: (x.L * wx + y.L * wy) / alpha,
    a: (x.a * wx + y.a * wy) / alpha,
    b: (x.b * wx + y.b * wy) / alpha,
    alpha,
  };
}

/** A hue is powerless below this chroma, and then takes the other color's hue. */
const POWERLESS_CHROMA = 1e-4;

/** `color-mix(in oklch, x, y <shareOfY>)`: lightness and chroma mix, hue takes the shorter arc. */
export function mixOklch(x: Lab, y: Lab, shareOfY: number): Lab {
  const wx = x.alpha * (1 - shareOfY);
  const wy = y.alpha * shareOfY;
  const alpha = wx + wy;
  if (alpha === 0) return { L: 0, a: 0, b: 0, alpha: 0 };
  const cx = Math.hypot(x.a, x.b);
  const cy = Math.hypot(y.a, y.b);
  let hx = cx < POWERLESS_CHROMA ? undefined : (Math.atan2(x.b, x.a) * 180) / Math.PI;
  let hy = cy < POWERLESS_CHROMA ? undefined : (Math.atan2(y.b, y.a) * 180) / Math.PI;
  hx ??= hy ?? 0;
  hy ??= hx;
  if (hy - hx > 180) hx += 360;
  else if (hy - hx < -180) hy += 360;
  const h = ((hx * (1 - shareOfY) + hy * shareOfY) * Math.PI) / 180;
  const c = (cx * wx + cy * wy) / alpha;
  return { L: (x.L * wx + y.L * wy) / alpha, a: c * Math.cos(h), b: c * Math.sin(h), alpha };
}

const encode = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const decode = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const clip = (v: number) => Math.min(1, Math.max(0, v));

/** The sRGB color a screen shows for `color`, ignoring its alpha. Out-of-gamut channels clip. */
export function toRgb({ L, a, b }: Lab): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    encode(clip(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)),
    encode(clip(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)),
    encode(clip(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)),
  ];
}

/** Source-over compositing in gamma-encoded sRGB, which is how browsers blend layers. */
export function over(top: Lab, under: Rgb): Rgb {
  const alpha = clip(top.alpha);
  if (alpha === 0) return under;
  const rgb = toRgb(top);
  if (alpha === 1) return rgb;
  return [0, 1, 2].map((i) => rgb[i]! * alpha + under[i]! * (1 - alpha)) as unknown as Rgb;
}

export function luminance([r, g, b]: Rgb): number {
  return 0.2126 * decode(r) + 0.7152 * decode(g) + 0.0722 * decode(b);
}

/** WCAG 2 contrast ratio of two opaque colors. */
export function contrast(x: Rgb, y: Rgb): number {
  const lx = luminance(x);
  const ly = luminance(y);
  return (Math.max(lx, ly) + 0.05) / (Math.min(lx, ly) + 0.05);
}
