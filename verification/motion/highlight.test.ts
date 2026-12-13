// The indicator of `t0Highlight` against the item it is on, in pixels. jsdom has no layout, so the
// spec sees a box of 0px.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { describeMotion } from './harness';
import type { App } from './pages/highlight';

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

describeMotion('highlight', 'highlight', ({ open }) => {
  it('is on the chosen item at load, and did not glide there', async () => {
    const page = await open();
    await page.evaluate(() => probe.wait(300));
    expect(await apart(page, 'toggled', 'b')).toBeLessThan(0.1);
    expect(await page.evaluate(() => [getComputedStyle(probe.at('toggled')).visibility, probe.transitions('toggled')])).toEqual(['visible', []]);
  });

  it.each(['ltr', 'rtl'] as const)('glides to the item chosen next: %s', async (dir) => {
    const page = await open({ dir, speed: 3 });
    const { lefts, from, to } = await page.evaluate(async () => {
      const left = () => probe.box('toggled').x;
      const [from, to] = [left(), probe.box('c').x];
      probe.at('c').click();
      return { lefts: await probe.rest(left), from, to };
    });
    expect(Math.sign(to - from)).toBe(dir === 'ltr' ? 1 : -1);
    const between = lefts.filter((left) => left > Math.min(from, to) + 2 && left < Math.max(from, to) - 2);
    expect(between.length).toBeGreaterThan(2);
    expect(await apart(page, 'toggled', 'c')).toBeLessThan(0.1);
  });

  it.each(['a render', 'a script or a font'])('follows a new size of the item at once, from %s', async (from) => {
    const page = await open();
    await page.evaluate(async (from) => {
      await probe.wait(100);
      probe.transitions('toggled');
      if (from === 'a render') app.pad.set(40);
      else probe.at('b').style.paddingInline = '40px';
      await probe.drawn();
    }, from);
    expect(await apart(page, 'toggled', 'b')).toBeLessThan(0.1);
    expect((await page.evaluate(() => probe.transitions('toggled'))).filter((property) => MOVES.includes(property))).toEqual([]);
  });

  it('follows the pointer, and goes when it leaves', async () => {
    const page = await open();
    const opacity = () => page.evaluate(async () => Number((await probe.rest(() => getComputedStyle(probe.at('hovered')).opacity)).at(-1)));
    await page.hover('#one');
    expect(await opacity()).toBe(1);
    expect(await apart(page, 'hovered', 'one')).toBeLessThan(0.1);
    await page.hover('#two');
    await page.evaluate(() => probe.rest(() => probe.box('hovered')));
    expect(await apart(page, 'hovered', 'two')).toBeLessThan(0.1);
    await page.mouse.move(5, 5);
    expect(await opacity()).toBe(0);
  });

  it('reads the resting box of an item in a popup that is still scaled', async () => {
    const page = await open();
    await page.evaluate(async () => {
      probe.at('menu').showPopover();
      probe.at('first').focus();
      await probe.drawn();
    });
    expect(await apart(page, 'focused', 'first')).toBeLessThan(0.1);
    await page.evaluate(async () => {
      app.scaled.set(false);
      await probe.drawn();
    });
    expect(await apart(page, 'focused', 'first')).toBeLessThan(0.1);
  });

  it.each(['reduced', 'none'] as const)('jumps to the item chosen next: %s', async (motion) => {
    const page = await open({ motion });
    const lefts = await page.evaluate(async () => {
      await probe.wait(100);
      probe.at('a').click();
      const seen = await probe.rest(() => [probe.box('toggled').x, Number(getComputedStyle(probe.at('toggled')).opacity)] as const);
      return { seen: seen.map(([left]) => left), opacities: seen.map(([, opacity]) => opacity), ends: [probe.box('b').x, probe.box('a').x] };
    });
    expect(lefts.seen.every((left) => lefts.ends.some((end) => Math.abs(end - left) < 0.2))).toBe(true);
    expect(await apart(page, 'toggled', 'a')).toBeLessThan(0.1);
    // Under reduced motion it fades in at its new place. At level none it is there.
    expect(Math.min(...lefts.opacities) < 1).toBe(motion === 'reduced');
  });
});
