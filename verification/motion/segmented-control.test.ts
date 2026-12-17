// The indicator of the segmented control against the item it is behind, in pixels. jsdom has no
// layout, so the specs of the component see a box of 0px.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { press, real, type Pointer } from './finger';
import { grab, watch } from './hand';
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

/** Whether the element lies inside the box of the scroller, at least this far from each end. */
const shown = (page: Page, id: string, scroller: string) =>
  page.evaluate(
    ([id, scroller]) => {
      const [item, view] = [probe.at(id!).getBoundingClientRect(), probe.at(scroller!).getBoundingClientRect()];
      return Math.min(item.left - view.left, view.right - item.right);
    },
    [id, scroller],
  );

describeMotion('segmented control', source, ({ engine, open }) => {
  const POINTERS: readonly Pointer[] = ['mouse', 'touch'];
  for (const pointer of POINTERS) {
    const sent = real(engine, pointer) ? pointer : `model of a ${pointer}`;
    it.each(['ltr', 'rtl'] as const)(`slides the indicator under a ${sent} from item to item, and chooses where it lets go, once: %s`, async (dir) => {
      const page = await open({ dir });
      const sign = dir === 'ltr' ? 1 : -1;
      const step = await page.evaluate(() => Math.abs(probe.box('week').x - probe.box('day').x));
      const finger = await press(page, engine, pointer, 'day');
      await finger.move(sign * step, 0, 6);
      await page.evaluate(() => probe.rest(() => probe.box('pill').x));
      // The indicator is behind the item under the finger, a little smaller, and nothing is chosen yet.
      const held = await page.evaluate(() => [probe.box('pill'), probe.box('week')]);
      expect(Math.abs(held[0]!.x + held[0]!.width / 2 - (held[1]!.x + held[1]!.width / 2))).toBeLessThan(1);
      expect(held[0]!.width).toBeLessThan(held[1]!.width);
      expect(await page.evaluate(() => [app.range(), app.changes()])).toEqual(['day', 0]);
      await finger.move(sign * step * 3, 0, 6);
      // From the release on, it only grows to its size: it does not head back to the item it came from.
      const lefts = await watch(page, () => probe.box('pill').x, () => finger.release());
      expect(Math.min(...lefts.map((left) => sign * (left - lefts[0]!)))).toBeGreaterThan(-1);
      expect(await page.evaluate(() => [app.range(), app.changes()])).toEqual(['month', 1]);
      expect(await apart(page, 'pill', 'month')).toBeLessThan(0.1);
    });

    it(`puts the indicator back when the parent keeps its value after a drag of a ${sent}`, async () => {
      const page = await open();
      const finger = await press(page, engine, pointer, 'one');
      await finger.move(80, 0, 6);
      await finger.release();
      await page.evaluate(() => probe.rest(() => probe.box('kept-pill').x));
      expect(await apart(page, 'kept-pill', 'one')).toBeLessThan(0.1);
      expect(await page.evaluate(() => [probe.at('one').getAttribute('aria-checked'), app.asked()])).toEqual(['true', 1]);
    });
  }

  it('shrinks the indicator while the chosen item is pressed, and not for another item', async () => {
    const page = await open({ speed: 3 });
    const width = () => page.evaluate(() => probe.rest(() => probe.box('pill').width).then((all) => all.at(-1)!));
    const rest = await width();
    await page.hover('#day');
    await page.mouse.down();
    expect(await width()).toBeLessThan(rest - 1);
    await page.mouse.up();
    expect(await width()).toBe(rest);
    // Space presses the chosen item too.
    await page.focus('#day');
    await page.keyboard.down(' ');
    expect(await width()).toBeLessThan(rest - 1);
    await page.keyboard.up(' ');
    expect(await width()).toBe(rest);
    await page.hover('#month');
    await page.mouse.down();
    const seen = await watch(page, () => probe.box('pill').width, () => page.evaluate(() => probe.wait(200)));
    expect(Math.min(...seen)).toBe(rest);
    await page.mouse.up();
  });

  it.each(['reduced', 'none'] as const)('does not shrink the indicator under a press: %s', async (motion) => {
    const page = await open({ motion });
    const width = () => page.evaluate(() => probe.rest(() => probe.box('pill').width).then((all) => all.at(-1)!));
    const rest = await width();
    await page.hover('#day');
    await page.mouse.down();
    expect(await width()).toBe(rest);
    await page.mouse.up();
  });

  it('turns a gliding indicator around when a drag catches it halfway, and chooses once', async () => {
    const page = await open({ speed: 6 });
    await page.click('#month');
    const { from, to } = await page.evaluate(() => ({ from: probe.box('day').x, to: probe.box('month').x }));
    await page.waitForFunction((at) => probe.box('pill').x > at, from + (to - from) / 3);
    const hand = await grab(page, 'month');
    await hand.move(-(to - from), 0);
    await hand.release();
    await page.evaluate(() => probe.rest(() => probe.box('pill').x));
    expect(await page.evaluate(() => [app.range(), app.changes()])).toEqual(['day', 2]);
    expect(await apart(page, 'pill', 'day')).toBeLessThan(0.1);
  });

  it('goes back with Escape in the middle of a drag, and chooses nothing', async () => {
    const page = await open();
    const hand = await grab(page, 'day');
    await hand.move(200, 0);
    await page.keyboard.press('Escape');
    await hand.release();
    await page.evaluate(() => probe.rest(() => probe.box('pill').x));
    expect(await page.evaluate(() => [app.range(), app.changes()])).toEqual(['day', 0]);
    expect(await apart(page, 'pill', 'day')).toBeLessThan(0.1);
  });

  // A finger that moves up and down scrolls the page, which takes the pointer from the control.
  it.skipIf(engine !== 'chromium')('lets a finger on the chosen item scroll the page, and puts the indicator back', async () => {
    const page = await open({ viewport: { width: 400, height: 500 } });
    const finger = await press(page, engine, 'touch', 'day');
    await finger.move(4, -120, 8);
    await finger.release();
    await page.evaluate(() => probe.rest(() => probe.box('pill').x));
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(20);
    expect(await page.evaluate(() => [app.range(), app.changes()])).toEqual(['day', 0]);
    expect(await apart(page, 'pill', 'day')).toBeLessThan(0.1);
  });

  it.each(['ltr', 'rtl'] as const)('scrolls a control too long for its place, with the chosen item in view from the start: %s', async (dir) => {
    const page = await open({ dir });
    // At first it is at the chosen item at once: nothing between where it starts and where it rests.
    const scrolls = await page.evaluate(() => probe.rest(() => probe.at('long').scrollLeft));
    expect(scrolls.filter((at) => at !== 0 && at !== scrolls.at(-1))).toEqual([]);
    expect(await page.evaluate(() => probe.at('long').hasAttribute('data-overflowing'))).toBe(true);
    expect(await shown(page, 'sat', 'long')).toBeGreaterThan(0);
    expect(await apart(page, 'long-pill', 'sat')).toBeLessThan(0.1);
    // The edges fade: the mask is drawn while it scrolls.
    expect(await page.evaluate(() => getComputedStyle(probe.at('long')).maskImage)).toContain('gradient');
    await page.focus('#sat');
    for (let i = 0; i < 5; i++) await page.keyboard.press(dir === 'ltr' ? 'ArrowLeft' : 'ArrowRight');
    await page.evaluate(() => probe.rest(() => [probe.at('long').scrollLeft, probe.box('long-pill').x]));
    expect(await page.evaluate(() => probe.at('mon').getAttribute('aria-checked'))).toBe('true');
    expect(await shown(page, 'mon', 'long')).toBeGreaterThan(0);
    expect(await apart(page, 'long-pill', 'mon')).toBeLessThan(0.1);
    // A control that fits draws no mask.
    expect(await page.evaluate(() => [probe.at('range').hasAttribute('data-overflowing'), getComputedStyle(probe.at('range')).maskImage])).toEqual([false, 'none']);
  });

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
