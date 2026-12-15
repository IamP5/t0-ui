// The ruler under its mark: what is on the mark is read from where the numbers are on the page, so a
// ruler that scrolls to the wrong place and a tick that is drawn beside its number both fail.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';
import { grab, watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/ruler-slider';

declare global {
  /** The number under the mark, with a fraction where the mark is between two ticks. */
  var under: (id: string) => number;
}

const under = (page: Page, id = 'ruler') => page.evaluate((id) => under(id), id);
/** Waits until the ruler rests. A slow glide stays on one pixel for many frames, so the ruler itself says it. */
const still = async (page: Page, id = 'ruler') => {
  await page.evaluate(() => probe.drawn());
  await page.waitForFunction((id) => !probe.at(id).querySelector('[data-scrolling]'), id);
};
/** What is under the mark when the ruler rests. */
const end = (page: Page, id = 'ruler') => still(page, id).then(() => under(page, id));
/** What is under the mark in each frame, from before `act` until the ruler rests. */
const scroll = (page: Page, act: () => Promise<unknown>, id = 'ruler') =>
  watch(page, (id: string) => under(id), () => act().then(() => still(page, id)), id);
const value = (page: Page) => page.evaluate(() => (app as App).value());
const commits = (page: Page) => page.evaluate(() => [...(app as App).commits]);
const focus = (page: Page, id = 'ruler') => page.evaluate((id) => probe.at(id).querySelector('input')!.focus(), id);
/** The places between two numbers, without the ends. */
const between = (path: readonly number[], a: number, b: number) => path.filter((at) => at > Math.min(a, b) + 0.5 && at < Math.max(a, b) - 0.5);
const settled = (page: Page, count = 1) => page.waitForFunction((count) => (app as App).commits.length >= count, count);

const source = () => buildPage('ruler-slider', ['projects/registry/styles/ui-sdk-nova/ui/ruler-slider/ruler-slider.ts']);

describeMotion('t0RulerSlider', source, ({ engine, open: openPage }) => {
  const open = async (options?: Parameters<typeof openPage>[0]) => {
    const page = await openPage(options);
    await page.evaluate(() => {
      globalThis.under = (id) => {
        const root = probe.at(id);
        const middle = (el: Element) => {
          const { left, width } = el.getBoundingClientRect();
          return left + width / 2;
        };
        const mark = middle(root.querySelector('[data-slot="ruler-slider-indicator"]')!);
        const numbers = [...root.querySelectorAll('[data-slot="ruler-slider-label"]')].map((el) => ({ at: middle(el), value: Number(el.textContent) }));
        const [first, last] = [numbers[0]!, numbers.at(-1)!];
        return Math.round((first.value + ((mark - first.at) / (last.at - first.at)) * (last.value - first.value)) * 10) / 10;
      };
    });
    return page;
  };

  it('starts with its value under the mark, in the middle of the track', async () => {
    const page = await open({ speed: 8 });
    expect(await under(page)).toBe(50);
    const [track, mark] = await page.evaluate(() => [probe.box('track'), probe.box('mark')]);
    expect(Math.abs(mark.x + mark.width / 2 - (track.x + track.width / 2))).toBeLessThan(0.2);
    // A form writes the first value after the first render, and the ruler does not glide to it.
    expect(await under(page, 'model')).toBe(75);
  });

  it('draws a tall tick on every number', async () => {
    const page = await open();
    const seen = await page.evaluate(() => {
      const root = probe.at('ruler');
      const ticks = root.querySelector('[data-slot="ruler-slider-ticks"]')!;
      const box = ticks.getBoundingClientRect();
      const { left, width } = root.querySelector('[data-slot="ruler-slider-label"]')!.getBoundingClientRect();
      const style = getComputedStyle(ticks);
      return { offset: left + width / 2 - box.left, length: box.width, sizes: style.backgroundSize.split(',').map((size) => parseFloat(size)) };
    });
    expect(Math.abs(seen.offset - 0.5)).toBeLessThan(0.3);
    // 100 steps of 10px, and the width of the last tick.
    expect(seen.length).toBeCloseTo(1001, 0);
    expect(seen.sizes).toEqual([100, 50, 10]);
  });

  it('sets the value as it scrolls, and commits once on a tick', async () => {
    const page = await open();
    const viewport = page.locator('#ruler [data-slot="ruler-slider-viewport"]');
    const path = await scroll(page, async () => {
      // 43px are 4.3 ticks.
      await viewport.evaluate((el) => el.scrollBy(43, 0));
      await settled(page);
    });
    expect(path.at(-1)).toBe(54);
    expect(await value(page)).toBe(54);
    expect((await commits(page)).map((commit) => (commit as unknown[]).slice(0, 2))).toEqual([[54, 'drag']]);
    expect(await page.evaluate(() => (app as App).touches)).toBe(1);
  });

  it.skipIf(engine === 'webkit')('scrolls with a trackpad, and leaves a vertical wheel to the page', async () => {
    const page = await open();
    const { x, y } = await page.evaluate(() => probe.box('track'));
    await page.mouse.move(x + 40, y + 20);
    await page.mouse.wheel(0, 120);
    await page.waitForFunction(() => scrollY > 60);
    expect(await value(page)).toBe(50);
    await page.evaluate(() => probe.rest(() => scrollY));
    await page.evaluate(() => scrollTo(0, 0));
    await page.evaluate(() => probe.drawn());
    await page.mouse.move(x + 41, y + 20);
    await page.mouse.wheel(-200, 0);
    await settled(page);
    await still(page);
    expect([await value(page), await under(page)]).toEqual([30, 30]);
    expect(await commits(page)).toHaveLength(1);
  });

  it('glides to a press, which brings the tick there under the mark', async () => {
    const page = await open({ speed: 4 });
    const { x, y, width } = await page.evaluate(() => probe.box('track'));
    const path = await scroll(page, () => page.mouse.click(x + width / 2 + 102, y + 10));
    expect(path.at(-1)).toBe(60);
    expect(between(path, 50, 60).length).toBeGreaterThan(2);
    expect(await commits(page)).toEqual([[60, 'track-press', 'mouse']]);
    // The keys go on from there, and a press draws no focus ring.
    expect(await page.evaluate(() => document.activeElement!.getAttribute('aria-label'))).toBe('Place');
    await page.keyboard.press('ArrowRight');
    expect(await value(page)).toBe(61);
  });

  it('follows the mouse with no delay, and stops on a tick', async () => {
    const page = await open({ speed: 8 });
    const hand = await grab(page, 'track');
    await hand.move(-83);
    // The mouse holds the place it took: 8.3 ticks on.
    expect(await under(page)).toBeCloseTo(58.3, 1);
    expect(await value(page)).toBe(58);
    expect(await page.evaluate(() => probe.at('track').hasAttribute('data-scrolling'))).toBe(true);
    await hand.wait(200);
    await hand.release();
    expect(await end(page)).toBe(58);
    expect(await commits(page)).toEqual([[58, 'drag', 'mouse']]);
    expect(await page.evaluate(() => probe.at('track').hasAttribute('data-scrolling'))).toBe(false);
  });

  it('goes on after a flick, slows down evenly and stops on a tick', async () => {
    const page = await open({ speed: 2 });
    const hand = await grab(page, 'track');
    await hand.move(-60, 0, { ms: 150 });
    const path = await scroll(page, async () => {
      await hand.release();
      await settled(page);
    });
    const last = path.at(-1)!;
    expect(last).toBeGreaterThan(60);
    expect(Number.isInteger(last)).toBe(true);
    expect(path.every((at, index) => at >= (path[index - 1] ?? 0))).toBe(true);
    expect(await value(page)).toBe(last);
    expect(await commits(page)).toHaveLength(1);
  });

  it('ends a flick at the last tick, and does not crawl over it', async () => {
    const page = await open({ speed: 2 });
    const hand = await grab(page, 'track');
    await hand.move(-60, 0, { ms: 150 });
    const path = await watch(page, () => [under('ruler'), (app as App).commits.length] as const, async () => {
      await hand.release();
      await still(page);
    });
    const [last] = path.at(-1)!;
    const left = last - path.find(([, saved]) => saved)![0];
    // The value is saved as the last tick begins, and the ruler glides over that tick.
    expect(left).toBeGreaterThan(0.1);
    expect(left).toBeLessThanOrEqual(1);
  });

  it('stops a flick under a press, and a key takes over from one', async () => {
    const page = await open({ speed: 8 });
    const first = await grab(page, 'track');
    await first.move(-60, 0, { ms: 60 });
    await first.release();
    await page.waitForFunction(() => under('ruler') > 58);
    const second = await grab(page, 'track');
    await second.move(0.1, 0);
    const held = await under(page);
    await page.evaluate(() => probe.wait(100));
    expect(await under(page)).toBe(held);
    await second.move(-40, 0, { ms: 40 });
    await second.release();
    await page.waitForFunction((held) => under('ruler') > held + 5, held);
    await page.keyboard.press('Home');
    expect(await end(page)).toBe(0);
    expect(await value(page)).toBe(0);
  });

  it('puts the value back when Escape ends a drag', async () => {
    const page = await open();
    const hand = await grab(page, 'track');
    await hand.move(-80);
    expect(await value(page)).toBe(58);
    await page.keyboard.press('Escape');
    expect(await end(page)).toBe(50);
    await hand.release();
    expect([await value(page), await commits(page)]).toEqual([50, []]);
  });

  it('goes back to the value the app keeps when it refuses a change', async () => {
    const page = await open();
    await page.evaluate(() => ((app as App).refuse = true));
    const hand = await grab(page, 'track');
    await hand.move(-80);
    expect(await under(page)).toBe(58);
    await hand.wait(200);
    await hand.release();
    expect(await end(page)).toBe(50);
    expect([await value(page), await commits(page)]).toEqual([50, []]);
  });

  it('glides to a key and to a value the app sets, from where it is', async () => {
    const page = await open({ speed: 4 });
    await focus(page);
    const path = await scroll(page, () => page.keyboard.press('PageUp'));
    expect(path.at(-1)).toBe(60);
    expect(between(path, 50, 60).length).toBeGreaterThan(2);
    await page.evaluate(() => (app as App).value.set(100));
    await page.waitForFunction(() => under('ruler') > 70);
    const turn = await page.evaluate(async () => {
      const from = under('ruler');
      (app as App).value.set(0);
      await probe.drawn();
      return { from, to: under('ruler') };
    });
    expect(turn.to).toBeGreaterThan(turn.from - 35);
    expect(await end(page)).toBe(0);
    // The scroll of a glide is not one of a person.
    expect(await page.evaluate(() => [...new Set((app as App).reasons)])).toEqual(['step-key']);
  });

  it('grows the mark while a person moves the ruler, and not for a key', async () => {
    const page = await open({ speed: 4 });
    const height = () => page.evaluate(() => probe.box('mark').height);
    await focus(page);
    const heights = await watch(page, () => probe.box('mark').height, () => page.keyboard.press('PageUp').then(() => still(page)));
    expect(new Set(heights)).toEqual(new Set([28]));
    const hand = await grab(page, 'track');
    await hand.move(-40);
    await page.waitForFunction(() => probe.box('mark').height > 31);
    await hand.wait(200);
    await hand.release();
    await page.waitForFunction(() => probe.box('mark').height === 28);
    expect(await height()).toBe(28);
  });

  it('keeps its place when a list is put in another order', async () => {
    const page = await open({ speed: 8 });
    const places = () => page.evaluate(() => ['a', 'b', 'c'].map((id) => under(id)));
    await page.evaluate(() => (app as App).order.set(['c', 'a', 'b']));
    await page.evaluate(() => probe.drawn());
    expect(await places()).toEqual([50, 50, 50]);
    // A script of the page that moves it renders nothing, so the place comes back with the press.
    await page.evaluate(() => probe.at('list').prepend(probe.at('a')));
    const hand = await grab(page, await page.evaluate(() => {
      const { x, y } = probe.box('a');
      return { x: x + 160, y: y + 10 };
    }));
    await hand.move(-20);
    expect(await under(page, 'a')).toBe(52);
    await hand.wait(200);
    await hand.release();
    expect(await end(page, 'a')).toBe(52);
    expect(await page.evaluate(() => probe.at('a').querySelector('input')!.valueAsNumber)).toBe(52);
  });

  it('lets go when it is disabled under the hand', async () => {
    const page = await open({ speed: 8 });
    const hand = await grab(page, 'track');
    await hand.move(-43);
    expect(await value(page)).toBe(54);
    await page.evaluate(() => (app as App).disabled.set(true));
    expect(await end(page)).toBe(54);
    // As the slider of ui-sdk: what the drag set until then is saved.
    expect(await commits(page)).toHaveLength(1);
    await hand.move(-100);
    expect([await value(page), await under(page)]).toEqual([54, 54]);
    await hand.release();
    expect([await value(page), await end(page), (await commits(page)).length]).toEqual([54, 54, 1]);
  });

  it('leaves a glide alone when the page is scrolled over it with a hand that is not straight', async () => {
    const page = await open();
    await page.evaluate(() => (app as App).value.set(90));
    await page.waitForFunction(() => under('ruler') > 55);
    await page.evaluate(() => probe.at('ruler').querySelector('[data-slot="ruler-slider-viewport"]')!.dispatchEvent(new WheelEvent('wheel', { deltaX: 1, deltaY: 60, bubbles: true })));
    expect(await end(page)).toBe(90);
    expect([await value(page), await commits(page)]).toEqual([90, []]);
  });

  it('keeps the value under the mark when the scale changes or the ruler is shown', async () => {
    const page = await open({ speed: 8 });
    const read = () => page.evaluate(() => probe.drawn().then(() => [under('ruler'), under('late')]));
    await page.evaluate(() => (app as App).spacing.set(24));
    expect((await read())[0]).toBe(50);
    await page.evaluate(() => (app as App).step.set(2));
    expect((await read())[0]).toBe(50);
    await page.evaluate(() => (app as App).hidden.set(false));
    expect(await read()).toEqual([50, 30]);
    expect(await value(page)).toBe(50);
  });

  it('does not move when read-only, and still takes focus', async () => {
    const page = await open();
    const hand = await grab(page, await page.evaluate(() => {
      const { x, y } = probe.box('fixed');
      return { x: x + 60, y: y + 10 };
    }));
    await hand.move(-80);
    await hand.release();
    expect(await under(page, 'fixed')).toBe(50);
    await focus(page, 'fixed');
    await page.keyboard.press('End');
    expect(await under(page, 'fixed')).toBe(50);
  });

  it('is one tab stop', async () => {
    const page = await open();
    await focus(page);
    // WebKit skips a slider with Tab alone, as Safari does.
    await page.keyboard.press(engine === 'webkit' ? 'Alt+Tab' : 'Tab');
    expect(await page.evaluate(() => document.activeElement!.getAttribute('aria-label'))).toBe('Model');
  });

  for (const [name, options] of [
    ['at the level none', { motion: 'none' }],
    ['at the level reduced', { motion: 'reduced' }],
    ['with the reduced motion of the system', { system: 'reduce' }],
  ] as const) {
    it(`jumps ${name}, and throws nothing`, async () => {
      const page = await open(options);
      await focus(page);
      expect(await scroll(page, () => page.keyboard.press('PageUp'))).toEqual([50, 60]);
      const hand = await grab(page, 'track');
      await hand.move(-60, 0, { ms: 60 });
      expect((await scroll(page, () => hand.release())).at(-1)).toBe(66);
      expect(await page.evaluate(() => getComputedStyle(probe.at('mark')).scale)).toMatch(/^(none|1( 1)?)$/);
    });
  }

  it('reads from right to left', async () => {
    const page = await open({ dir: 'rtl' });
    expect([await under(page), await under(page, 'model')]).toEqual([50, 75]);
    const hand = await grab(page, 'track');
    await hand.move(-80);
    expect([await value(page), await under(page)]).toEqual([42, 42]);
    await hand.wait(200);
    await hand.release();
    const { x, y, width } = await page.evaluate(() => probe.box('track'));
    const path = await scroll(page, () => page.mouse.click(x + width / 2 - 100, y + 10));
    expect(path.at(-1)).toBe(52);
    // ui-sdk turns the arrows around.
    await page.keyboard.press('ArrowLeft');
    expect(await value(page)).toBe(53);
  });

  it('stays at its value when the page turns around', async () => {
    const page = await open();
    await page.evaluate(() => (document.documentElement.dir = 'rtl'));
    await still(page);
    expect([await value(page), await under(page)]).toEqual([50, 50]);
  });

  // A number with a sign has no letter that sets a direction, so a right-to-left line draws "-3" as "3-".
  it('writes the sign of a tick label in front of the number in a right-to-left page', async () => {
    const page = await open({ dir: 'rtl' });
    const places = await page.evaluate(() => {
      const label = [...probe.at('signed').querySelectorAll('[data-slot=ruler-slider-label]')].find((el) => el.textContent!.includes('-'))!;
      const text = label.firstChild as Text;
      const left = (index: number) => {
        const range = document.createRange();
        range.setStart(text, index);
        range.setEnd(text, index + 1);
        return range.getBoundingClientRect().left;
      };
      const sign = text.data.indexOf('-');
      return { text: text.data, sign: left(sign), digit: left(sign + 1) };
    });
    expect(places.text).toMatch(/^-\d$/);
    expect(places.sign).toBeLessThan(places.digit);
  });

  // A ruler is as long as its ticks, and a column of a grid is as wide as what is in it asks for.
  it('is as wide as the column of a form, and not as long as its ruler', async () => {
    const page = await open();
    expect(await page.evaluate(() => [probe.box('form').width, probe.box('field').width])).toEqual([320, 320]);
  });

  // Playwright sends the touches of a finger, with the scroll they start, to Chromium alone.
  it.skipIf(engine !== 'chromium')('scrolls under a finger, lets it scroll the page, and takes a tap', async () => {
    const page = await open();
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const { x, y, width } = await page.evaluate(() => probe.box('track'));
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', dx = 0, dy = 0) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + width / 2 + dx, y: y + 20 + dy }] });

    await touch('touchStart', 60);
    for (let step = 1; step < 13; step++) await touch('touchMove', 60 - step * 10, step / 4);
    await page.waitForFunction(() => Number((app as App).value()) > 58);
    // The finger is still down, so nothing is saved.
    await page.evaluate(() => probe.wait(300));
    expect(await commits(page)).toEqual([]);
    await touch('touchEnd');
    await settled(page);
    const rest = await end(page);
    expect(Number.isInteger(rest)).toBe(true);
    expect([await value(page), (await commits(page)).length]).toEqual([rest, 1]);
    expect(await page.evaluate(() => scrollY)).toBe(0);

    await touch('touchStart', 30);
    for (let step = 1; step < 10; step++) await touch('touchMove', 30 + step / 4, -step * 3);
    await touch('touchEnd');
    await page.waitForFunction(() => scrollY > 5);
    expect(await value(page)).toBe(rest);
    await page.evaluate(() => probe.rest(() => scrollY));
    await page.evaluate(() => scrollTo(0, 0));
    await page.evaluate(() => probe.drawn());

    await touch('touchStart', -50);
    await touch('touchEnd');
    await settled(page, 2);
    expect(await end(page)).toBe(rest - 5);
  });
});
