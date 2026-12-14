// When the bars of a chart grow, and how long they take. jsdom has no layout and no scrolling, so the
// spec of the component sees the durations and the number of draws, and no bar.
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/chart';

declare const app: App;

/** Keeps the height of the first bar of each chart on every frame, and whether its drawing shows. */
function watchBars() {
  const seen: Record<string, (readonly [height: number, opacity: number])[]> = { top: [], below: [] };
  Object.assign(globalThis, { seen });
  const look = () => {
    for (const id of ['top', 'below']) {
      const path = document.querySelector<SVGPathElement>(`#${id} svg path`);
      if (!path) continue;
      const canvas = path.closest('[t0inview]')!;
      seen[id]!.push([Math.round(path.getBBox().height), Number(getComputedStyle(canvas).opacity)]);
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}
declare const seen: Record<'top' | 'below', [height: number, opacity: number][]>;

const source = () => buildPage('chart', ['projects/registry/styles/ui-sdk-nova/ui/chart/chart.ts']);
const FULL = 190;

describeMotion('chart', source, ({ open }) => {
  it('plays the enter of a chart on the screen at load once, and never hides it', async () => {
    const page = await open({ before: watchBars, speed: 2 });
    const { frames, draws } = await page.evaluate(async () => {
      await probe.rest(() => seen.top.at(-1));
      return { frames: seen.top, draws: app.draws['top'] };
    });
    const heights = frames.map(([height]) => height);
    expect(draws).toBe(1);
    expect(frames.every(([, opacity]) => opacity === 1)).toBe(true);
    expect(heights[0]).toBeLessThan(FULL / 2);
    expect(heights.some((height) => height > 10 && height < FULL - 10)).toBe(true);
    expect(heights.at(-1)).toBeGreaterThan(FULL);
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
  });

  it('plays the enter of a chart below the screen when it scrolls into view, from the start', async () => {
    const page = await open({ before: watchBars, speed: 2 });
    const { waiting, frames, draws } = await page.evaluate(async () => {
      await probe.rest(() => seen.below.at(-1));
      const waiting = seen.below.at(-1);
      seen.below.length = 0;
      probe.at('below').scrollIntoView({ block: 'center' });
      await probe.rest(() => [seen.below.at(-1), app.draws['below']]);
      return { waiting, frames: seen.below, draws: app.draws['below'] };
    });
    // It is drawn and hidden, so print and a find in the page still have it.
    expect(waiting![0]).toBeGreaterThan(FULL);
    expect(waiting![1]).toBe(0);
    expect(draws).toBe(2);
    // No frame shows the bars at their full height before they grow.
    const shown = frames.filter(([, opacity]) => opacity > 0).map(([height]) => height);
    expect(shown[0]).toBeLessThan(FULL / 2);
    expect(shown.at(-1)).toBeGreaterThan(FULL);
    expect(shown).toEqual([...shown].sort((a, b) => a - b));
    expect(frames.at(-1)![1]).toBe(1);
  });

  it.each([
    ['level none', { motion: 'none' }],
    ['reduced motion', { motion: 'reduced' }],
    ['the system setting', { system: 'reduce' }],
  ] as const)('draws both charts at once under %s, and hides neither', async (_name, options) => {
    const page = await open({ ...options, before: watchBars });
    const { frames, draws } = await page.evaluate(async () => {
      await probe.rest(() => [seen.top.at(-1), seen.below.at(-1)]);
      probe.at('below').scrollIntoView({ block: 'center' });
      await probe.rest(() => seen.below.at(-1));
      return { frames: [...seen.top, ...seen.below], draws: app.draws };
    });
    expect(frames.length).toBeGreaterThan(10);
    expect(frames.every(([height, opacity]) => height > FULL && opacity === 1)).toBe(true);
    expect(draws).toEqual({ top: 1, below: 1 });
  });

  it('prints a chart that has not been in view', async () => {
    const page = await open();
    const opacity = () => page.evaluate(() => getComputedStyle(document.querySelector('#below [t0inview]')!).opacity);
    expect(await opacity()).toBe('0');
    await page.emulateMedia({ media: 'print' });
    expect(await opacity()).toBe('1');
  });
});
