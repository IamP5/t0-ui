// A sparkline in a window that scrolls: one that is on the screen at load is drawn from the first frame,
// and one below draws itself from left to right when it comes into view. Also its size in pixels,
// which jsdom does not have.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/sparkline';

declare const app: App;

const source = () => buildPage('sparkline', ['projects/registry/styles/ui-sdk-nova/ui/sparkline/sparkline.ts']);

/** The share that is cut off at each side: top, right, bottom, left. */
const sides = (clip: string) => {
  const parts = clip === 'none' ? ['0'] : clip.replace(/inset\(|\)/g, '').split(' ');
  const [top, right = top, bottom = top, left = right] = parts.map(parseFloat);
  return { right: right!, left: left!, others: [top!, bottom!] };
};

/** Keeps what is cut off of the sparkline at the top on every frame, from before the app starts. */
function watchFirstPaint() {
  const seen: string[] = [];
  Object.assign(globalThis, { seen });
  const look = () => {
    const wipe = document.querySelector('#top > span');
    if (wipe) seen.push(getComputedStyle(wipe).clipPath);
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}
declare const seen: string[];

/** What is cut off of a sparkline on the way into view, from a page at rest. The wipe also plays as a sparkline below the screen goes out of sight at load. */
const scrollTo = (page: Page, id: string) =>
  page.evaluate(async (id) => {
    const wipe = probe.at(id).firstElementChild!;
    while (wipe.getAttribute('data-reveal') !== 'pending') await probe.drawn();
    await probe.rest(() => getComputedStyle(wipe).clipPath);
    const clips = probe.rest(() => getComputedStyle(wipe).clipPath);
    probe.at(id).scrollIntoView({ block: 'center' });
    return clips;
  }, id);

describeMotion('sparkline', source, ({ open }) => {
  it('is drawn from the first frame when it is on the screen at load', async () => {
    const page = await open({ before: watchFirstPaint });
    const clips = await page.evaluate(async () => (await probe.wait(400), seen));
    expect(clips.length).toBeGreaterThan(0);
    expect(clips.map(sides).every(({ left, right }) => left <= 0 && right <= 0)).toBe(true);
  });

  it.each([
    ['line', 'ltr'],
    ['area', 'ltr'],
    ['bars', 'ltr'],
    ['line', 'rtl'],
  ] as const)('draws itself from left to right when it scrolls into view: %s, %s', async (id, dir) => {
    const page = await open({ speed: 6, dir });
    const clips = (await scrollTo(page, id)).map(sides);
    expect(clips[0]!.right).toBeGreaterThanOrEqual(100);
    expect(clips.every(({ left }) => left <= 0)).toBe(true);
    expect(clips.filter(({ right }) => right > 5 && right < 95).length).toBeGreaterThan(2);
    expect(clips.at(-1)!.right).toBeLessThanOrEqual(0);
    expect(clips.map(({ right }) => right)).toEqual(clips.map(({ right }) => right).sort((a, b) => b - a));
  });

  it('draws once, and new data at once', async () => {
    const page = await open();
    await scrollTo(page, 'line');
    const seen = await page.evaluate(async () => {
      const wipe = probe.at('line').firstElementChild!;
      scrollTo(0, 0);
      await probe.wait(100);
      const clips = probe.rest(() => getComputedStyle(wipe).clipPath);
      app.data.set([9, 1, 9]);
      probe.at('line').scrollIntoView({ block: 'center' });
      return new Set(await clips).size;
    });
    expect(seen).toBe(1);
  });

  it('keeps the whole stroke inside its box, 2 pixels wide at any size', async () => {
    const page = await open();
    const boxes = await page.evaluate(() =>
      ['top', 'wide'].map((id) => {
        const path = probe.at(id).querySelector('path')!;
        const [drawn, box] = [path.getBoundingClientRect(), probe.at(id).getBoundingClientRect()];
        return {
          size: [Math.round(box.width), Math.round(box.height)],
          // The box of the path is that of its points, so half of the stroke, 1px, has to fit around it.
          room: Math.min(drawn.left - box.left, box.right - drawn.right, drawn.top - box.top, box.bottom - drawn.bottom),
          scaling: [getComputedStyle(path).strokeWidth, path.getAttribute('vector-effect')],
        };
      }),
    );
    expect(boxes.map(({ size }) => size)).toEqual([
      [96, 32],
      [256, 16],
    ]);
    for (const { room, scaling } of boxes) {
      expect(scaling).toEqual(['2px', 'non-scaling-stroke']);
      expect(room).toBeGreaterThanOrEqual(0.9);
    }
  });

  it.each([{ motion: 'reduced' }, { motion: 'none' }, { system: 'reduce' }] as const)('waits for nothing without motion: %o', async (options) => {
    const page = await open(options);
    const clips = await page.evaluate(async () => {
      await probe.wait(200);
      return ['line', 'area', 'bars', 'wide'].map((id) => getComputedStyle(probe.at(id).firstElementChild!).clipPath);
    });
    expect(clips.map(sides).every(({ left, right }) => left <= 0 && right <= 0)).toBe(true);
  });

  it('prints what has not been in view', async () => {
    const page = await open();
    const clip = () => page.evaluate(() => getComputedStyle(probe.at('line').firstElementChild!).clipPath);
    await expect.poll(async () => sides(await clip()).right).toBeGreaterThanOrEqual(100);
    await page.emulateMedia({ media: 'print' });
    expect(sides(await clip())).toEqual({ right: 0, left: 0, others: [0, 0] });
  });
});
