// The indicator of the segmented control against the item it is behind, in pixels. jsdom has no
// layout, so the specs of the component see a box of 0px.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/segmented-control';

declare const app: App;

/** How far the edges of two elements are apart, at most. */
const apart = (page: Page, one: string, other: string) =>
  page.evaluate(
    ([one, other]) => {
      const [a, b] = [probe.at(one!).getBoundingClientRect(), probe.at(other!).getBoundingClientRect()];
      return Math.max(...(['left', 'top', 'width', 'height'] as const).map((edge) => Math.abs(a[edge] - b[edge])));
    },
    [one, other],
  );
const MOVES = ['transform', 'width', 'height'];
const source = () => buildPage('segmented-control', ['projects/registry/styles/ui-sdk-nova/ui/segmented-control/segmented-control.ts']);

describeMotion('segmented control', source, ({ open }) => {
  it('is behind the chosen item at load, and did not glide there', async () => {
    const page = await open();
    await page.evaluate(() => probe.wait(300));
    expect(await apart(page, 'pill', 'day')).toBeLessThan(0.1);
    expect(await apart(page, 'tall', 'top')).toBeLessThan(0.1);
    expect(await page.evaluate(() => [getComputedStyle(probe.at('pill')).visibility, probe.transitions('pill')])).toEqual(['visible', []]);
  });

  it.each(['ltr', 'rtl'] as const)('glides to the item an arrow key chooses, and takes its width: %s', async (dir) => {
    const page = await open({ dir, speed: 3 });
    await page.focus('#before');
    await page.keyboard.press('Tab');
    const { from, to } = await page.evaluate(() => ({ from: probe.box('pill').x, to: probe.box('week').x }));
    await page.keyboard.press(dir === 'ltr' ? 'ArrowRight' : 'ArrowLeft');
    await page.evaluate(() => probe.rest(() => probe.box('pill').x));
    expect(await page.evaluate(() => [app.range(), document.activeElement?.id])).toEqual(['week', 'week']);
    expect(Math.sign(to - from)).toBe(dir === 'ltr' ? 1 : -1);
    expect(await apart(page, 'pill', 'week')).toBeLessThan(0.1);
    expect(await page.evaluate(() => probe.transitions('pill'))).toEqual(expect.arrayContaining(['transform', 'width']));
  });

  it('passes through the places between two items', async () => {
    const page = await open({ speed: 6 });
    const { lefts, from, to } = await page.evaluate(async () => {
      const left = () => probe.box('pill').x;
      const [from, to] = [left(), probe.box('month').x];
      probe.at('month').click();
      return { lefts: await probe.rest(left), from, to };
    });
    expect(lefts.filter((left) => left > from + 2 && left < to - 2).length).toBeGreaterThan(2);
  });

  // A spring that passes its target would draw the indicator over the edge of the track.
  it.each(['default', 'expressive'] as const)('stays inside the track on the way to the last item: %s', async (motion) => {
    const page = await open({ motion, speed: 6 });
    const seen = await page.evaluate(async () => {
      const end = probe.at('month').getBoundingClientRect().right;
      const edges = probe.rest(() => probe.at('pill').getBoundingClientRect().right - end);
      probe.at('month').click();
      return edges;
    });
    expect(seen.length).toBeGreaterThan(4);
    expect(Math.max(...seen)).toBeLessThan(0.1);
  });

  it('is as faint as the chosen item when that one is disabled, and not for another disabled item', async () => {
    const page = await open();
    const opacity = () => page.evaluate(() => probe.rest(() => ['locked', 'locked-a'].map((id) => getComputedStyle(probe.at(id)).opacity)).then((all) => all.at(-1)));
    expect(await opacity()).toEqual(['1', '1']);
    await page.evaluate(() => app.off.set(true));
    expect(await opacity()).toEqual(['0.5', '0.5']);
    await page.evaluate(() => (app.off.set(false), app.itemOff.set(true)));
    expect(await opacity()).toEqual(['0.5', '0.5']);
  });

  it('glides down a column', async () => {
    const page = await open();
    await page.click('#bottom');
    await page.evaluate(() => probe.rest(() => probe.box('tall').y));
    expect(await apart(page, 'tall', 'bottom')).toBeLessThan(0.1);
    // The items of a column are as wide as the widest, so the indicator keeps its width.
    expect(await page.evaluate(() => Math.abs(probe.box('top').width - probe.box('bottom').width))).toBeLessThan(0.1);
  });

  it('is hidden while nothing is chosen', async () => {
    const page = await open();
    const seen = await page.evaluate(async () => {
      app.range.set(null);
      await probe.drawn();
      return getComputedStyle(probe.at('pill')).visibility;
    });
    expect(seen).toBe('hidden');
  });

  it('keeps every item inside the track', async () => {
    const page = await open();
    const inside = await page.evaluate(() =>
      ['day', 'week', 'month', 'top', 'bottom'].map((id) => {
        const [item, track] = [probe.at(id).getBoundingClientRect(), probe.at(id).parentElement!.getBoundingClientRect()];
        return item.left >= track.left && item.right <= track.right && item.top >= track.top && item.bottom <= track.bottom;
      }),
    );
    expect(inside).toEqual([true, true, true, true, true]);
  });

  it.each(['reduced', 'none', 'system'] as const)('jumps to the item chosen next: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const ends = [probe.box('day').x, probe.box('month').x];
      probe.at('month').click();
      return { lefts: await probe.rest(() => probe.box('pill').x), ends };
    });
    expect(seen.lefts.every((left) => seen.ends.some((end) => Math.abs(end - left) < 0.2))).toBe(true);
    expect(await apart(page, 'pill', 'month')).toBeLessThan(0.1);
  });

  // ui-sdk writes the direction `none` until the choice first moves. After that a new size glides, as in tabs.
  it('follows a new size of the chosen item at once, until the choice first moves', async () => {
    const page = await open();
    await page.evaluate(async () => {
      await probe.wait(100);
      probe.transitions('pill');
      app.pad.set(40);
      await probe.drawn();
    });
    const moved = (await page.evaluate(() => probe.transitions('pill'))).filter((property) => MOVES.includes(property));
    expect([moved, (await apart(page, 'pill', 'day')) < 0.1]).toEqual([[], true]);
  });
});
