import { solveSpring } from '@ui-sdk/angular/gesture';

import { motionOf, styledElement } from '@/lib/motion-policy';

// A spring for code that writes a value on each frame: a drag that settles, a layout move, a count.
// The curve is `solveSpring` of ui-sdk, which is the curve motion.css compiles into `linear()`, so a
// script spring and a CSS one draw the same motion. Where CSS can run the motion, let CSS run it.

/** `spatial` moves things and may bounce. `morph` changes a size or a shape and never bounces. */
export type SpringRole = 'spatial' | 'morph';

export interface Spring {
  /** How long one swing would take without damping, in seconds. 0 jumps to the target. */
  readonly response: number;
  /** The damping ratio, above 0: 1 settles without a bounce, a lower value bounces. */
  readonly damping: number;
}

const JUMP: Spring = Object.freeze({ response: 0, damping: 1 });

// What motion.css writes at the default level, for a page that has no motion.css.
const DEFAULTS: Readonly<Record<SpringRole, Spring>> = {
  spatial: { response: 0.3, damping: 0.85 },
  morph: { response: 0.35, damping: 1 },
};

/**
 * The spring of a role at the motion level that applies to `el`, with the motion speed in it. Read
 * it when a motion starts. At speed 0, under reduced motion and on the server it jumps.
 */
export function springOf(el: Element, role: SpringRole = 'spatial'): Spring {
  const { mode, speed } = motionOf(el);
  if (mode !== 'full') return JUMP;
  const style = getComputedStyle(styledElement(el));
  const read = (name: keyof Spring) => {
    const value = parseFloat(style.getPropertyValue(`--motion-spring-${role}-${name}`));
    return value > 0 ? value : DEFAULTS[role][name];
  };
  return { response: read('response') * speed, damping: read('damping') };
}

export interface SpringOptions {
  readonly from: number;
  readonly to: number;
  /** The speed it starts with, in units per millisecond, as `createVelocityTracker` gives it. */
  readonly velocity?: number;
  readonly spring: Spring;
  /** Called on each frame, and with exactly the target at the end. */
  onUpdate(value: number): void;
  /** Called after the last `onUpdate`, each time the value comes to rest. `stop()` does not call it. */
  onRest?(): void;
}

export interface SpringAnimation {
  /** Hold the value where it is. `value()` and `velocity()` keep what they had, and `retarget()` goes on from there. */
  stop(): void;
  /** Go to another target from the current value, at the current speed. */
  retarget(to: number): void;
  /** The value of the last `onUpdate`. */
  value(): number;
  /** In units per millisecond. 0 at rest. */
  velocity(): number;
}

/** The fraction of the travel that counts as settled: `springRest` of the motion tokens. */
const REST = 0.005;
/** How many points of the next swing are checked before the value may rest. */
const AHEAD = 16;

/**
 * Move a number to a target on `requestAnimationFrame`. A spring that jumps, and a place with no
 * `requestAnimationFrame`, call `onUpdate(to)` and `onRest()` before this returns, so do not use the
 * returned handle inside them without a check.
 *
 * Stop it when the element goes away. In an app with zone.js, start it outside the Angular zone.
 */
export function animateSpring({ from, to, velocity = 0, spring, onUpdate, onRest }: SpringOptions): SpringAnimation {
  const period = spring.response * 1000;
  let value = from;
  let speed = velocity;
  let target = to;
  let solver: ReturnType<typeof solveSpring>;
  let rest = 0;
  /** The time of the value now, and the time the current solver started. */
  let clock = 0;
  let began = 0;
  let running = false;
  let frame = 0;
  /** Counts the starts and stops, so a callback that calls one of them ends the old run. */
  let run = 0;

  // It may pass the target at speed, so it rests only when the swing ahead stays within reach too.
  const settled = (t: number) => {
    for (let i = 0; i <= AHEAD; i++) {
      if (Math.abs(solver.position(t + (i * period) / AHEAD)) > rest) return false;
    }
    return true;
  };

  const stop = () => {
    run++;
    if (running) cancelAnimationFrame(frame);
    running = false;
  };

  const finish = () => {
    stop();
    value = target;
    speed = 0;
    const id = run;
    onUpdate(value);
    if (id === run) onRest?.();
  };

  const tick = (now: number) => {
    // A frame may carry a time from before the call that started the spring.
    if (now < began) began = now;
    clock = now;
    const t = now - began;
    if (settled(t)) return finish();
    value = target + solver.position(t);
    speed = solver.velocity(t);
    frame = requestAnimationFrame(tick);
    onUpdate(value);
  };

  const start = () => {
    if (!(period > 0) || typeof requestAnimationFrame !== 'function') return finish();
    const distance = value - target;
    solver = solveSpring(spring.response, spring.damping, distance, speed);
    // A flick from the target itself has no distance, so its speed says how far it will go.
    rest = REST * Math.max(Math.abs(distance), (Math.abs(speed) * period) / (2 * Math.PI));
    if (!running) clock = performance.now();
    began = clock;
    if (settled(0)) return finish();
    run++;
    if (!running) frame = requestAnimationFrame(tick);
    running = true;
  };

  start();
  return {
    stop,
    retarget: (next) => {
      if (running && next === target) return;
      target = next;
      start();
    },
    value: () => value,
    velocity: () => speed,
  };
}

export interface SampledSpring {
  /** The value at each step, `from` first and exactly `to` last, with the same time between them. */
  readonly values: readonly number[];
  /** In milliseconds. 0 for a spring that jumps. */
  readonly duration: number;
  /** The value `t` milliseconds in, and its speed in units per millisecond. Past the end, `to` at rest. */
  at(t: number): { readonly value: number; readonly velocity: number };
}

/** The milliseconds between two values of a sampled spring. */
const STEP = 1000 / 60;
/** Ends a spring that a custom damping near 0 would keep swinging. */
const MAX_STEPS = 600;

/**
 * A spring as keyframes for a Web Animation, where `animateSpring` will not do: ui-sdk keeps a popup
 * that closes in the page until its animations end, and knows of no script that writes a style on
 * each frame. To turn a motion around halfway, read `at(animation.currentTime)` and sample the way
 * back from that value at that speed.
 */
export function sampleSpring({ from, to, velocity = 0, spring }: Pick<SpringOptions, 'from' | 'to' | 'velocity' | 'spring'>): SampledSpring {
  const period = spring.response * 1000;
  if (!(period > 0)) return { values: [from, to], duration: 0, at: () => ({ value: to, velocity: 0 }) };
  const solver = solveSpring(spring.response, spring.damping, from - to, velocity);
  const rest = REST * Math.max(Math.abs(from - to), (Math.abs(velocity) * period) / (2 * Math.PI));
  let moving = 0;
  // It may pass the target at speed, so it rests only when the next swing stays within reach too.
  for (let i = 0; i <= moving + period / STEP && i < MAX_STEPS; i++) {
    if (Math.abs(solver.position(i * STEP)) > rest) moving = i;
  }
  const duration = (moving + 1) * STEP;
  // What is left of the way at the end is a few pixels of a long one, so it is spread over the whole
  // motion and not jumped on the last frame.
  const left = solver.position(duration);
  const at = (t: number) =>
    t >= duration
      ? { value: to, velocity: 0 }
      : { value: to + solver.position(t) - (left * t) / duration, velocity: solver.velocity(t) - left / duration };
  return { values: [...Array.from({ length: moving + 1 }, (_, i) => at(i * STEP).value), to], duration, at };
}
