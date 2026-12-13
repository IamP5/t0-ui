import { springParams } from './spring';

export type CubicBezier = readonly [x1: number, y1: number, x2: number, y2: number];

/** A spring in Apple's designer terms: perceptual duration in seconds and bounce from -1 to 1. */
export interface SpringSpec {
  readonly duration: number;
  readonly bounce: number;
}

export type DurationName = 'instant' | 'fast' | 'moderate' | 'slow' | 'slower';
export type EasingName = 'standard' | 'decelerate' | 'accelerate' | 'inOut' | 'linear';
export type SpringName = 'snappy' | 'smooth' | 'bouncy';

/** How a role is timed: a generated spring, or a duration token with an easing token. */
export type Timing =
  | { readonly kind: 'spring'; readonly spring: SpringName }
  | { readonly kind: 'tween'; readonly duration: DurationName; readonly easing: EasingName };

/** Roles that do not change with the motion level. `spatial` and `morph` are set by the level. */
export type RoleName = 'effects' | 'exit' | 'collapse' | 'press';

export interface MotionTokens {
  /** Milliseconds. */
  readonly duration: Readonly<Record<DurationName, number>>;
  readonly easing: Readonly<Record<EasingName, CubicBezier>>;
  readonly spring: Readonly<Record<SpringName, SpringSpec>>;
  /** Fraction of travel at which a spring counts as settled. Sets each spring's real duration. */
  readonly springRest: number;
  /** Pixels. */
  readonly distance: Readonly<Record<'sm' | 'md' | 'lg' | 'xl', number>>;
  /** `from` is where a zoom starts, `press` is the pressed scale, `pop` is where a pop starts. */
  readonly scale: Readonly<{ from: number; press: number; pop: number }>;
  /** Pixels. */
  readonly blur: Readonly<Record<'sm' | 'md', number>>;
  /** Milliseconds between siblings, and the most a stagger may add. */
  readonly stagger: Readonly<{ step: number; max: number }>;
  /** An exit lasts at most this fraction of its enter, and never longer than the exit role. */
  readonly exitRatio: number;
  /** The fraction of its distance a slide covers on the way out. A slide with a fixed or paired direction covers all of it. */
  readonly exitTravel: number;
  /** Milliseconds a control is held before it acts. */
  readonly hold: number;
  /** Milliseconds of one round of a loop. */
  readonly loop: number;
  readonly role: Readonly<Record<RoleName, Timing>>;
}

export const defaultMotionTokens: MotionTokens = {
  duration: { instant: 100, fast: 150, moderate: 200, slow: 300, slower: 450 },
  easing: {
    standard: [0.2, 0, 0, 1],
    decelerate: [0.05, 0.7, 0.1, 1],
    accelerate: [0.3, 0, 1, 1],
    inOut: [0.65, 0, 0.35, 1],
    linear: [0, 0, 1, 1],
  },
  spring: {
    snappy: { duration: 0.3, bounce: 0.15 },
    smooth: { duration: 0.35, bounce: 0 },
    bouncy: { duration: 0.45, bounce: 0.3 },
  },
  springRest: 0.005,
  distance: { sm: 4, md: 8, lg: 16, xl: 32 },
  scale: { from: 0.96, press: 0.97, pop: 0.8 },
  blur: { sm: 2, md: 4 },
  stagger: { step: 30, max: 300 },
  exitRatio: 0.75,
  exitTravel: 0.5,
  hold: 800,
  loop: 1500,
  role: {
    effects: { kind: 'tween', duration: 'fast', easing: 'standard' },
    exit: { kind: 'tween', duration: 'fast', easing: 'accelerate' },
    collapse: { kind: 'tween', duration: 'moderate', easing: 'standard' },
    press: { kind: 'tween', duration: 'instant', easing: 'standard' },
  },
};

export type MotionLevel = 'none' | 'subtle' | 'default' | 'expressive';

export interface MotionLevelSpec {
  /** Multiplies every duration. 0 is instant. */
  readonly speed: number;
  /** Multiplies every distance, scale change and blur. */
  readonly intensity: number;
  /** Timing for movement: enters, slides, indicators, press release. */
  readonly spatial: Timing;
  /** Timing for size and shape. Its spring has no bounce at any level: a box that overshoots its size shows what is behind it. */
  readonly morph: Timing;
}

export const motionLevels: Readonly<Record<MotionLevel, MotionLevelSpec>> = {
  none: {
    speed: 0,
    intensity: 0,
    spatial: { kind: 'tween', duration: 'fast', easing: 'standard' },
    morph: { kind: 'tween', duration: 'fast', easing: 'standard' },
  },
  subtle: {
    speed: 0.8,
    intensity: 0.5,
    spatial: { kind: 'tween', duration: 'moderate', easing: 'standard' },
    morph: { kind: 'tween', duration: 'moderate', easing: 'standard' },
  },
  default: {
    speed: 1,
    intensity: 1,
    spatial: { kind: 'spring', spring: 'snappy' },
    morph: { kind: 'spring', spring: 'smooth' },
  },
  expressive: {
    speed: 1.1,
    intensity: 1.5,
    spatial: { kind: 'spring', spring: 'bouncy' },
    morph: { kind: 'spring', spring: 'smooth' },
  },
};

export type MotionVar = `--motion-${string}`;

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

export const durationVar = (name: DurationName): MotionVar => `--motion-duration-${name}`;
export const easingVar = (name: EasingName): MotionVar => `--motion-ease-${kebab(name)}`;
export const springEasingVar = (name: SpringName): MotionVar => `--motion-ease-spring-${name}`;
export const springDurationVar = (name: SpringName): MotionVar => `--motion-duration-spring-${name}`;

/** The duration and easing a timing resolves to, as references to token variables. */
export function timingVars(t: Timing): { duration: string; easing: string } {
  return t.kind === 'spring'
    ? { duration: `var(${springDurationVar(t.spring)})`, easing: `var(${springEasingVar(t.spring)})` }
    : { duration: `var(${durationVar(t.duration)})`, easing: `var(${easingVar(t.easing)})` };
}

/**
 * The spring a timing stands for, as the two numbers a spring solver in JavaScript takes: the
 * period of one undamped swing in seconds, and the damping ratio. A tween stands for a spring of
 * its duration that does not overshoot.
 */
export function timingSpring(t: Timing, tokens: MotionTokens = defaultMotionTokens): { response: number; damping: number } {
  if (t.kind === 'tween') return { response: tokens.duration[t.duration] / 1000, damping: 1 };
  const { duration, bounce } = tokens.spring[t.spring];
  return { response: duration, damping: +springParams({ duration, bounce }).zeta.toFixed(4) };
}

/** The variables a level sets. A theme preset can spread these into its own selector. */
export function motionLevelVars(
  level: MotionLevel,
  levels: Readonly<Record<MotionLevel, MotionLevelSpec>> = motionLevels,
  tokens: MotionTokens = defaultMotionTokens,
): Record<MotionVar, string> {
  const spec = levels[level];
  const role = (name: 'spatial' | 'morph'): Record<MotionVar, string> => {
    const { duration, easing } = timingVars(spec[name]);
    const { response, damping } = timingSpring(spec[name], tokens);
    return {
      [`--motion-duration-${name}`]: duration,
      [`--motion-ease-${name}`]: easing,
      [`--motion-spring-${name}-response`]: String(response),
      [`--motion-spring-${name}-damping`]: String(damping),
    };
  };
  return {
    '--motion-speed': String(spec.speed),
    '--motion-intensity': String(spec.intensity),
    ...role('spatial'),
    ...role('morph'),
  };
}
