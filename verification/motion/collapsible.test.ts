// A collapsible with `motion-collapse` moves its height and fades its content. One without it opens
// in one frame, solid, as shadcn's does. jsdom has no layout and no transition.
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

const source = () => buildPage('collapsible', ['projects/registry/styles/ui-sdk-nova/ui/collapsible/collapsible.ts']);
const between = (values: readonly number[], low: number, high: number) => values.filter((value) => value > low && value < high);

describeMotion('collapsible', source, ({ open }) => {
  it('moves the height and fades the content with motion-collapse, both ways, from the keyboard', async () => {
    const page = await open({ speed: 4 });
    const read = () => page.evaluate(() => probe.rest(() => [probe.box('moving').height, Number(getComputedStyle(probe.at('moving')).opacity)] as const));
    await page.focus('#moves');
    for (const opens of [true, false]) {
      const seen = read();
      await page.keyboard.press('Enter');
      const states = await seen;
      const full = Math.max(...states.map(([height]) => height));
      expect(full).toBeGreaterThan(40);
      expect(between(states.map(([height]) => height), 2, full - 2).length).toBeGreaterThan(2);
      expect(between(states.map(([, opacity]) => opacity), 0.05, 0.95).length).toBeGreaterThan(2);
      expect(opens ? states.at(-1) : states.at(-1)![0]).toEqual(opens ? [full, 1] : 0);
      expect(await page.evaluate(() => probe.at('moving').hidden)).toBe(!opens);
    }
  });

  it('opens and closes at once without it, and is never faint', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(async () => {
      const read = () => probe.rest(() => [probe.box('plain').height, getComputedStyle(probe.at('plain')).opacity] as const);
      const opening = read();
      probe.at('jumps').click();
      const states = await opening;
      const closing = read();
      probe.at('jumps').click();
      return { states: [...states, ...(await closing)], ran: probe.transitions('plain') };
    });
    expect(new Set(seen.states.map(([height]) => height)).size).toBe(2);
    expect(new Set(seen.states.map(([, opacity]) => opacity))).toEqual(new Set(['1']));
    expect(seen.ran).toEqual([]);
  });

  it.each(['reduced', 'none'] as const)('gives the panel its height at once: %s', async (motion) => {
    const page = await open({ motion });
    const heights = await page.evaluate(async () => {
      const read = probe.rest(() => probe.box('moving').height);
      probe.at('moves').click();
      return read;
    });
    expect(heights).toHaveLength(2);
    expect(heights[1]).toBeGreaterThan(40);
  });
});
