// The panel of the tabs as the tab changes: the new one fades in and slides from the side of its tab,
// the old one is gone at once, and `t0AutoSize` moves the height. jsdom has no layout and no transition.
import { readFileSync } from 'node:fs';

import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

const source = () => buildPage('tabs', ['projects/registry/styles/ui-sdk-nova/ui/tabs/tabs.ts']);
const between = (values: readonly number[], low: number, high: number) => values.filter((value) => value > low && value < high);

/** Selects a tab and gives the place and the opacity of its panel until both stay the same, from the first frame it is shown. */
const enter = (page: Page, tab: string, panel: string) =>
  page.evaluate(
    async ([tab, panel]) => {
      const read = probe.rest(() => {
        const { x, y, width } = probe.box(panel!);
        return { x, y, shown: width > 0, opacity: Number(getComputedStyle(probe.at(panel!)).opacity) };
      });
      probe.at(tab!).click();
      return (await read).filter(({ shown }) => shown);
    },
    [tab, panel],
  );

it('measures the t0AutoSize wrapper that the demo, the docs and the agent page write', () => {
  const root = new URL('../../', import.meta.url);
  const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
  const wrapper = /t0AutoSize id="box" class="([^"]+)"/.exec(read('verification/motion/pages/tabs.ts'))![1]!;
  for (const path of ['projects/docs/src/app/examples/tabs/auto-height-demo.ts', 'projects/docs/content/components/tabs.md', 'projects/registry/src/agent/components/tabs.md'])
    expect(read(path), path).toContain(wrapper);
});

describeMotion('tabs panels', source, ({ open }) => {
  it('draws the first panel in place at load, and did not fade it in', async () => {
    const page = await open();
    expect(await page.evaluate(() => [getComputedStyle(probe.at('one')).opacity, getComputedStyle(probe.at('one')).transform, probe.transitions('one')])).toEqual(['1', 'none', []]);
  });

  // The left tab is the first one, and the last one right to left.
  it.each(['ltr', 'rtl'] as const)('comes in from the side of its tab, and fades in: %s', async (dir) => {
    const page = await open({ dir, speed: 4 });
    const sign = dir === 'ltr' ? 1 : -1;
    for (const [tab, panel, side] of [['tab-two', 'two', sign], ['tab-one', 'one', -sign]] as const) {
      const states = await enter(page, tab, panel);
      const end = states.at(-1)!;
      const offsets = states.map(({ x }) => (x - end.x) * side);
      expect(end.opacity).toBe(1);
      expect(Math.max(...offsets)).toBeGreaterThan(2);
      expect(Math.max(...offsets)).toBeLessThan(8.2);
      // The spring may pass its place by a part of a pixel.
      expect(Math.min(...offsets)).toBeGreaterThan(-1);
      expect(between(states.map(({ opacity }) => opacity), 0.05, 0.95).length).toBeGreaterThan(2);
      expect(new Set(states.map(({ y }) => y)).size).toBe(1);
    }
  });

  it('comes in from below or above in a vertical list', async () => {
    const page = await open({ speed: 4 });
    for (const [tab, panel, side] of [['tab-down', 'down', 1], ['tab-up', 'up', -1]] as const) {
      const states = await enter(page, tab, panel);
      const end = states.at(-1)!;
      expect(Math.max(...states.map(({ y }) => (y - end.y) * side))).toBeGreaterThan(2);
      expect(new Set(states.map(({ x }) => x)).size).toBe(1);
    }
  });

  // #one has `flex`, which would show the leaving panel again.
  it('never draws two panels under each other', async () => {
    const page = await open({ speed: 4 });
    const tops = await page.evaluate(async () => {
      const below = () => probe.box('below').y;
      const forward = probe.rest(below);
      probe.at('tab-two').click();
      const there = await forward;
      const back = probe.rest(below);
      probe.at('tab-one').click();
      return { there, back: await back };
    });
    expect(tops.there).toHaveLength(2);
    expect(tops.there[1]! - tops.there[0]!).toBe(80);
    expect(tops.back).toEqual([...tops.there].reverse());
  });

  it('leaves the panel of the last tab when the arrow keys run through the list', async () => {
    const page = await open({ speed: 4 });
    await page.focus('#tab-one');
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
    const end = await page.evaluate(() => probe.rest(() => ['one', 'two'].map((id) => [probe.at(id).hidden, getComputedStyle(probe.at(id)).opacity])).then((all) => all.at(-1)));
    expect(end).toEqual([[true, expect.any(String)], [false, '1']]);
  });

  it('moves the height of a t0AutoSize wrapper to the new panel, both ways', async () => {
    const page = await open({ speed: 4 });
    for (const [tab, from, to] of [['tab-large', 80, 240], ['tab-small', 240, 80]] as const) {
      const heights = await page.evaluate(async (tab) => {
        const read = probe.rest(() => probe.box('box').height);
        probe.at(tab).click();
        return read;
      }, tab);
      expect([heights[0], heights.at(-1)]).toEqual([from, to]);
      expect(between(heights, 82, 238).length).toBeGreaterThan(2);
      expect(Math.min(...heights)).toBeGreaterThan(79.9);
      expect(Math.max(...heights)).toBeLessThan(240.1);
    }
  });

  it.each(['ltr', 'rtl'] as const)('does not cut the panel as it slides into a t0AutoSize wrapper: %s', async (dir) => {
    const page = await open({ speed: 4, dir });
    for (const [tab, panel] of [['tab-large', 'large'], ['tab-small', 'small']] as const) {
      const room = await page.evaluate(
        async ([tab, panel]) => {
          const read = probe.rest(() => {
            const [box, own] = [probe.box('box'), probe.box(panel)];
            const cut = getComputedStyle(probe.at('box')).overflowX !== 'visible';
            return own.width && cut ? Math.min(own.x - box.x, box.x + box.width - own.x - own.width) : 0;
          });
          probe.at(tab).click();
          return Math.min(...(await read));
        },
        [tab, panel] as const,
      );
      expect(room).toBeGreaterThan(-0.5);
    }
  });

  it('gives a t0AutoSize wrapper the height of the new panel by the time its text is solid', async () => {
    const page = await open({ speed: 4 });
    const heights = await page.evaluate(async () => {
      const read = probe.rest(() => [Number(getComputedStyle(probe.at('large')).opacity), probe.box('box').height] as const);
      probe.at('tab-large').click();
      return (await read).filter(([opacity, height]) => height > 80 && opacity > 0.99).map(([, height]) => height);
    });
    expect(heights[0]).toBeGreaterThan(220);
  });

  it('fades the old panel out over the new one with the crossfade classes', async () => {
    const page = await open({ speed: 4 });
    const states = await page.evaluate(async () => {
      const read = probe.rest(() => ['first', 'second'].map((id) => [probe.box(id).height > 0, Number(getComputedStyle(probe.at(id)).opacity), probe.box(id).y] as const));
      probe.at('tab-second').click();
      return read;
    });
    const both = states.filter(([first, second]) => first![0] && second![0]);
    expect(both.length).toBeGreaterThan(2);
    expect(both.every(([first, second]) => first![2] === second![2])).toBe(true);
    expect(between(both.map(([first]) => first![1]), 0.05, 0.95).length).toBeGreaterThan(1);
    expect(states.at(-1)!.map(([shown]) => shown)).toEqual([false, true]);
  });

  it('does not make a box around it scroll sideways inside overflow-x-clip', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(async () => {
      const scroller = probe.at('scroller');
      const read = probe.rest(() => [probe.box('far').x, scroller.scrollWidth - scroller.clientWidth] as const);
      probe.at('tab-far').click();
      return read;
    });
    expect(seen.length).toBeGreaterThan(4);
    expect(Math.max(...seen.map(([, over]) => over))).toBe(0);
  });

  it.each(['reduced', 'system'] as const)('only fades: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce', speed: 4 } : { motion, speed: 4 });
    const states = await enter(page, 'tab-two', 'two');
    expect(new Set(states.map(({ x }) => x)).size).toBe(1);
    expect(between(states.map(({ opacity }) => opacity), 0.05, 0.95).length).toBeGreaterThan(2);
  });

  it('changes at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const seen = await page.evaluate(async () => {
      probe.at('tab-two').click();
      await probe.drawn();
      return [probe.box('one').height, probe.box('two').height, getComputedStyle(probe.at('two')).opacity, probe.transitions('two')];
    });
    expect(seen).toEqual([0, 160, '1', []]);
  });
});
