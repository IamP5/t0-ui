// The panel of the accordion as it opens and closes: the height moves and the content fades with it.
// jsdom has no layout and no transition, so the specs see neither.
import { expect, it } from 'vitest';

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
    const read = () => page.evaluate(() => probe.rest(() => ['a', 'b'].map((id) => [probe.box(`panel-${id}`).height, Number(getComputedStyle(probe.at(`panel-${id}`)).opacity)] as const)));
    await page.focus('#trigger-b');
    const seen = read();
    await page.keyboard.press('Enter');
    const states = await seen;
    const [full] = states[0]![0];
    for (const at of [0, 1]) {
      expect(between(states.map((state) => state[at]![0]), 2, full! - 2).length).toBeGreaterThan(2);
      expect(between(states.map((state) => state[at]![1]), 0.05, 0.95).length).toBeGreaterThan(2);
    }
    expect(states.at(-1)![1]).toEqual([full, 1]);
    expect(await page.evaluate(() => [app.open(), probe.at('panel-a').hidden])).toEqual([['b'], true]);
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
