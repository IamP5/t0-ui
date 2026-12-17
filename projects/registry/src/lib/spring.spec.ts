import {
  defaultMotionTokens,
  motionLevelVars,
  springPosition,
  springToCss,
  timingSpring,
  type MotionLevel,
  type SpringName,
} from '@t0/theme';

import { animateSpring, sampleSpring, springOf, type Spring, type SpringOptions } from './spring';

const root = document.documentElement;
const SNAPPY: Spring = { response: 0.3, damping: 0.85 };
const BOUNCY: Spring = { response: 0.45, damping: 0.7 };
const SMOOTH: Spring = { response: 0.35, damping: 1 };

/** An element at a level, with the variables motion.css writes for it. */
function at(level: MotionLevel | null, extra = ''): Element {
  const vars = level ? Object.entries(motionLevelVars(level)).map(([name, value]) => `${name}: ${value}`) : [];
  document.body.innerHTML = '<div><p></p></div>';
  document.querySelector('div')!.setAttribute('style', [...vars, extra].join('; '));
  return document.querySelector('p')!;
}

/** Frames that run when the test says so, at the times it says. */
let now: number;
let frames: Map<number, FrameRequestCallback>;

function frame(ms: number) {
  now += ms;
  const due = [...frames.values()];
  frames.clear();
  due.forEach((callback) => callback(now));
}

beforeEach(() => {
  now = 5000;
  frames = new Map();
  let id = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.set(++id, callback);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (handle: number) => frames.delete(handle));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  root.removeAttribute('style');
  document.body.replaceChildren();
});

function play(options: Partial<SpringOptions> = {}) {
  const seen: number[] = [];
  const onRest = vi.fn();
  const spring = animateSpring({ from: 0, to: 100, spring: SNAPPY, onRest, ...options, onUpdate: (v) => void seen.push(v) });
  return { spring, seen, onRest };
}

/** Run to the end and give the time it took. */
function finish(step = 1, limit = 10_000): number {
  const start = now;
  while (frames.size && now - start < limit) frame(step);
  return now - start;
}

describe('springOf', () => {
  it.each([
    ['subtle', 'spatial', 0.2 * 0.8, 1],
    ['subtle', 'morph', 0.2 * 0.8, 1],
    ['default', 'spatial', 0.3, 0.85],
    ['default', 'morph', 0.35, 1],
    ['expressive', 'spatial', 0.45 * 1.1, 0.7],
    ['expressive', 'morph', 0.35 * 1.1, 1],
  ] as const)('reads level %s, role %s, with the speed in the response', (level, role, response, damping) => {
    const spring = springOf(at(level), role);
    expect(spring.response).toBeCloseTo(response, 10);
    expect(spring.damping).toBe(damping);
  });

  it('is spatial when no role is named', () => {
    const element = at('expressive');
    expect(springOf(element)).toEqual(springOf(element, 'spatial'));
  });

  it.each(['spatial', 'morph'] as const)('has the default level of the tokens for %s where nothing is set', (role) => {
    const { spatial, morph } = { spatial: { kind: 'spring', spring: 'snappy' }, morph: { kind: 'spring', spring: 'smooth' } } as const;
    expect(springOf(at(null), role)).toEqual(timingSpring({ spatial, morph }[role]));
  });

  it.each([
    ['level none', 'none', ''],
    ['speed 0', 'expressive', '--motion-speed: 0'],
    ['reduced motion', 'expressive', '--motion-movement: 0'],
  ] as const)('jumps at %s, in both roles', (_, level, extra) => {
    const element = at(level, extra);
    for (const role of ['spatial', 'morph'] as const) {
      const { seen, onRest } = play({ spring: springOf(element, role) });
      expect(seen).toEqual([100]);
      expect(onRest).toHaveBeenCalledTimes(1);
      expect(frames.size).toBe(0);
    }
  });

  it('reads the root for an element outside the document', () => {
    for (const [name, value] of Object.entries(motionLevelVars('expressive'))) root.style.setProperty(name, value);
    expect(springOf(document.createElement('p')).damping).toBe(0.7);
  });

  it('reads the parent of a comment, which is what the host of a directive on an <ng-container> is', () => {
    const comment = at('expressive').appendChild(document.createComment('ng-container')) as unknown as Element;
    expect(springOf(comment).damping).toBe(0.7);
  });

  it('jumps in a document with no window, as on a server', () => {
    const element = new DOMParser().parseFromString('<p></p>', 'text/html').querySelector('p')!;
    expect(springOf(element).response).toBe(0);
  });
});

describe('animateSpring', () => {
  it.each(['snappy', 'smooth', 'bouncy'] as const)('settles as long as --motion-duration-spring-%s', (name: SpringName) => {
    const css = springToCss(defaultMotionTokens.spring[name], { rest: defaultMotionTokens.springRest }).durationMs;
    const { onRest } = play({ spring: timingSpring({ kind: 'spring', spring: name }) });
    const took = finish();
    expect(onRest).toHaveBeenCalledTimes(1);
    expect(Math.abs(took - css) / css).toBeLessThan(0.05);
  });

  it.each([SNAPPY, BOUNCY, SMOOTH, { response: 0.4, damping: 1.5 }])('draws the curve of the theme for %o', (spring) => {
    const curve = springPosition((2 * Math.PI) / spring.response, spring.damping);
    const { seen } = play({ from: 20, to: -180, spring });
    for (let i = 1; i <= 15; i++) {
      frame(16);
      expect(seen.at(-1)).toBeCloseTo(20 - 200 * curve((i * 16) / 1000), 6);
    }
  });

  it.each(['subtle', 'default', 'expressive'] as const)('never overshoots with the morph spring of level %s', (level) => {
    const { seen } = play({ spring: springOf(at(level), 'morph') });
    finish();
    expect(Math.max(...seen)).toBe(100);
    expect(seen.every((value, i) => i === 0 || value >= seen[i - 1]!)).toBe(true);
  });

  it('passes the target with a spring that bounces, and still ends on it', () => {
    const { seen } = play({ spring: BOUNCY });
    finish();
    expect(Math.max(...seen)).toBeGreaterThan(104);
    expect(seen.at(-1)).toBe(100);
  });

  it('rests only once no later value is farther from the target than 0.005 of the travel', () => {
    for (const damping of [0.2, 0.4, 0.6, 0.85, 1, 1.5]) {
      const spring = { response: 0.45, damping };
      const curve = springPosition((2 * Math.PI) / spring.response, damping);
      play({ spring });
      const took = finish() / 1000;
      const later = Array.from({ length: 4000 }, (_, i) => Math.abs(1 - curve(took + i / 1000)));
      expect(Math.max(...later), `damping ${damping}`).toBeLessThan(0.0051);
    }
  });

  it('starts at the given speed, in units per millisecond', () => {
    const { seen } = play({ velocity: 2 });
    frame(0.01);
    expect(seen.at(-1)).toBeCloseTo(0.02, 3);
  });

  it('springs back from a flick that starts on the target', () => {
    const { seen, onRest } = play({ from: 0, to: 0, velocity: 1 });
    expect(onRest).not.toHaveBeenCalled();
    finish(16);
    expect(Math.max(...seen)).toBeGreaterThan(5);
    expect(seen.at(-1)).toBe(0);
    expect(onRest).toHaveBeenCalledTimes(1);
  });

  it('is done at once when it has nowhere to go', () => {
    const { seen, onRest } = play({ from: 100 });
    expect(seen).toEqual([100]);
    expect(onRest).toHaveBeenCalledTimes(1);
  });

  it('ends on the target when a hidden tab skipped its frames', () => {
    const { seen } = play();
    frame(16);
    frame(60_000);
    expect(seen.at(-1)).toBe(100);
    expect(frames.size).toBe(0);
  });

  it('copes with a first frame whose time is before the start', () => {
    const { seen } = play();
    frame(-4);
    expect(seen).toEqual([0]);
    frame(16);
    expect(seen.at(-1)).toBeGreaterThan(0);
  });

  describe('retarget', () => {
    it('keeps the value and the speed, and turns round without a jump', () => {
      const { spring, seen, onRest } = play();
      for (let i = 0; i < 5; i++) frame(16);
      const value = spring.value();
      const velocity = spring.velocity();
      expect(velocity).toBeGreaterThan(0.3);
      spring.retarget(0);
      expect(spring.value()).toBe(value);
      expect(spring.velocity()).toBe(velocity);
      expect(frames.size).toBe(1);
      frame(0.01);
      expect(spring.velocity()).toBeCloseTo(velocity, 2);
      expect((seen.at(-1)! - value) / 0.01).toBeCloseTo(velocity, 2);
      finish();
      expect(seen.at(-1)).toBe(0);
      expect(onRest).toHaveBeenCalledTimes(1);
    });

    it('changes nothing when the target is the same', () => {
      const a = play();
      const b = play();
      for (let i = 0; i < 12; i++) {
        frame(16);
        a.spring.retarget(100);
      }
      finish(16);
      expect(a.seen).toEqual(b.seen);
    });

    it('starts again from rest, and calls onRest again', () => {
      const { spring, seen, onRest } = play();
      finish(16);
      now += 3000;
      spring.retarget(40);
      frame(16);
      expect(seen.at(-1)).toBeGreaterThan(90);
      finish(16);
      expect(seen.at(-1)).toBe(40);
      expect(onRest).toHaveBeenCalledTimes(2);
    });

    it('can be called from onUpdate on the last value, which is then not a rest', () => {
      const onRest = vi.fn();
      let turned = false;
      const spring = animateSpring({
        from: 0,
        to: 100,
        spring: SNAPPY,
        onRest,
        onUpdate: (value) => {
          if (value !== 100 || turned) return;
          turned = true;
          spring.retarget(0);
        },
      });
      finish(16);
      expect(turned).toBe(true);
      expect(spring.value()).toBe(0);
      expect(onRest).toHaveBeenCalledTimes(1);
    });
  });

  describe('stop', () => {
    it('holds the value, keeps the speed for a grab, and calls nothing more', () => {
      const { spring, seen, onRest } = play();
      for (let i = 0; i < 4; i++) frame(16);
      const velocity = spring.velocity();
      spring.stop();
      expect(frames.size).toBe(0);
      expect(spring.value()).toBe(seen.at(-1));
      expect(spring.velocity()).toBe(velocity);
      expect(onRest).not.toHaveBeenCalled();
      now += 1000;
      spring.retarget(100);
      frame(0.01);
      expect(spring.velocity()).toBeCloseTo(velocity, 2);
      finish(16);
      expect(onRest).toHaveBeenCalledTimes(1);
    });

    it('works from onUpdate', () => {
      const onUpdate = vi.fn(() => spring.stop());
      const spring = animateSpring({ from: 0, to: 100, spring: SNAPPY, onUpdate });
      frame(16);
      expect(onUpdate).toHaveBeenCalledTimes(1);
      expect(frames.size).toBe(0);
    });
  });

  it('goes to the target at once with no requestAnimationFrame, as on a server', () => {
    vi.stubGlobal('requestAnimationFrame', undefined);
    vi.stubGlobal('cancelAnimationFrame', undefined);
    const { spring, seen, onRest } = play();
    expect(seen).toEqual([100]);
    expect(onRest).toHaveBeenCalledTimes(1);
    spring.retarget(30);
    spring.stop();
    expect(seen).toEqual([100, 30]);
    expect(spring.value()).toBe(30);
    expect(spring.velocity()).toBe(0);
  });
});

describe('sampleSpring', () => {
  it('starts at from, ends at to and at rest, and has the same time between its values', () => {
    const { values, duration, at: when } = sampleSpring({ from: 0, to: 100, spring: SMOOTH });
    expect(values[0]).toBe(0);
    expect(values.at(-1)).toBe(100);
    expect(duration / (values.length - 1)).toBeCloseTo(1000 / 60);
    expect(when(duration)).toEqual({ value: 100, velocity: 0 });
    // The spring that changes a shape never passes its target.
    expect(Math.max(...values)).toBe(100);
  });

  it('lands without a jump on the last frame, however long the way is', () => {
    const { values } = sampleSpring({ from: 0, to: 1000, spring: SMOOTH });
    expect(1000 - values.at(-2)!).toBeLessThan(2);
  });

  it('turns around halfway with the value and the speed it had', () => {
    const there = sampleSpring({ from: 0, to: 1, spring: SMOOTH }).at(80);
    expect(there.velocity).toBeGreaterThan(0);
    const back = sampleSpring({ from: there.value, to: 0, velocity: there.velocity, spring: SMOOTH });
    expect(back.at(0).value).toBeCloseTo(there.value);
    expect(back.at(0).velocity).toBeCloseTo(there.velocity);
    // It still carries on for a moment before it turns.
    expect(back.values[1]).toBeGreaterThan(there.value);
  });

  it('moves away from the target itself at speed, and comes back', () => {
    const { values } = sampleSpring({ from: 0, to: 0, velocity: 1, spring: SMOOTH });
    expect(Math.max(...values)).toBeGreaterThan(5);
    expect(values.at(-1)).toBe(0);
  });

  it('is at the target at once for a spring that jumps', () => {
    expect(sampleSpring({ from: 0, to: 1, spring: { response: 0, damping: 1 } })).toMatchObject({ values: [0, 1], duration: 0 });
  });
});
