import { solveSpring } from '@ui-sdk/core/gesture';
import { describe, expect, it } from 'vitest';
import {
  compileMotion,
  defaultMotionTokens,
  motionLevelVars,
  motionLevels,
  springParams,
  springPosition,
  timingSpring,
  type MotionLevel,
} from './index';

const levels = Object.keys(motionLevels) as MotionLevel[];
const css = compileMotion();

/** What a variable of `:root` holds, following references to other variables. */
function rootValue(name: string): string {
  const value = css.match(new RegExp(`${name}: ([^;]+);`))![1]!;
  const [, reference] = value.match(/^var\((--[\w-]+)\)$/) ?? [];
  return reference ? rootValue(reference) : value;
}

describe('the morph role', () => {
  it.each(levels)('never goes past its target at the level %s', (level) => {
    const easing = rootValue(motionLevelVars(level)['--motion-ease-morph'].match(/--[\w-]+/)![0]);
    if (easing.startsWith('linear(')) {
      const stops = easing.slice('linear('.length, -1).split(', ').map((stop) => Number(stop.split(' ')[0]));
      expect(stops.length).toBeGreaterThan(4);
      expect(Math.max(...stops)).toBeLessThanOrEqual(1);
    } else {
      const [, y1, , y2] = easing.match(/[\d.]+/g)!.map(Number);
      expect(Math.max(y1!, y2!)).toBeLessThanOrEqual(1);
    }
  });

  it('is a spring without bounce at default and expressive, and a moderate tween at subtle', () => {
    for (const level of ['default', 'expressive'] as const) {
      const { morph } = motionLevels[level];
      expect(morph.kind).toBe('spring');
      expect(morph.kind === 'spring' && defaultMotionTokens.spring[morph.spring].bounce).toBe(0);
    }
    expect(motionLevels.subtle.morph).toEqual({ kind: 'tween', duration: 'moderate', easing: 'standard' });
  });

  it('is there as a Tailwind duration and ease', () => {
    expect(css).toContain('--ease-motion-morph: var(--motion-ease-morph);');
    expect(css).toContain('--transition-duration-motion-morph: calc(var(--motion-duration-morph) * var(--motion-speed));');
  });
});

describe('the springs a level gives to JavaScript', () => {
  const numbers = (level: MotionLevel) =>
    Object.entries(motionLevelVars(level)).filter(([name]) => name.startsWith('--motion-spring-')).map(([, value]) => Number(value));

  it.each([
    ['none', [0.15, 1, 0.15, 1]],
    ['subtle', [0.2, 1, 0.2, 1]],
    ['default', [0.3, 0.85, 0.35, 1]],
    ['expressive', [0.45, 0.7, 0.35, 1]],
  ] as const)('are numbers at the level %s', (level, expected) => {
    expect(numbers(level)).toEqual(expected);
  });

  it('follow the tokens the stylesheet is compiled with', () => {
    const tokens = { ...defaultMotionTokens, spring: { ...defaultMotionTokens.spring, snappy: { duration: 0.5, bounce: 0.2 } } };
    expect(compileMotion(tokens)).toContain('--motion-spring-spatial-response: 0.5;');
    expect(compileMotion(tokens)).toContain('--motion-spring-spatial-damping: 0.8;');
  });

  // solveSpring measures what is left of the way in milliseconds, springPosition the part that is done in seconds.
  it('move with the spring solver of ui-sdk as the CSS spring does', () => {
    for (const spring of ['snappy', 'smooth', 'bouncy'] as const) {
      const { response, damping } = timingSpring({ kind: 'spring', spring });
      const { w0, zeta } = springParams(defaultMotionTokens.spring[spring]);
      const [ours, theirs] = [springPosition(w0, zeta), solveSpring(response, damping, 1, 0)];
      for (let t = 0; t <= 600; t += 20) expect(1 - theirs.position(t)).toBeCloseTo(ours(t / 1000), 3);
    }
  });
});

describe('tokens of the new utilities', () => {
  it.each([
    ['--motion-distance-xl', '32px'],
    ['--motion-exit-travel', '0.5'],
    ['--motion-hold-duration', '800ms'],
    ['--motion-loop-duration', '1500ms'],
    ['--motion-scale-pop', '0.8'],
  ])('writes %s on the root', (name, value) => expect(rootValue(name)).toBe(value));

  it.each([
    { exitTravel: 1.5 },
    { hold: 0 },
    { loop: Number.NaN },
    { scale: { ...defaultMotionTokens.scale, pop: 0 } },
  ])('rejects %j', (tokens) => expect(() => compileMotion({ ...defaultMotionTokens, ...tokens })).toThrow(RangeError));
});
