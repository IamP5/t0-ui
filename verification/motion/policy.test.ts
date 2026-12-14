// The motion policy, for every utility of motion.css and at every setting:
//
// - Level none: nothing takes time. Every duration and every delay is 0.
// - Reduced motion, from the system or from `data-motion`: nothing moves. An element may fade, and a
//   position or a size is in place at once. A loop stops, but a spinner turns.
// - The other levels: something runs, and it moves where the utility is for moving. Without this the
//   two rules above would also hold for a stylesheet that draws nothing.
//
// A new utility has to be in CASES. KNOWN_GAPS holds what ui-sdk moves by a script that reads the
// system's setting only. It may only shrink.
import { globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, compileCss, describeMotion, type OpenOptions } from './harness';
import type { App } from './pages/policy';

declare const app: App;

interface Case {
  readonly html: string;
  /** What starts the motion: an attribute, a variable or a class of an element, which is `#it` unless `on` names another. `press` holds the mouse down on it. */
  readonly play: 'press' | readonly Step[];
  /** Whether it moves, changes size or changes shape, and does not only fade. */
  readonly moves: boolean;
  readonly loop?: true;
  /** A loop that goes on under reduced motion, because it says that work is going on. */
  readonly keeps?: true;
}
interface Step {
  readonly on?: string;
  readonly attribute?: readonly [name: string, value: string | null];
  readonly style?: readonly [name: string, value: string];
  readonly add?: string;
}

/** A turn or a move that a state sets, such as `data-open:rotate-180`. A direction is no state. */
const STATE_MOVE = /^(?!rtl:|ltr:)[^\s:]*(?:data|aria|group|peer|in|has|hover|active|focus|disabled|open)[^\s:]*:(?:[^\s:]+:)*-?(?:rotate|translate)-/;

it('gives a time to every turn and every move that a state sets, and reads the state of the part itself', () => {
  const wrong: string[] = [];
  for (const file of globSync('projects/{registry/src,docs/src/app}/**/*.ts')) {
    if (file.includes('/generated/')) continue;
    // `motion-effects` gives `rotate` and `translate` no time, and `in-data-open:` matches any open panel around the element.
    for (const [, text] of readFileSync(file, 'utf8').matchAll(/(["'`])((?:(?!\1)[^\n])*)\1/g).map((found) => [found[1], found[2]!])) {
      const tokens = text!.split(/["'\s]+/);
      const moves = tokens.filter((token) => STATE_MOVE.test(token));
      if (moves.length && tokens.includes('motion-effects') && !tokens.includes('motion-morph')) wrong.push(`${file}: motion-effects with ${moves.join(' ')}`);
      if (moves.some((move) => move.startsWith('in-data-open:'))) wrong.push(`${file}: ${moves.join(' ')}`);
    }
  }
  expect(wrong).toEqual([]);
});

const START = 'data-starting-style';
const show: readonly Step[] = [{ attribute: [START, null] }];
const set = (name: string, value: string): readonly Step[] => [{ style: [name, value] }];
const box = (classes: string, more = '') => `<div id="it" class="size-20 ${classes}" ${more}>Text</div>`;
/** An element that enters. */
const enters = (classes: string, moves = true): Case => ({ html: box(`motion-presence ${classes}`, START), play: show, moves });
/** A class that plays an animation once it is there. */
const plays = (classes: string, more: Partial<Case> = {}): Case => ({ html: box(''), play: [{ add: classes }], moves: true, ...more });

const CASES: Readonly<Record<string, Case>> = {
  'motion-presence': enters('motion-fade motion-zoom'),
  'motion-fade': enters('motion-fade', false),
  'motion-zoom': enters('motion-zoom'),
  'motion-slide': enters('motion-slide'),
  'motion-slide-from-top': enters('motion-slide motion-slide-from-top'),
  'motion-slide-from-bottom': enters('motion-slide motion-slide-from-bottom'),
  'motion-slide-from-left': enters('motion-slide motion-slide-from-left'),
  'motion-slide-from-right': enters('motion-slide motion-slide-from-right'),
  'motion-slide-from-start': enters('motion-slide motion-slide-from-start'),
  'motion-slide-from-end': enters('motion-slide motion-slide-from-end'),
  'motion-blur': enters('motion-blur'),
  'motion-effects': { html: box('motion-effects', START), play: show, moves: false },
  'motion-collapse': { html: `<div id="it" class="motion-collapse" style="--collapsible-panel-height: 80px" ${START}>Text</div>`, play: show, moves: true },
  'motion-press': { html: '<button id="it" class="motion-press size-20">Press</button>', play: 'press', moves: true },
  'motion-indicator': {
    html: '<div class="relative h-20"><span id="it" class="motion-indicator" data-visible style="--motion-indicator-left: 0px; --motion-indicator-top: 0px; --motion-indicator-width: 40px; --motion-indicator-height: 20px"></span></div>',
    play: set('--motion-indicator-left', '90px'),
    moves: true,
  },
  'motion-stagger': { html: '<div id="it" class="motion-stagger"></div>', play: [], moves: true },
  'motion-enter': plays('motion-enter motion-fade motion-slide'),
  'motion-leave': plays('motion-leave motion-fade motion-slide'),
  'motion-morph': { html: '<div id="it" class="motion-morph h-10" style="width: 40px"></div>', play: set('width', '120px'), moves: true },
  'motion-fold': { html: '<div id="it" class="motion-fold"><div><p class="h-20">Text</p></div></div>', play: [{ attribute: ['data-open', ''] }], moves: true },
  'motion-wipe': { html: box('motion-wipe', START), play: show, moves: true },
  'motion-draw': {
    html: `<svg viewBox="0 0 24 24" class="size-20" stroke="currentColor"><path id="it" class="motion-draw" pathLength="1" d="M4 12l6 6L20 6" ${START} /></svg>`,
    play: show,
    moves: true,
  },
  'motion-reveal': { html: box('motion-reveal', 'data-reveal="pending"'), play: [{ attribute: ['data-reveal', 'shown'] }], moves: true },
  'motion-swap': {
    html: '<span id="it" class="motion-swap"><b id="first" class="size-10">A</b><b id="second" class="size-10" inert>B</b></span>',
    play: [{ on: 'first', attribute: ['inert', ''] }, { on: 'second', attribute: ['inert', null] }],
    moves: true,
  },
  'motion-swap-out': { html: '<span class="motion-swap"><b id="it" class="size-10">A</b></span>', play: [{ add: 'motion-swap-out' }], moves: true },
  'motion-shake': plays('motion-shake'),
  'motion-pop': plays('motion-pop'),
  'motion-pulse': plays('motion-pulse', { moves: false, loop: true }),
  'motion-spin': plays('motion-spin', { loop: true, keeps: true }),
  'motion-marquee': plays('motion-marquee', { loop: true }),
  'motion-roll': { html: box('motion-roll'), play: set('--motion-roll-index', '4'), moves: true },
  'motion-follow': { html: box('motion-follow'), play: set('--motion-x', '70px'), moves: true },
  shimmer: plays('shimmer', { loop: true }),
  // A caret in a code field. It blinks, which is no movement, also under reduced motion.
  'animate-caret-blink': plays('animate-caret-blink', { moves: false, loop: true, keeps: true }),
};
// Its children play, so they come with the class of the list.
const STAGGER = '<i class="motion-enter motion-fade motion-slide block">One</i><i class="motion-enter motion-fade motion-slide block">Two</i>';

const CSS_FILE = readFileSync(resolve(import.meta.dirname, '../../projects/registry/src/styles/motion.css'), 'utf8');
/** `duration-motion-*`, which a component writes beside a transition of its own. */
const DURATIONS = [...CSS_FILE.matchAll(/^ {2}--transition-duration-(motion-[\w-]+):/gm)].map((match) => match[1]!);

const classes = Object.values(CASES)
  .flatMap(({ html, play }) => [html, ...(play === 'press' ? [] : play.map((step) => step.add ?? ''))])
  .concat(STAGGER, DURATIONS.map((name) => `duration-${name}`));

interface Seen {
  /** In ms, the longest of what runs. */
  readonly duration: number;
  readonly delay: number;
  /** Whether a box, a shape or a filter changes while it plays. */
  readonly moved: boolean;
  readonly faded: boolean;
}

/** Plays a case and looks at what is drawn at five times of it. `delay` is the `--motion-delay` of each element in it. */
async function play(page: Page, name: string, { html, play }: Case, delay = ''): Promise<Seen> {
  await page.evaluate((html) => {
    document.body.innerHTML = `<main id="stage" style="padding: 100px">${html}</main>`;
    // A press comes from the mouse, so what it starts has to wait for the look at it.
    document.addEventListener('transitionrun', () => document.getAnimations().forEach((animation) => animation.pause()), { once: true });
  }, html);
  await page.evaluate(() => probe.drawn());
  if (play === 'press') {
    await page.hover('#it');
    await page.mouse.down();
    await page.evaluate(() => probe.drawn());
  }
  const seen = await page.evaluate(
    ({ steps, children, delay }) => {
      const stage = probe.at('stage');
      const wait = () => stage.querySelectorAll<HTMLElement>('*').forEach((element) => delay && element.style.setProperty('--motion-delay', delay));
      wait();
      for (const { on = 'it', attribute, style, add } of steps) {
        const element = probe.at(on);
        if (attribute) {
          const [name, value] = attribute;
          if (value === null) element.removeAttribute(name);
          else element.setAttribute(name, value);
        }
        if (style) element.style.setProperty(...style);
        if (add) element.classList.add(...add.split(' '));
      }
      if (children) probe.at('it').innerHTML = children;
      wait();

      const elements = [...stage.querySelectorAll('*')];
      const look = () => {
        const drawn = elements.map((element) => {
          const { x, y, width, height } = element.getBoundingClientRect();
          const { rotate, clipPath, strokeDashoffset, filter, backgroundPosition, opacity } = getComputedStyle(element);
          return { shape: [x, y, width, height].map((edge) => edge.toFixed(2)).concat(rotate, clipPath, strokeDashoffset, filter, backgroundPosition), opacity };
        });
        return { shapes: JSON.stringify(drawn.map(({ shape }) => shape)), opacities: drawn.map(({ opacity }) => opacity).join() };
      };
      const running = stage.getAnimations({ subtree: true });
      const timings = running.map((animation) => animation.effect!.getComputedTiming());
      const durations = timings.map(({ duration }) => duration as number);
      const delays = timings.map(({ delay }) => delay!);
      running.forEach((animation) => animation.pause());
      const looks = [0, 0.25, 0.5, 0.75, 0.99].map((part) => {
        running.forEach((animation, index) => (animation.currentTime = delays[index]! + part * durations[index]!));
        return look();
      });
      return {
        duration: Math.max(0, ...durations),
        delay: Math.max(0, ...delays),
        moved: new Set(looks.map(({ shapes }) => shapes)).size > 1,
        faded: new Set(looks.map(({ opacities }) => opacities)).size > 1,
      };
    },
    { steps: play === 'press' ? [] : play, children: name === 'motion-stagger' ? STAGGER : undefined, delay },
  );
  if (play === 'press') await page.mouse.up();
  return seen;
}

const played = async (page: Page, delay?: string) => {
  const seen: Record<string, Seen> = {};
  for (const [name, one] of Object.entries(CASES)) seen[name] = await play(page, name, one, delay);
  return Object.entries(seen).map(([name, one]) => ({ name, ...one, ...CASES[name] }));
};

describeMotion('the policy of motion.css', () => ({ js: '', css: compileCss([], classes) }), ({ engine, open }) => {
  const stage = (options: OpenOptions) => open({ ...options, html: '' });

  it('has a case for every utility', () => {
    // `scroll-fade` and `no-scrollbar` draw a mask and a scrollbar, and take no time.
    const all = [...CSS_FILE.matchAll(/^@utility ([\w-]+(?:-\*)?) \{/gm)].map((match) => match[1]!).filter((name) => !/^(scroll-fade|no-scrollbar)/.test(name));
    expect(Object.keys(CASES).sort()).toEqual(all.sort());
  });

  it.each(['subtle', 'default', 'expressive'] as const)('runs every utility, and moves the ones that are for moving: %s', async (motion) => {
    for (const { name, duration, moved, faded, moves, loop } of await played(await stage({ motion }))) {
      expect(duration, name).toBeGreaterThan(0);
      // Nothing but a loop is so long that it holds people up.
      if (!loop) expect(duration, name).toBeLessThan(650);
      expect(moved, `${name} moves`).toBe(moves);
      if (!moves) expect(faded, `${name} fades`).toBe(true);
    }
  });

  it('takes no time at level none', async () => {
    for (const { name, duration, delay } of await played(await stage({ motion: 'none' }))) expect([name, duration, delay]).toEqual([name, 0, 0]);
  });

  it('waits by a delay of the markup at the speed of the level, so not at all at level none', async () => {
    const waits = async (motion: 'none' | 'subtle') => (await played(await stage({ motion }), '200ms')).filter(({ delay }) => delay > 0).map(({ name, delay }) => `${name} ${Math.round(delay)}`);
    expect(await waits('none')).toEqual([]);
    const subtle = await waits('subtle');
    expect(subtle).toContain('motion-presence 160');
    expect(subtle).toContain('motion-stagger 160');
    expect(subtle.filter((wait) => !wait.endsWith(' 160'))).toEqual([]);
  });

  it.each([
    ['data-motion="reduced"', { motion: 'reduced' }],
    ['the setting of the system', { system: 'reduce' }],
    ['the setting of the system, at level expressive', { system: 'reduce', motion: 'expressive' }],
  ] as const)('moves nothing under reduced motion: %s', async (_name, options) => {
    for (const { name, duration, moved, faded, loop, keeps } of await played(await stage(options))) {
      expect(moved, `${name} moves`).toBe(name === 'motion-spin');
      if (loop && !keeps) expect([name, duration > 0 && faded]).toEqual([name, false]);
      if (keeps) expect(duration, name).toBeGreaterThan(0);
    }
  });

  it('gives every duration of the theme no time at level none', async () => {
    const read = async (motion: 'none' | 'default') =>
      (await stage({ motion })).evaluate((names) => {
        document.body.innerHTML = names.map((name) => `<i class="duration-${name}"></i>`).join('');
        return [...document.querySelectorAll('i')].map((element, index) => [names[index], parseFloat(getComputedStyle(element).transitionDuration)] as const);
      }, DURATIONS);
    expect((await read('none')).filter(([, seconds]) => seconds !== 0)).toEqual([]);
    expect((await read('default')).filter(([, seconds]) => !(seconds > 0))).toEqual([]);
  });

  // Without `visibility: inherit` in the stylesheet, WebKit draws an animation at its start, and starts a
  // transition again on each frame, in an element that inherits a color on its way.
  it('plays a pop while the color around it changes', async () => {
    const page = await stage({ speed: 4 });
    const seen = await page.evaluate(async () => {
      document.body.innerHTML = '<main id="stage" style="transition: color 3s linear"><b id="it" class="block size-20" style="--motion-pop-from: 0.5">A</b></main>';
      const it = probe.at('it');
      await probe.drawn();
      probe.at('stage').style.color = 'blue';
      it.classList.add('motion-pop');
      it.style.animationTimingFunction = 'linear';
      const [pop] = it.getAnimations() as [Animation];
      return probe.rest(() => [0.5 + (pop.effect!.getComputedTiming().progress ?? 1) / 2, it.getBoundingClientRect().width / 80] as const);
    });
    expect(seen.filter(([at]) => at > 0.55 && at < 0.95).length).toBeGreaterThan(2);
    expect(seen.filter(([at, drawn]) => Math.abs(at - drawn) > 0.05)).toEqual([]);
  });

  it.each([
    ['motion-follow', 'translate', '<b id="it" class="motion-follow block size-20">A</b>', '--motion-x: 70px'],
    ['motion-swap', 'opacity', '<span class="motion-swap"><b id="it">A</b></span>', 'opacity: 0'],
    ['motion-fold', 'opacity', '<span class="motion-fold" data-open><b id="it">A</b></span>', 'opacity: 0'],
  ])('starts a transition once while the color around it changes: %s', async (_name, property, html, style) => {
    const page = await stage({ speed: 2 });
    const started = await page.evaluate(
      async ({ html, style }) => {
        document.body.innerHTML = `<main id="stage" style="transition: color 3s linear">${html}</main>`;
        await probe.drawn();
        probe.transitions('it');
        probe.at('stage').style.color = 'blue';
        probe.at('it').style.cssText = style;
        await probe.rest(() => `${getComputedStyle(probe.at('it')).opacity} ${probe.box('it').x}`);
        return probe.transitions('it');
      },
      { html, style },
    );
    expect(started).toEqual([property]);
  });

  it('holds in a container with a level of its own', async () => {
    const page = await stage({ motion: 'expressive' });
    const durations = await page.evaluate(() => {
      document.body.innerHTML = '<div data-motion="none"><p id="it" class="motion-presence motion-zoom">Text</p></div>';
      return getComputedStyle(probe.at('it')).transitionDuration.split(', ').map(parseFloat);
    });
    expect(Math.max(...durations)).toBe(0);
  });

  it('places the items of a stagger without sibling-index()', async () => {
    const page = await stage({});
    const delays = await page.evaluate((items) => {
      document.body.innerHTML = `<div class="motion-stagger">${items}</div>`;
      const read = () => [...document.querySelectorAll('i')].map((item) => parseFloat(getComputedStyle(item).animationDelay));
      const counted = read();
      document.querySelectorAll('i').forEach((item, index) => item.style.setProperty('--motion-index', `${index + 2}`));
      return { counted, written: read(), has: CSS.supports('z-index: sibling-index()') };
    }, STAGGER);
    // An engine without it starts every item at once, unless `t0Stagger` writes their places.
    expect(delays.counted, engine).toEqual(delays.has ? [0, 0.03] : [0, 0]);
    expect(delays.written).toEqual([0.06, 0.09]);
  });
});

/**
 * What ui-sdk moves in a script of its own. It reads the reduced motion setting of the system and not
 * `data-motion`, so it moves at level none. Take an entry out when its part passes the level on.
 */
const KNOWN_GAPS: Readonly<Record<string, string>> = {
  carousel: 'The spring of carousel-motion.ts. CarouselViewport has no input for it.',
  picker: 'bindScrollPicker scrolls to a chosen option.',
  area: 'scrollToEdge of a scroll area.',
};
/** What ui-sdk moves in a script too, and t0's part passes the level on to. */
const FOLLOW = ['drawer'];
const UI = 'projects/registry/styles/ui-sdk-nova/ui';

describeMotion('the policy for scripts', () => buildPage('policy', ['carousel/carousel.ts', 'drawer/drawer.ts', 'scroll-area/scroll-area.ts', 'button/button.ts'].map((file) => `${UI}/${file}`)), ({ open }) => {
  const modeAndSprings = (page: Page) =>
    page.evaluate(() => {
      const response = (role: 'spatial' | 'morph') => app.springOf(document.documentElement, role).response;
      return [app.motion().mode, response('spatial'), response('morph')];
    });

  it.each([
    [{}, ['full', 0.3, 0.35]],
    [{ motion: 'none' }, ['instant', 0, 0]],
    [{ motion: 'reduced' }, ['still', 0, 0]],
    [{ system: 'reduce' }, ['still', 0, 0]],
  ] as const)('reads %j as the stylesheet does', async (options, read) => {
    expect(await modeAndSprings(await open(options))).toEqual(read);
  });

  it('follows the setting of the system, and the event of a changed level', async () => {
    const page = await open();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => probe.drawn());
    expect((await modeAndSprings(page))[0]).toBe('still');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.evaluate(() => probe.drawn());
    expect((await modeAndSprings(page))[0]).toBe('full');
    const mode = await page.evaluate(() => {
      document.documentElement.dataset['motion'] = 'none';
      document.documentElement.dispatchEvent(new Event('t0-motion-change'));
      return app.motion().mode;
    });
    expect(mode).toBe('instant');
  });

  /** How many places between its first and its last one the part is drawn in. */
  const placesBetween = (page: Page, name: string) =>
    page.evaluate(async (name) => {
      const scroller = name === 'area' ? probe.at('area').closest('section')! : probe.at(name);
      // A closed sheet is at the edge of the screen: hidden, or waiting somewhere past it.
      const sheet = () => (probe.at('drawer').checkVisibility() ? Math.min(probe.box('drawer').y, innerHeight) : innerHeight);
      const place = () => Math.round(name === 'drawer' ? sheet() : scroller.scrollTop + scroller.scrollLeft);
      await probe.wait(100);
      const moved = probe.rest(place);
      probe.at(`${name}-play`).click();
      const places = await moved;
      if (places.length < 2) throw new Error(`#${name} did not change its place.`);
      return new Set(places.slice(1, -1).filter((at) => at !== places.at(-1) && at !== places[0])).size;
    }, name);

  it.each(Object.keys(KNOWN_GAPS))('moves at level none, a known gap: %s', async (name) => {
    expect(await placesBetween(await open({ motion: 'none' }), name), `${name} no longer moves at level none. Take it out of KNOWN_GAPS.`).toBeGreaterThan(1);
  });

  it.each(FOLLOW)('moves by the level, and not at all at level none and under reduced motion: %s', async (name) => {
    const places = async (options: OpenOptions) => placesBetween(await open(options), name);
    expect(await places({ motion: 'subtle', speed: 3 })).toBeGreaterThan(1);
    expect([await places({ motion: 'none' }), await places({ motion: 'reduced' })]).toEqual([0, 0]);
  });

  it.each([...Object.keys(KNOWN_GAPS), ...FOLLOW])('does not move under the reduced motion setting of the system: %s', async (name) => {
    expect(await placesBetween(await open({ system: 'reduce' }), name)).toBe(0);
  });
});
