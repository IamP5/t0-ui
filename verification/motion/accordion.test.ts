// The panel of the accordion as it opens and closes: the height moves and the content fades with it.
// jsdom has no layout and no transition, so the specs see neither.
import { expect, it } from 'vitest';

import { watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/accordion';

declare const app: App;

const source = () => buildPage('accordion', ['projects/registry/styles/ui-sdk-nova/ui/accordion/accordion.ts']);
const between = (values: readonly number[], low: number, high: number) => values.filter((value) => value > low && value < high);

describeMotion('accordion', source, ({ open }) => {
  it('is open and solid at load, and did not fade in', async () => {
    const page = await open();
    expect(await page.evaluate(() => [getComputedStyle(probe.at('panel-a')).opacity, probe.transitions('panel-a')])).toEqual(['1', []]);
  });

  it('moves the height and fades the content, from the keyboard, both ways', async () => {
    const page = await open({ speed: 4 });
    await page.focus('#trigger-b');
    const states = await watch(
      page,
      () => ['a', 'b'].map((id) => [probe.box(`panel-${id}`).height, Number(getComputedStyle(probe.at(`panel-${id}`)).opacity)] as const),
      () => page.keyboard.press('Enter'),
    );
    const full = states[0]![0]![0];
    for (const at of [0, 1]) {
      expect(between(states.map((state) => state[at]![0]), 2, full! - 2).length).toBeGreaterThan(2);
      expect(between(states.map((state) => state[at]![1]), 0.05, 0.95).length).toBeGreaterThan(2);
    }
    expect(states.at(-1)![1]).toEqual([full, 1]);
    expect(await page.evaluate(() => [app.open(), probe.at('panel-a').hidden])).toEqual([['b'], true]);
  });

  it('does not grow while one item trades places with another of the same height', async () => {
    // Slow, so the frame between the starts of the two panels, however late it is, is a small part of the way.
    const page = await open({ speed: 4 });
    const { heights, panel } = await page.evaluate(async () => {
      const panel = probe.box('panel-a').height;
      const read = probe.rest(() => document.querySelector('[data-slot="accordion"]')!.getBoundingClientRect().height);
      probe.at('trigger-b').click();
      return { heights: await read, panel };
    });
    // The panel that opens starts a frame later, and in WebKit two, so the height may dip for a moment.
    expect(Math.max(...heights) - heights[0]!).toBeLessThan(panel / 10);
    expect(heights[0]! - Math.min(...heights)).toBeLessThan(panel / 2);
    expect(Math.abs(heights.at(-1)! - heights[0]!)).toBeLessThan(0.5);
  });

  it('does not let the text be solid before the panel has its height', async () => {
    const page = await open({ speed: 4 });
    const ahead = await page.evaluate(async () => {
      const full = probe.box('panel-a').height;
      const read = probe.rest(() => [Number(getComputedStyle(probe.at('panel-b')).opacity), probe.box('panel-b').height / full] as const);
      probe.at('trigger-b').click();
      return Math.max(...(await read).filter(([, height]) => height > 0).map(([opacity, height]) => opacity - height));
    });
    expect(ahead).toBeLessThan(0.1);
  });

  it.each(['reduced', 'system'] as const)('gives the panel its height at once and fades it: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce', speed: 4 } : { motion, speed: 4 });
    const seen = await page.evaluate(async () => {
      const read = probe.rest(() => [probe.box('panel-b').height, Number(getComputedStyle(probe.at('panel-b')).opacity)] as const);
      const full = probe.box('panel-a').height;
      probe.at('trigger-b').click();
      return { full, states: await read };
    });
    expect(between(seen.states.map(([height]) => height), 0.5, seen.full - 0.5)).toEqual([]);
    expect(between(seen.states.map(([, opacity]) => opacity), 0.05, 0.95).length).toBeGreaterThan(2);
    expect(seen.states.at(-1)).toEqual([seen.full, 1]);
  });

  it('opens at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const opacities = await page.evaluate(async () => {
      probe.at('trigger-b').click();
      await probe.drawn();
      return [getComputedStyle(probe.at('panel-b')).opacity, probe.box('panel-b').height > 20, probe.transitions('panel-b')];
    });
    expect(opacities).toEqual(['1', true, []]);
  });
});
