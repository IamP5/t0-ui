// `t0TextReveal` in a window that scrolls: a headline on the screen at load is never hidden, not even
// for one frame, and one below it enters part by part once it is in view. jsdom runs no animation and
// has no IntersectionObserver.
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/text-reveal';

declare const app: App;

/** Keeps what is drawn of the headline at the top on every frame, from before the app starts. */
function watchFirstPaint() {
  const seen: string[] = [];
  Object.assign(globalThis, { seen });
  const look = () => {
    for (const piece of document.querySelectorAll('#hero [aria-hidden] [style]')) {
      const { opacity, transform, translate, filter } = getComputedStyle(piece);
      seen.push(`${opacity} ${transform} ${translate} ${filter}`);
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}
declare const seen: string[];

const source = () => buildPage('text-reveal', ['projects/registry/styles/ui-sdk-nova/ui/text-reveal/text-reveal.ts']);

describeMotion('text-reveal', source, ({ open }) => {
  it('never hides a headline that is on the screen when the page loads', async () => {
    const page = await open({ before: watchFirstPaint });
    const { drawn, reveal } = await page.evaluate(async () => {
      await probe.wait(400);
      return { drawn: [...new Set(seen)], reveal: probe.at('hero').getAttribute('data-reveal') };
    });
    expect(drawn).toEqual(['1 none none none']);
    expect(reveal).toBeNull();
  });

  it('hides a headline below the screen, and brings its words in one after another once it is in view', async () => {
    const page = await open({ speed: 4 });
    const { pending, frames, delays, reveal } = await page.evaluate(async () => {
      const pieces = [...probe.at('rise').querySelectorAll('[aria-hidden] [style]')];
      const opacities = () => pieces.map((piece) => Number(getComputedStyle(piece).opacity));
      await probe.wait(300);
      const pending = opacities();
      const delays = pieces.map((piece) => getComputedStyle(piece).animationDelay.split(', ')[0]);
      probe.at('rise').scrollIntoView({ block: 'center' });
      return { pending, delays, frames: await probe.rest(opacities), reveal: probe.at('rise').getAttribute('data-reveal') };
    });
    expect(pending).toEqual([0, 0, 0, 0]);
    expect(delays).toEqual(['0s', '0.12s', '0.24s', '0.36s']);
    expect(frames.some(([first, , , last]) => first! > last!)).toBe(true);
    expect(frames.some((frame) => frame.some((opacity) => opacity > 0 && opacity < 1))).toBe(true);
    expect(frames.at(-1)).toEqual([1, 1, 1, 1]);
    expect(reveal).toBe('shown');
  });

  it.each([
    ['long', 0.3],
    ['slow', 0.6],
  ] as const)('gives each letter of a long headline a turn of its own, within the maximum: %s', async (id, last) => {
    const page = await open();
    const delays = await page.evaluate(
      (id) => [...probe.at(id).querySelectorAll('[aria-hidden] [style]')].map((piece) => parseFloat(getComputedStyle(piece).animationDelay)),
      id,
    );
    expect(delays.length).toBeGreaterThan(20);
    expect(new Set(delays).size).toBe(delays.length);
    expect(delays).toEqual([...delays].sort((a, b) => a - b));
    expect(delays[0]).toBe(0);
    expect(delays.at(-1)).toBeCloseTo(last, 3);
  });

  it('takes the same room before, during and after', async () => {
    const page = await open({ speed: 2 });
    const { before, boxes } = await page.evaluate(async () => {
      const size = () => [probe.box('rise').width, probe.box('rise').height];
      const before = size();
      probe.at('rise').scrollIntoView({ block: 'center' });
      const boxes = await probe.record(size, 1200);
      return { before, boxes };
    });
    expect(new Set(boxes.map(String))).toEqual(new Set([String(before)]));
  });

  it.each([
    ['rise', { down: 18, blur: false }],
    ['fade', { down: 0, blur: false }],
    ['blur', { down: 0, blur: true }],
  ] as const)('starts the variant %s from its own offset', async (id, expected) => {
    const page = await open();
    const start = await page.evaluate(async (id) => {
      const { transform, filter } = getComputedStyle(probe.at(id).querySelector('[aria-hidden] [style]')!);
      return { down: Math.round(new DOMMatrix(transform).f), blur: filter !== 'none' && filter !== 'blur(0px)' };
    }, id);
    expect(start).toEqual(expected);
  });

  it('plays the headline at the top on replay, and again', async () => {
    const page = await open({ speed: 6 });
    const runs = await page.evaluate(async () => {
      const last = [...probe.at('hero').querySelectorAll('[aria-hidden] [style]')].at(-1)!;
      const opacity = () => Number(getComputedStyle(last).opacity);
      const play = () => {
        app.hero().replay();
        return probe.rest(opacity);
      };
      return [await play(), await play()];
    });
    for (const opacities of runs) {
      expect(opacities[0]).toBe(0);
      expect(opacities.some((opacity) => opacity > 0 && opacity < 1)).toBe(true);
      expect(opacities.at(-1)).toBe(1);
    }
  });

  it.each([
    ['reduced motion', { motion: 'reduced' }],
    ['the system setting', { system: 'reduce' }],
    ['level none', { motion: 'none' }],
  ] as const)('hides nothing under %s', async (_name, options) => {
    const page = await open(options);
    const states = await page.evaluate(async () => {
      await probe.wait(200);
      return ['hero', 'rise', 'fade', 'blur'].map((id) => [
        probe.at(id).getAttribute('data-reveal'),
        ...new Set([...probe.at(id).querySelectorAll('[aria-hidden] [style]')].map((piece) => getComputedStyle(piece).opacity)),
      ]);
    });
    expect(states).toEqual(Array.from({ length: 4 }, () => [null, '1']));
  });

  it.each([
    ['reduced motion', { motion: 'reduced' }],
    ['level none', { motion: 'none' }],
  ] as const)('moves nothing on replay under %s, and ends shown', async (_name, options) => {
    const page = await open(options);
    const frames = await page.evaluate(async () => {
      const pieces = [...probe.at('hero').querySelectorAll('[aria-hidden] [style]')];
      app.hero().replay();
      return probe.rest(() => pieces.map((piece) => [getComputedStyle(piece).opacity, probe.box('hero').y, Math.round(piece.getBoundingClientRect().top * 10) / 10]));
    });
    const tops = frames.map((frame) => frame.map(([, , top]) => top).join());
    expect(new Set(tops).size).toBe(1);
    expect(frames.at(-1)!.map(([opacity]) => opacity)).toEqual(['1', '1', '1']);
  });

  it('prints a headline that has not been in view, and leaves it pending', async () => {
    const page = await open();
    const look = () =>
      page.evaluate(() =>
        ['rise', 'blur'].map((id) => {
          const { opacity, transform, filter } = getComputedStyle(probe.at(id).querySelector('[aria-hidden] [style]')!);
          return [opacity, new DOMMatrix(transform).f === 0, /^(none|blur\(0px\))$/.test(filter)];
        }),
      );
    const before = await look();
    expect(before.map(([opacity]) => opacity)).toEqual(['0', '0']);
    await page.emulateMedia({ media: 'print' });
    expect(await look()).toEqual([['1', true, true], ['1', true, true]]);
    await page.emulateMedia({ media: 'screen' });
    expect(await look()).toEqual(before);
  });
});
