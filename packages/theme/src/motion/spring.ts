/**
 * Spring to CSS `linear()` easing plus a duration, computed at build time.
 * Duration and bounce follow Apple's SwiftUI model: w0 = 2pi / duration and
 * zeta = 1 - bounce for bounce >= 0, so Spring(0.5, 0.3) is stiffness 157.9, damping 17.6.
 */
export type SpringInput =
  | { readonly stiffness: number; readonly damping: number; readonly mass?: number }
  | { readonly duration: number; readonly bounce?: number };

export interface CssSpring {
  readonly easing: string;
  readonly durationMs: number;
  readonly points: number;
}

export interface SpringOptions {
  /** Distance from the target, as a fraction of travel, below which the spring counts as settled. */
  readonly rest?: number;
  /** Largest vertical error allowed when dropping stops. */
  readonly tol?: number;
  readonly samples?: number;
}

export function springParams(s: SpringInput): { w0: number; zeta: number } {
  if ('stiffness' in s) {
    const m = s.mass ?? 1;
    return { w0: Math.sqrt(s.stiffness / m), zeta: s.damping / (2 * Math.sqrt(s.stiffness * m)) };
  }
  const b = Math.max(-1, Math.min(0.99, s.bounce ?? 0));
  // A negative bounce maps to an overdamped ratio. Apple documents the range but not this formula.
  return { w0: (2 * Math.PI) / s.duration, zeta: b >= 0 ? 1 - b : 1 / (1 + b) };
}

export function springPhysics(s: SpringInput): { mass: number; stiffness: number; damping: number } {
  const mass = 'mass' in s && s.mass !== undefined ? s.mass : 1;
  const { w0, zeta } = springParams(s);
  return { mass, stiffness: w0 * w0 * mass, damping: 2 * zeta * w0 * mass };
}

/** Closed-form unit step response (0 to 1, starting at rest) of a damped harmonic oscillator. */
export function springPosition(w0: number, zeta: number): (t: number) => number {
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    return (t) => 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));
  }
  if (zeta === 1) return (t) => 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  const r = w0 * Math.sqrt(zeta * zeta - 1);
  const r1 = -zeta * w0 + r;
  const r2 = -zeta * w0 - r;
  return (t) => 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
}

/** Last time the curve is farther than `rest` from the target, scanning to a horizon. */
export function settleTime(x: (t: number) => number, rest: number, dt = 1 / 1000, horizon = 10): number {
  let last = 0;
  for (let i = 0; i * dt <= horizon; i++) {
    const t = i * dt;
    if (Math.abs(1 - x(t)) > rest) last = t;
  }
  return Math.max(last + dt, dt);
}

/** Ramer-Douglas-Peucker on vertical distance: keeps the curve within `tol` of the samples. */
function simplify(p: readonly (readonly [number, number])[], tol: number): (readonly [number, number])[] {
  if (p.length < 3) return [...p];
  const a = p[0]!;
  const b = p[p.length - 1]!;
  let iMax = 0;
  let dMax = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const [t, v] = p[i]!;
    const y = a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]);
    const d = Math.abs(v - y);
    if (d > dMax) {
      dMax = d;
      iMax = i;
    }
  }
  if (dMax <= tol) return [a, b];
  return [...simplify(p.slice(0, iMax + 1), tol).slice(0, -1), ...simplify(p.slice(iMax), tol)];
}

export function springToCss(s: SpringInput, opts: SpringOptions = {}): CssSpring {
  const { rest = 0.001, tol = 0.002, samples = 300 } = opts;
  const { w0, zeta } = springParams(s);
  const x = springPosition(w0, zeta);
  const T = settleTime(x, rest);
  const pts: [number, number][] = [];
  for (let i = 0; i <= samples; i++) pts.push([i / samples, i === samples ? 1 : x((i / samples) * T)]);
  const kept = simplify(pts, tol);
  const r = (n: number, d: number) => +n.toFixed(d);
  const stops = kept.map(([t, v], i) =>
    i === 0 ? '0' : i === kept.length - 1 ? '1' : `${r(v, 4)} ${r(t * 100, 2)}%`,
  );
  return { easing: `linear(${stops.join(', ')})`, durationMs: Math.round(T * 1000), points: kept.length };
}
