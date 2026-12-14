// The motion of the message page in a browser: the two demos that a reader copies, and a new row of a
// message scroller, which has to rest in the same place with an enter and without one. jsdom has no
// layout and no transition.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/message';

declare const app: App;

const source = () =>
  buildPage('message', [
    ...['avatar', 'bubble', 'button', 'message', 'message-scroller'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`),
    ...['new-messages', 'typing'].map((name) => `projects/docs/src/app/examples/message/${name}-demo.ts`),
  ]);

const PRESENCE = 'motion-presence motion-fade motion-slide motion-slide-from-bottom';
const ENTERS = { 'no enter': '', presence: PRESENCE, 'motion-enter with a zoom': 'motion-enter motion-fade motion-zoom motion-slide motion-slide-from-bottom' };

/** Adds a message to the first demo, and gives what each frame draws of it and of the one before it. */
const add = (page: Page) =>
  page.evaluate(() => {
    const demo = probe.at('new');
    const count = demo.querySelectorAll('[data-slot=message]').length;
    const frames = probe.rest(() => {
      const added = demo.querySelectorAll<HTMLElement>('[data-slot=message]')[count];
      if (!added) return undefined;
      return { opacity: Number(getComputedStyle(added).opacity), below: new DOMMatrix(getComputedStyle(added).transform).m42 };
    });
    demo.querySelector('button')!.click();
    return frames.then((all) => all.filter((frame) => frame !== undefined));
  });

describeMotion('message', source, ({ open }) => {
  it('raises a new message by 8px into its place while it fades in, and leaves the saved ones still', async () => {
    const page = await open({ speed: 6 });
    expect(await page.evaluate(() => [...probe.at('new').querySelectorAll('[data-slot=message]')].flatMap((row) => row.getAnimations()).length)).toBe(0);
    const frames = await add(page);
    expect(frames[0]!.opacity).toBeLessThan(0.2);
    expect(frames[0]!.below).toBeGreaterThan(6);
    expect(Math.max(...frames.map(({ below }) => below))).toBeLessThanOrEqual(8);
    expect(frames.filter(({ opacity }) => opacity > 0 && opacity < 1).length).toBeGreaterThan(3);
    expect(frames.at(-1)).toEqual({ opacity: 1, below: 0 });
  });

  it('moves the older messages up to make room', async () => {
    const page = await open({ speed: 6 });
    const tops = await page.evaluate(() => {
      const demo = probe.at('new');
      const first = demo.querySelector('[data-slot=message]')!;
      const frames = probe.rest(() => Math.round(first.getBoundingClientRect().y * 10) / 10);
      demo.querySelector('button')!.click();
      return frames;
    });
    const [from, to] = [tops[0]!, tops.at(-1)!];
    expect(from - to).toBeGreaterThan(20);
    expect(tops.filter((top) => top < from - 2 && top > to + 2).length).toBeGreaterThan(3);
  });

  it('grows the bubble to the width of the reply', async () => {
    const page = await open({ speed: 6 });
    const widths = await page.evaluate(() => {
      const demo = probe.at('typing');
      const frames = probe.rest(() => Math.round(demo.querySelector('[role=status]')!.getBoundingClientRect().width));
      demo.querySelector('button')!.click();
      return frames;
    });
    const [from, to] = [widths[0]!, widths.at(-1)!];
    expect(to - from).toBeGreaterThan(50);
    expect(widths.filter((width) => width > from + 2 && width < to - 2).length).toBeGreaterThan(2);
    expect(widths).toEqual([...widths].sort((a, b) => a - b));
  });

  it.each(['reduced', 'system'] as const)('only fades a new message: %s', async (motion) => {
    const page = await open({ ...(motion === 'system' ? { system: 'reduce' } : { motion }), speed: 6 });
    const frames = await add(page);
    expect(frames.every(({ below }) => below === 0)).toBe(true);
    expect(frames.length).toBeGreaterThan(3);
  });

  it('puts a new message there at once at level none', async () => {
    const page = await open({ motion: 'none' });
    expect(await add(page)).toEqual([{ opacity: 1, below: 0 }]);
  });

  it('fades the three dots one after the other, and stands them still under reduced motion', async () => {
    const dots = (page: Page) =>
      page.evaluate(() =>
        [...probe.at('typing').querySelectorAll('.motion-pulse')].map((dot) => {
          const [animation] = dot.getAnimations();
          const { delay, duration } = animation?.effect?.getComputedTiming() ?? {};
          const opacity = new Set<string>();
          if (animation) {
            animation.pause();
            for (const at of [0, 0.25, 0.5, 0.75]) {
              animation.currentTime = delay! + Number(duration) * at;
              opacity.add(Number(getComputedStyle(dot).opacity).toFixed(2));
            }
          }
          return { delay, opacity: [...opacity] };
        }),
      );
    const moving = await dots(await open());
    expect(moving.map(({ delay }) => delay)).toEqual([0, 150, 300]);
    for (const { opacity } of moving) expect([opacity.length, opacity[0], opacity[2]]).toEqual([3, '1.00', '0.30']);
    for (const motion of ['reduced', 'none'] as const) {
      const still = await dots(await open({ motion }));
      expect(still).toHaveLength(3);
      expect(still.every(({ opacity }) => opacity.every((value) => value === '1.00'))).toBe(true);
    }
  });

  it('gives the dots the height of one line, so the bubble keeps its height when the reply comes', async () => {
    const page = await open({ motion: 'none' });
    const heights = await page.evaluate(async () => {
      const height = () => probe.at('typing').querySelector('[role=status]')!.getBoundingClientRect().height;
      const typing = height();
      probe.at('typing').querySelector('button')!.click();
      await probe.drawn();
      return [typing, height()];
    });
    expect(heights[0]).toBeCloseTo(heights[1]!, 1);
  });

  // A turn settles under 64px of the message before it. The scroller measures the row as it is added,
  // which is when an enter draws it lower and smaller.
  it.each(Object.entries(ENTERS))('settles a new turn of a message scroller in the same place: %s', async (_name, classes) => {
    const page = await open({ motion: 'expressive' });
    await page.waitForFunction(() => !probe.at('viewport').hasAttribute('data-pending-scroll'));
    const seen = await page.evaluate(async (classes) => {
      app.enter.set(classes);
      await probe.drawn();
      const opacity = () => Number(getComputedStyle(probe.at('m6')).opacity);
      const frames = probe.rest(() => (document.getElementById('m6') ? [opacity(), probe.box('m6').y] : []));
      app.send();
      const faded = (await frames).some(([opacity]) => opacity !== undefined && opacity < 1);
      return { faded, peek: probe.box('m6').y - probe.box('viewport').y, mask: getComputedStyle(probe.at('viewport')).maskImage };
    }, classes);
    expect(seen.faded).toBe(classes !== '');
    expect(Math.abs(seen.peek - 64)).toBeLessThan(1);
    // The viewport keeps the fade of its end.
    expect(seen.mask).toContain('linear-gradient');
  });
});
