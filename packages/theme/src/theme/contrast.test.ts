import { describe, expect, it } from 'vitest';

import { contrastRatio, ensureContrast, parseOklch } from './contrast';

describe('contrastRatio', () => {
  it('reads black on white as 21:1', () => {
    expect(contrastRatio('oklch(0 0 0)', 'oklch(1 0 0)')).toBeCloseTo(21, 1);
  });

  it('matches WCAG for sRGB red on black', () => {
    // #ff0000 has relative luminance 0.2126.
    expect(contrastRatio('oklch(0.627955 0.257683 29.2339)', 'oklch(0 0 0)')).toBeCloseTo(
      (0.2126 + 0.05) / 0.05,
      2,
    );
  });

  it('composites a translucent foreground over the surface', () => {
    expect(contrastRatio('oklch(1 0 0 / 0%)', 'oklch(0 0 0)')).toBeCloseTo(1, 5);
    expect(contrastRatio('oklch(1 0 0 / 100%)', 'oklch(0 0 0)')).toBeCloseTo(21, 1);
    const half = contrastRatio('oklch(1 0 0 / 0.5)', 'oklch(0 0 0)');
    expect(half).toBeGreaterThan(1);
    expect(half).toBeLessThan(21);
  });
});

describe('parseOklch', () => {
  it('reads alpha, percentages and none', () => {
    expect(parseOklch('oklch(1 0 0 / 10%)')).toMatchObject({ l: 1, c: 0, h: 0, alpha: 0.1 });
    expect(parseOklch('oklch(50% none none)')).toMatchObject({ l: 0.5, c: 0, h: 0, alpha: 1 });
    expect(parseOklch('#fff')).toBeUndefined();
  });
});

describe('ensureContrast', () => {
  it('returns a passing color byte for byte', () => {
    const color = 'oklch(0.1450 0 0)';
    expect(ensureContrast(color, 'oklch(1 0 0)', 4.5)).toBe(color);
  });

  it('changes only lightness, by the smallest passing step', () => {
    const fg = 'oklch(0.58 0.031 107.3)';
    const surface = 'oklch(0.966 0.005 106.5)';
    const fixed = ensureContrast(fg, surface, 4.5);
    const before = parseOklch(fg)!;
    const after = parseOklch(fixed)!;
    expect(fixed).toMatch(/^oklch\(\S+ 0\.031 107\.3\)$/);
    expect(after.l).toBeLessThan(before.l);
    expect(contrastRatio(fixed, surface)).toBeGreaterThanOrEqual(4.5);
    const oneStepBack = `oklch(${Math.round(after.l * 1000 + 1) / 1000} 0.031 107.3)`;
    expect(contrastRatio(oneStepBack, surface)).toBeLessThan(4.5);
  });

  it('flips to the other side when that is the only way to pass', () => {
    const fixed = ensureContrast('oklch(0.987 0.026 102.212)', 'oklch(0.852 0.199 91.936)', 4.5);
    expect(parseOklch(fixed)!.l).toBeLessThan(0.852);
    expect(contrastRatio(fixed, 'oklch(0.852 0.199 91.936)')).toBeGreaterThanOrEqual(4.5);
  });

  it('satisfies every surface it is given', () => {
    const surfaces = ['oklch(1 0 0)', 'oklch(0.9 0.02 250)'];
    const fixed = ensureContrast('oklch(0.6 0.05 250)', surfaces, 4.5);
    for (const surface of surfaces) {
      expect(contrastRatio(fixed, surface)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('is deterministic', () => {
    const run = () => ensureContrast('oklch(0.6 0.2 30)', 'oklch(0.55 0.1 200)', 4.5);
    expect(run()).toBe(run());
  });
});
