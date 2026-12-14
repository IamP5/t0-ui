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
    const page = await open({ dir, speed: 6 });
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

  // A row under a branch that opens moves by less than a pixel in a frame.
  it.each([1, 6])('stays on an item that something else moves, at speed %s', async (speed) => {
    const page = await open({ speed });
    await page.evaluate(() => probe.wait(100));
    for (const above of [33, 0]) {
      const seen = await page.evaluate((above) => {
        app.above.set(above);
        const top = (id: string) => probe.at(id).getBoundingClientRect().top;
        return probe.rest(() => [top('below'), Math.abs(top('below') - top('pushed'))] as const);
      }, above);
      expect(seen.length).toBeGreaterThan(5);
      expect(Math.max(...seen.map(([, off]) => off))).toBeLessThan(0.1);
    }
  });

  it('is never more than one item behind a held arrow key, and glides again after it', async () => {
    const page = await open();
    const behind = await page.evaluate(async () => {
      const read = () => Math.abs(probe.box('listed').y - probe.box(app.on()).y);
      const reading = probe.roll(read);
      for (let row = 2; row < 12; row++) {
        app.on.set(`r${row}`);
        await probe.wait(33);
      }
      return reading.stop();
    });
    expect(Math.max(...behind)).toBeLessThanOrEqual(32);
    expect(behind.at(-1)).toBe(0);
    const tops = await page.evaluate(() => {
      app.on.set('r8');
      return probe.rest(() => probe.box('listed').y);
    });
    expect(tops.length).toBeGreaterThan(4);
  });

  it('does not go back by a row when the list scrolls to the next item', async () => {
    const page = await open({ speed: 6 });
    const { tops, from, to } = await page.evaluate(async () => {
      app.on.set('r4');
      await probe.rest(() => probe.box('listed').y);
      const reading = probe.roll(() => probe.box('listed').y);
      const from = probe.box('listed').y;
      app.on.set('r5');
      probe.at('list').scrollTop = 32;
      await probe.drawn();
      return { tops: await reading.stop(), from, to: probe.box('r5').y };
    });
    // The fifth and the sixth item are both the last one in view.
    expect(to).toBe(from);
    for (const top of tops) expect(Math.abs(top - from)).toBeLessThan(1);
  });

  it('glides from where the last scroll of a person left it', async () => {
    const page = await open({ speed: 6 });
    const tops = await page.evaluate(async () => {
      await probe.wait(100);
      probe.at('list').scrollTop = 20;
      await probe.wait(100);
      app.on.set('r3');
      return probe.rest(() => probe.box('listed').y - probe.box('r1').y);
    });
    expect([tops[0], tops.at(-1)]).toEqual([0, 64]);
    expect([...tops].sort((a, b) => a - b)).toEqual(tops);
    expect(tops.length).toBeGreaterThan(4);
  });

  it('jumps when the list has other items, as after a filter', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      // The item it was on is now at another place, and then not in the list.
      const read = () => (document.getElementById(app.on()) ? probe.box('listed').y - probe.box(app.on()).y : undefined);
      app.rows.set(['r5', 'r6', 'r7', 'r1']);
      app.on.set('r6');
      const moved = await probe.rest(read);
      app.rows.set(['r8', 'r9', 'r10']);
      app.on.set('r10');
      return [moved, await probe.rest(read)];
    });
    for (const places of seen) expect(places.slice(1)).toEqual([0]);
  });
});
