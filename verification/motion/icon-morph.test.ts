// The icon morph in a real browser: where the ends of each line are in the first state, on the way
// and in the second one. The lines are separate, so a wrong move shows as a check with a gap or a
// cross that is not in the middle. jsdom has no geometry of an SVG.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/icon-morph';

declare const app: App;
declare global {
  var endsOf: (id: string) => number[][];
}

const source = () => buildPage('icon-morph', ['icon-morph', 'button'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));

/** Puts `endsOf(id)` on the page: x and y of the start and of the end of each line, in units of the grid. */
async function measure(page: Page): Promise<void> {
  await page.evaluate(() => {
    globalThis.endsOf = (id) => {
      const icon = probe.at(id);
      const box = icon.getBoundingClientRect();
      const grid = ({ x, y }: DOMPoint) => [((x - box.x) / box.width) * 24, ((y - box.y) / box.height) * 24];
      return [...icon.querySelectorAll('path')].map((line) => {
        const matrix = line.getScreenCTM()!;
        const { strokeDasharray, strokeDashoffset } = getComputedStyle(line);
        const drawn = (parseFloat(strokeDasharray) || Infinity) - (parseFloat(strokeDashoffset) || 0);
        const points = [0, Math.min(line.getTotalLength(), drawn)].map((at) => line.getPointAtLength(at));
        return points.flatMap((point) => grid(point.matrixTransform(matrix))).map((value) => Math.round(value * 100) / 100);
      });
    };
  });
}
const near = (seen: readonly number[][], expected: readonly number[][], within = 0.12) => {
  expect(seen.map((line) => line.length)).toEqual(expected.map((line) => line.length));
  const off = seen.flatMap((line, i) => line.map((value, j) => Math.abs(value - expected[i]![j]!)));
  expect(Math.max(...off), JSON.stringify(seen)).toBeLessThan(within);
};

const c = 8 * Math.SQRT1_2;
const p = 7 * Math.SQRT1_2;
// The start and the end of each line. A line may be drawn from either end.
const SECOND = {
  'menu-close': [
    [12 - c, 12 - c, 12 + c, 12 + c],
    [4, 12, 20, 12],
    [12 - c, 12 + c, 12 + c, 12 - c],
  ],
  'plus-minus': [
    [5, 12, 19, 12],
    [19, 12, 5, 12],
  ],
  'plus-close': [
    [12 - p, 12 - p, 12 + p, 12 + p],
    [12 + p, 12 - p, 12 - p, 12 + p],
  ],
  'play-pause': [
    [8.5, 4.5, 8.5, 19.5],
    [15.5, 12, 15.5, 4.5],
    [15.5, 12, 15.5, 19.5],
  ],
  'chevron-down-up': [
    [6, 15, 12, 9],
    [18, 15, 12, 9],
  ],
  'arrow-right-check': [
    [5, 12, 5, 12],
    [9.5, 17, 19.4, 7.1],
    [9.5, 17, 4.5, 12],
  ],
} as const;
const pairs = Object.keys(SECOND) as (keyof typeof SECOND)[];

describeMotion('icon morph', source, ({ open }) => {
  it('ends with each line in its place in the second state, and comes back', async () => {
    const page = await open({ motion: 'none' });
    await measure(page);
    const read = () => page.evaluate((pairs) => pairs.map((pair) => endsOf(pair)), pairs);
    const first = await read();
    near(first[0]!, [
      [4, 5, 20, 5],
      [4, 12, 20, 12],
      [4, 19, 20, 19],
    ]);
    await page.evaluate(() => app.second.set(true));
    await page.evaluate(() => probe.drawn());
    const second = await read();
    pairs.forEach((pair, i) => near(second[i]!, SECOND[pair].map((line) => [...line])));
    expect(await page.evaluate(() => [...probe.at('menu-close').querySelectorAll('path')].map((line) => getComputedStyle(line).opacity))).toEqual(['1', '0', '1']);
    await page.evaluate(() => app.second.set(false));
    await page.evaluate(() => probe.drawn());
    expect(await read()).toEqual(first);
  });

  it('moves each line over places in between, and never past its place', async () => {
    const page = await open({ motion: 'expressive', speed: 6 });
    await measure(page);
    const seen = await page.evaluate(async () => {
      const read = probe.rest(() => endsOf('menu-close')[0]!);
      app.second.set(true);
      return read;
    });
    expect(seen.length).toBeGreaterThan(5);
    near([seen[0]!, seen.at(-1)!], [[4, 5, 20, 5], SECOND['menu-close'][0].slice()]);
    const heights = seen.map(([, startY, , endY]) => (startY! + endY!) / 2);
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
    expect(Math.max(...heights)).toBeLessThan(12.01);
    const slopes = seen.map(([, startY, , endY]) => endY! - startY!);
    expect(Math.max(...slopes)).toBeLessThan(2 * c + 0.05);
  });

  // Two lines that cross on the way draw a third sign between the two.
  it('keeps the lines of the arrow and of the triangle joined at the tip, and crosses none of them', async () => {
    const page = await open({ speed: 6 });
    await measure(page);
    const seen = await page.evaluate(async () => {
      const opacity = () => Number(getComputedStyle(probe.at('arrow-right-check').querySelector('path')!).opacity);
      const read = probe.rest(() => ({ arrow: endsOf('arrow-right-check'), play: endsOf('play-pause'), shaft: opacity() }));
      app.second.set(true);
      return read;
    });
    expect(seen.length).toBeGreaterThan(5);
    near(seen[0]!.arrow, [
      [5, 12, 19, 12],
      [19, 12, 12, 5],
      [19, 12, 12, 19],
    ]);
    near(seen.at(-1)!.arrow, SECOND['arrow-right-check'].map((line) => [...line]));
    near(seen.at(-1)!.play, SECOND['play-pause'].map((line) => [...line]));
    for (const { arrow, play, shaft } of seen) {
      for (const [, upper, lower] of [arrow, play]) {
        expect(Math.hypot(upper![0]! - lower![0]!, upper![1]! - lower![1]!)).toBeLessThan(0.1);
        // Both legs leave the tip to their own side, so they meet nowhere else.
        const side = (upper![2]! - upper![0]!) * (lower![3]! - lower![1]!) - (upper![3]! - upper![1]!) * (lower![2]! - lower![0]!);
        expect(side).toBeLessThan(0.1);
      }
      // The shaft ends to the left of the tip, or is gone.
      if (shaft > 0.05) expect(arrow[0]![2]!).toBeLessThan(arrow[1]![0]! + 0.1);
    }
    expect(seen.at(-1)!.shaft).toBe(0);
  });

  it('turns back in the middle from where the line is', async () => {
    const page = await open({ speed: 4 });
    await measure(page);
    const { reached, back } = await page.evaluate(async () => {
      const height = () => {
        const [, startY, , endY] = endsOf('menu-close')[0]!;
        return (startY! + endY!) / 2;
      };
      app.second.set(true);
      while (height() < 7) await probe.drawn();
      const reached = height();
      const back = probe.rest(height);
      app.second.set(false);
      return { reached, back: await back };
    });
    expect(reached).toBeLessThan(12);
    expect(Math.max(...back)).toBeLessThan(reached + 2);
    expect(back.at(-1)).toBeCloseTo(5, 1);
  });

  it.each(['reduced', 'none'] as const)('puts the lines in their place at once: %s', async (motion) => {
    const page = await open({ motion, speed: motion === 'none' ? undefined : 3 });
    await measure(page);
    const seen = await page.evaluate(async () => {
      const ends = probe.rest(() => [...endsOf('menu-close'), ...endsOf('arrow-right-check')]);
      const fades = probe.rest(() => getComputedStyle(probe.at('menu-close').querySelectorAll('path')[1]!).opacity);
      app.second.set(true);
      return { ends: await ends, fades: await fades };
    });
    expect(seen.ends).toHaveLength(2);
    if (motion === 'none') expect(seen.fades).toEqual(['1', '0']);
    else expect(seen.fades.length).toBeGreaterThan(3);
  });

  it('takes the size of an icon in a button', async () => {
    const page = await open();
    expect(await page.evaluate(() => [probe.box('in-button').width, probe.box('menu-close').width])).toEqual([16, 240]);
  });

  it('draws the pair of the docs page as an arrow to the top right', async () => {
    const page = await open();
    await measure(page);
    const tip = [12 + p, 12 - p];
    near(await page.evaluate(() => endsOf('own')), [
      [12 - p, 12 + p, ...tip],
      [12 - p, 12 - p, ...tip],
      [12 + p, 12 + p, ...tip],
    ]);
  });
});
