import { describe, expect, it } from 'vitest';
import { springParams, springPhysics, springPosition, springToCss } from './spring';

/** Evaluate a CSS `linear()` easing at progress p, the way a browser does. */
function evalLinear(easing: string, p: number): number {
  const parts = easing.slice('linear('.length, -1).split(', ');
  const stops = parts.map((s, i) => {
    const [v, pos] = s.split(' ');
    return [pos ? parseFloat(pos) / 100 : i === 0 ? 0 : 1, parseFloat(v!)] as const;
  });
  for (let i = 1; i < stops.length; i++) {
    const [t0, v0] = stops[i - 1]!;
    const [t1, v1] = stops[i]!;
    if (p <= t1) return v0 + ((v1 - v0) * (p - t0)) / (t1 - t0);
  }
  return 1;
}

const positions = (easing: string) =>
  easing.slice('linear('.length, -1).split(', ').slice(1, -1).map((s) => parseFloat(s.split(' ')[1]!));

describe('springPhysics', () => {
  it("matches Apple's Spring(duration: 0.5, bounce: 0.3)", () => {
    const { mass, stiffness, damping } = springPhysics({ duration: 0.5, bounce: 0.3 });
    expect(mass).toBe(1);
    expect(stiffness).toBeCloseTo(157.9, 1);
    expect(damping).toBeCloseTo(17.6, 1);
  });

  it("matches Apple's Spring(mass: 1, stiffness: 100, damping: 10) as duration 0.63, bounce 0.5", () => {
    const { w0, zeta } = springParams({ stiffness: 100, damping: 10 });
    expect((2 * Math.PI) / w0).toBeCloseTo(0.63, 2);
    expect(1 - zeta).toBeCloseTo(0.5, 5);
    expect(springToCss({ stiffness: 100, damping: 10 })).toEqual(
      springToCss({ duration: (2 * Math.PI) / 10, bounce: 0.5 }),
    );
  });
});

describe('springToCss', () => {
  it.each([
    ['Apple smooth', { duration: 0.5, bounce: 0 }, 0.001, 735],
    ['Apple snappy', { duration: 0.5, bounce: 0.15 }, 0.001, 697],
    ['Apple bouncy', { duration: 0.5, bounce: 0.3 }, 0.001, 819],
    ['Apple smooth, coarse rest', { duration: 0.5, bounce: 0 }, 0.005, 592],
    ['M3 standard default spatial', { stiffness: 700, damping: 2 * 0.9 * Math.sqrt(700) }, 0.001, 317],
  ] as const)('%s settles in the known time', (_, spring, rest, ms) => {
    expect(springToCss(spring, { rest }).durationMs).toBe(ms);
  });

  it.each([
    { duration: 0.3, bounce: 0.15 },
    { duration: 0.35, bounce: 0 },
    { duration: 0.45, bounce: 0.3 },
    { duration: 0.5, bounce: -0.4 },
    { stiffness: 800, damping: 2 * 0.6 * Math.sqrt(800) },
  ])('stays within tolerance of the physics for %o', (spring) => {
    const css = springToCss(spring, { rest: 0.005 });
    const { w0, zeta } = springParams(spring);
    const x = springPosition(w0, zeta);
    const T = css.durationMs / 1000;
    for (let i = 0; i <= 200; i++) {
      const p = i / 200;
      // The last stop is forced to exactly 1, a step no larger than the rest threshold.
      const expected = i === 200 ? 1 : x(p * T);
      expect(Math.abs(evalLinear(css.easing, p) - expected)).toBeLessThan(0.006);
    }
  });

  it('emits stops from 0 to 1 at strictly increasing positions', () => {
    for (const spring of [{ duration: 0.5, bounce: 0.3 }, { duration: 0.3, bounce: 0 }, { duration: 0.4, bounce: -0.5 }]) {
      const { easing, points } = springToCss(spring);
      expect(easing.startsWith('linear(0, ')).toBe(true);
      expect(easing.endsWith(', 1)')).toBe(true);
      const pos = positions(easing);
      expect(pos.length).toBe(points - 2);
      pos.forEach((p, i) => {
        expect(p).toBeGreaterThan(i === 0 ? 0 : pos[i - 1]!);
        expect(p).toBeLessThan(100);
      });
    }
  });

  it('overshoots only when the spring bounces', () => {
    const peak = (easing: string) => Math.max(...Array.from({ length: 501 }, (_, i) => evalLinear(easing, i / 500)));
    expect(peak(springToCss({ duration: 0.5, bounce: 0.3 }).easing)).toBeCloseTo(1.046, 3);
    expect(peak(springToCss({ duration: 0.5, bounce: 0 }).easing)).toBeLessThanOrEqual(1);
  });
});
