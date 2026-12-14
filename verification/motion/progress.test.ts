// The width of the bar on its way to a new value. jsdom has no layout, so the specs of the component
// see the style and no width.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/progress';

declare const app: App;

/** The widths of the indicator, in a track of 400px, from just before `value` is set until it rests. */
const widths = (page: Page, value: number) =>
  page.evaluate((value) => {
    const indicator = probe.at('bar').querySelector('[data-slot="progress-indicator"]')!;
    const seen = probe.rest(() => Math.round(indicator.getBoundingClientRect().width * 10) / 10);
    app.value.set(value);
    return seen;
  }, value);

describeMotion('progress', () => buildPage('progress', ['projects/registry/styles/ui-sdk-nova/ui/progress/progress.ts']), ({ open }) => {
  it.each(['default', 'expressive'] as const)('glides to a new value and never passes it: %s', async (motion) => {
    const page = await open({ motion, speed: 6 });
    const seen = await widths(page, 70);
    expect(seen.at(0)).toBe(80);
    expect(seen.at(-1)).toBe(280);
    expect(seen.filter((width) => width > 82 && width < 278).length).toBeGreaterThan(3);
    expect(Math.max(...seen)).toBeLessThan(280.2);
  });

  it('turns back from the middle without a jump', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(async () => {
      const indicator = probe.at('bar').querySelector('[data-slot="progress-indicator"]')!;
      const width = () => indicator.getBoundingClientRect().width;
      app.value.set(100);
      while (width() < 150) await probe.drawn();
      const from = width();
      app.value.set(20);
      const after = await probe.rest(width);
      return { from, first: after[0]!, last: after.at(-1)! };
    });
    expect(seen.from).toBeLessThan(400);
    expect(Math.abs(seen.first - seen.from)).toBeLessThan(40);
    expect(seen.last).toBe(80);
  });

  it.each(['reduced', 'none', 'system'] as const)('is at the new value at once: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    expect((await widths(page, 70)).filter((width) => width !== 80)).toEqual([280]);
  });

  it('pops the track of the completion demo once, and not under reduced motion', async () => {
    const tracks = async (page: Page) =>
      page.evaluate(() => {
        const track = probe.at('bar').querySelector('[data-slot="progress-track"]')!;
        const seen = probe.record(() => Math.round(track.getBoundingClientRect().width), 2500);
        app.value.set(100);
        return seen;
      });
    const seen = await tracks(await open({ speed: 3 }));
    expect(Math.min(...seen)).toBeLessThan(395);
    expect(seen.at(-1)).toBe(400);
    expect(new Set(await tracks(await open({ motion: 'reduced' })))).toEqual(new Set([400]));
  });

  it('pops only once the bar has reached the end', async () => {
    const page = await open({ speed: 3 });
    const seen = await page.evaluate(() => {
      const [track, indicator] = ['track', 'indicator'].map((part) => probe.at('bar').querySelector(`[data-slot="progress-${part}"]`)!);
      const seen = probe.record(() => [track!, indicator!].map((part) => part.getBoundingClientRect().width), 2500);
      app.value.set(100);
      return seen;
    });
    const popped = seen.findIndex(([track]) => track! < 399);
    expect(popped).toBeGreaterThan(3);
    for (const [track, indicator] of seen.slice(popped)) expect(indicator! / track!).toBeGreaterThan(0.98);
  });
});
