// The brush of the chart-brush-01 block against the chart above it: the days between its thumbs are the days
// the chart draws, under a pointer at once, on the way to the days of a button together, and from right to left.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { grab, watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/chart-brush-01';

const LAST = 364;
const PARTS = ['card', 'chart', 'slider', 'toggle', 'toggle-group', 'tooltip'];
const source = () =>
  buildPage('chart-brush-01', ['projects/registry/src/blocks/chart-brush-01', ...PARTS.map((part) => `projects/registry/styles/ui-sdk-nova/ui/${part}`)]);

/** The days at the ends of the thumbs, of the frame between them and of the drawing, and how high the line starts. */
const read = () => {
  const strip = probe.at('strip').getBoundingClientRect();
  const rtl = document.documentElement.dir === 'rtl';
  const day = (x: number) => ((rtl ? strip.right - x : x - strip.left) / strip.width) * 364;
  // A thumb stands outside the window, with its inner edge on its day.
  const inner = (id: 'first' | 'last') => {
    const box = probe.at(id).getBoundingClientRect();
    return day((id === 'first') === rtl ? box.left : box.right);
  };
  const ends = (id: string) => {
    const box = probe.at(id).getBoundingClientRect();
    return [day(box.left), day(box.right)].sort((a, b) => a - b);
  };
  // The line goes through all days, so its two ends say which days are at the edges of the plot.
  const line = [...probe.at('chart').querySelectorAll<SVGPathElement>('svg path')].find((path) => path.getAttribute('stroke')?.includes('visitors'))!;
  const numbers = line.getAttribute('d')!.match(/-?[\d.]+(?:e-?\d+)?/g)!.map(Number);
  const [start, end] = [numbers[0]!, numbers.at(-2)!];
  const perDay = (end - start) / 364;
  const at = (x: number) => (x - start) / perDay;
  // The numbers of the line count from the left of the plot, which is the left of the strip.
  const left = strip.left - line.getScreenCTM()!.e;
  const sides = [at(left), at(left + strip.width)];
  const drawn = rtl ? sides.reverse() : sides;
  return { thumbs: [inner('first'), inner('last')], frame: ends('frame'), window: ends('window'), drawn, first: numbers[1]! };
};
type Places = ReturnType<typeof read>;

const now = async (page: Page): Promise<Places> => (await page.evaluate(`probe.rest(${read.toString()})`) as Places[]).at(-1)!;
/** How many days the two lists are apart, at the end where they are farther apart. */
const apart = (a: readonly number[], b: readonly number[]) => Math.max(...a.map((value, index) => Math.abs(value - b[index]!)));
/** The days from here are all of one place. */
function expectAll(places: Places, from: number, to: number, window = true) {
  for (const ends of [places.thumbs, places.frame, places.drawn, ...(window ? [places.window] : [])]) {
    expect(ends[0]).toBeCloseTo(from, 0);
    expect(ends[1]).toBeCloseTo(to, 0);
  }
}
const choose = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

describeMotion('chart-brush-01', source, ({ engine, open }) => {
  it.each(['ltr', 'rtl'] as const)('draws the days that are between the thumbs, and the drag of a thumb takes them along: %s', async (dir) => {
    const page = await open({ dir });
    expectAll(await now(page), LAST - 89, LAST);
    await page.evaluate(() => (probe.at('chart').querySelector('svg')!.id = 'same'));
    const width = await page.evaluate(() => probe.box('strip').width);
    const hand = await grab(page, 'first');
    await hand.move(((dir === 'rtl' ? 1 : -1) * 100 * width) / LAST);
    const places = await now(page);
    const from = Math.round(places.thumbs[0]!);
    expect(Math.abs(from - (LAST - 189))).toBeLessThan(2);
    expectAll(places, from, LAST);
    await hand.release();
    // The chart moved, and was not made again.
    expect(await page.evaluate(() => probe.at('same').isConnected)).toBe(true);
  });

  it('moves the window with its length, and a press beside it brings it there', async () => {
    const page = await open();
    const strip = await page.evaluate(() => probe.box('strip'));
    // Above the thumbs, which are in the middle of the strip.
    const on = (day: number) => ({ x: strip.x + (day / LAST) * strip.width, y: strip.y + 8 });
    const hand = await grab(page, on(LAST - 45));
    await hand.move((-60 * strip.width) / LAST);
    const places = await now(page);
    const from = Math.round(places.thumbs[0]!);
    expect(Math.abs(from - (LAST - 149))).toBeLessThan(2);
    expectAll(places, from, from + 89);
    await hand.release();
    const press = await grab(page, on(60));
    const there = await now(page);
    expect(Math.abs(there.thumbs[0]! - 15)).toBeLessThan(2);
    expect(there.thumbs[1]! - there.thumbs[0]!).toBeCloseTo(89, 0);
    expect(apart(there.drawn, there.thumbs)).toBeLessThan(0.5);
    await press.release();
  });

  it('lets a press on the strip cut the days when all of them are selected', async () => {
    const page = await open();
    await choose(page, 'All').click();
    expectAll(await now(page), 0, LAST);
    const strip = await page.evaluate(() => probe.box('strip'));
    const press = await grab(page, { x: strip.x + strip.width * 0.25, y: strip.y + 8 });
    await press.release();
    expectAll(await now(page), LAST / 4, LAST);
  });

  it('glides to the days of a button, the chart and the window together', async () => {
    const page = await open({ speed: 6 });
    await now(page);
    const seen = (await watch(page, read, () => choose(page, 'All').click())) as Places[];
    expectAll(seen.at(-1)!, 0, LAST);
    const between = seen.filter(({ drawn }) => drawn[0]! > 5 && drawn[0]! < LAST - 95);
    expect(between.length).toBeGreaterThan(3);
    // The thumbs and the frame are one transition, and the drawing reads the frame.
    expect(Math.max(...seen.map(({ thumbs, frame }) => apart(thumbs, frame)))).toBeLessThan(1);
    expect(Math.max(...between.map(({ thumbs, drawn }) => apart(thumbs, drawn)))).toBeLessThan(2);
  });

  it.each([{ motion: 'default' }, { motion: 'subtle' }] as const)('keeps the chart and the window together where each frame is late: %o', async (options) => {
    const page = await open(options);
    await now(page);
    await page.evaluate(() => probe.late(40));
    const seen = (await watch(page, read, () => choose(page, 'All').click())) as Places[];
    expectAll(seen.at(-1)!, 0, LAST);
    expect(Math.max(...seen.map(({ frame, drawn }) => apart(frame, drawn)))).toBeLessThan(2);
  });

  it('glides to the scale of other days, and does not pass it', async () => {
    const page = await open({ speed: 6 });
    await now(page);
    await page.evaluate(() => probe.at('window').querySelector('input')!.focus());
    // The first days have about half the visitors of the last ones.
    const seen = (await watch(page, read, () => page.keyboard.press('Home'))) as Places[];
    expectAll(seen.at(-1)!, 0, 89);
    const heights = seen.map(({ first }) => first);
    const [start, end] = [heights[0]!, heights.at(-1)!];
    expect(start - end).toBeGreaterThan(20);
    expect(heights.filter((height) => height < start - 2 && height > end + 2).length).toBeGreaterThan(3);
    expect(Math.min(...heights)).toBeGreaterThan(end - 0.5);
  });

  it('is at the next day at once for a key, also a key that is held', async () => {
    const page = await open({ speed: 6 });
    await now(page);
    await page.evaluate(() => probe.at('first').querySelector('input')!.focus());
    await page.evaluate(() => ['first', 'frame'].map((id) => probe.transitions(id)));
    const seen = (await watch(page, read, async () => {
      await page.keyboard.down('Shift');
      for (let step = 0; step < 4; step++) await page.keyboard.down('ArrowLeft');
      await page.keyboard.up('ArrowLeft');
    })) as Places[];
    const steps = [0, 30, 60, 90, 120].map((by) => LAST - 89 - by);
    expect(seen.map(({ thumbs }) => Math.round(thumbs[0]!)).filter((day) => !steps.includes(day))).toEqual([]);
    expectAll(seen.at(-1)!, LAST - 209, LAST);
  });

  it.each(['none', 'reduced'] as const)('is at the days of a button at once at level %s', async (motion) => {
    const page = await open({ motion });
    await now(page);
    const seen = (await watch(page, read, () => choose(page, 'All').click())) as Places[];
    expectAll(seen.at(-1)!, 0, LAST);
    expect(seen.filter(({ thumbs, drawn }) => [thumbs[0]!, drawn[0]!].some((day) => day > 1 && day < LAST - 90)).length).toBe(0);
  });

  it('goes on from where it is when a button is pressed on the way, and gives way to a hand', async () => {
    const page = await open({ speed: 6 });
    await now(page);
    await choose(page, 'All').click();
    await page.waitForFunction(() => probe.box('first').x < probe.box('strip').x + probe.box('strip').width * 0.5);
    await choose(page, '30 days').click();
    expectAll(await now(page), LAST - 29, LAST);
    await choose(page, 'All').click();
    await page.waitForFunction(() => probe.box('first').x < probe.box('strip').x + probe.box('strip').width * 0.7);
    await page.evaluate(() => probe.at('last').querySelector('input')!.focus());
    await page.keyboard.press('ArrowLeft');
    expectAll(await now(page), 0, LAST - 1);
  });

  it('shows other days at once, also on the way to the days of a button', async () => {
    const page = await open({ speed: 6, before: () => void Object.assign(globalThis, { count: 365 }) });
    await choose(page, '30 days').first().click();
    await page.waitForFunction(() => probe.box('frame').width < probe.box('strip').width * 0.2);
    const seen = await page.evaluate(() => {
      const reading = probe.rest(() => {
        const strip = probe.box('strip');
        const line = [...probe.at('chart').querySelectorAll<SVGPathElement>('svg path')].find((path) => path.getAttribute('stroke')?.includes('visitors'))?.getBoundingClientRect();
        const text = document.querySelector('[data-slot=card-description]')!.textContent!.trim();
        // Chromium counts half the stroke in the box and WebKit does not.
        return { text, frame: probe.box('frame').width === strip.width, line: line && line.width ? [line.left - strip.x, strip.x + strip.width - line.right].every((gap) => Math.abs(gap) < 3) : undefined };
      });
      (app as App).give(20);
      return reading;
    });
    const after = seen.filter(({ text }) => text.endsWith('(20 days)'));
    expect(after.at(-1)).toMatchObject({ frame: true, line: true });
    expect(after.filter(({ frame, line }) => !frame || line === false)).toEqual([]);
  });

  it('gives each drawing the gradient of its own', async () => {
    const page = await open({ before: () => void Object.assign(globalThis, { count: 100 }) });
    const own = await page.evaluate(() =>
      [...document.querySelectorAll('t0-range-chart svg')].flatMap((svg) =>
        [...svg.querySelectorAll('path')]
          .map((path) => /url\("?#([^")]+)/.exec(getComputedStyle(path).fill)?.[1])
          .filter((id) => id !== undefined)
          .map((id) => document.getElementById(id)?.closest('svg') === svg),
      ),
    );
    expect(own).toEqual([true, true]);
  });

  it.each([
    [1096, 375],
    [1826, 375],
    [1826, 900],
    [4000, 375],
  ])('names the dates of %i days apart at %ipx', async (count, width) => {
    const page = await open({ viewport: { width, height: 800 }, before: `globalThis.count = ${count}` as unknown as () => void });
    await choose(page, 'All').first().click();
    await page.evaluate(() => probe.rest(() => probe.box('frame').width));
    const labels = await page.evaluate(() =>
      [...probe.at('chart').querySelectorAll('svg text')]
        .filter((text) => /^[A-Z]/.test(text.textContent!))
        .map((text) => ({ text: text.textContent!, left: text.getBoundingClientRect().left, right: text.getBoundingClientRect().right, height: text.getBoundingClientRect().height })),
    );
    expect(labels.length).toBeGreaterThan(1);
    expect(new Set(labels.map(({ text }) => text)).size).toBe(labels.length);
    for (const [at, { text, left, right, height }] of labels.entries()) {
      expect(text).toMatch(/^[A-Z][a-z]{2} 20\d\d$/);
      expect(height).toBeLessThan(20);
      expect(right).toBeLessThan(width);
      if (at) expect(left).toBeGreaterThan(labels[at - 1]!.right);
    }
  });

  // A total of a million is longer than one of a hundred thousand, and a row that wraps would push the strip down. In nova that was at 394 to 408px.
  it.each([375, 400, 412])('moves nothing under the hand on a phone of %ipx when a number gets longer', async (width) => {
    const page = await open({ viewport: { width, height: 800 } });
    const strip = await page.evaluate(() => probe.box('strip').y);
    for (const name of ['All', '180 days', '30 days']) {
      await choose(page, name).click();
      await now(page);
      expect(await page.evaluate(() => probe.box('strip').y)).toBe(strip);
    }
  });

  it('leaves the window free between its thumbs on a phone', async () => {
    const page = await open({ viewport: { width: 412, height: 800 } });
    await choose(page, '30 days').click();
    await now(page);
    await page.evaluate(() => probe.at('first').querySelector('input')!.focus());
    await page.keyboard.press('End');
    const { thumbs } = await now(page);
    expect(thumbs[1]! - thumbs[0]!).toBeCloseTo(6, 0);
    const under = await page.evaluate(() => {
      const { x, y, width, height } = probe.box('frame');
      const at = (x: number) => document.elementFromPoint(x, y + height / 2)!.closest('[data-slot=slider-thumb]')!.id;
      return [at(x - 8), at(x + width / 2), at(x + width + 8)];
    });
    expect(under).toEqual(['first', 'window', 'last']);
  });

  it('draws the date over a thumb under the dates of the chart', async () => {
    const page = await open();
    const hand = await grab(page, 'first');
    await hand.move(-100);
    await now(page);
    const [bubble, dates] = await page.evaluate(() => [
      probe.at('first').querySelector('[data-slot=slider-tooltip]')!.getBoundingClientRect().top,
      Math.max(...[...probe.at('chart').querySelectorAll('svg text')].map((text) => text.getBoundingClientRect().bottom)),
    ]);
    expect(bubble).toBeGreaterThan(dates!);
    await hand.release();
  });

  // Playwright sends the touches of a finger, with the scroll they start, to Chromium alone.
  it.skipIf(engine !== 'chromium')('lets a finger scroll the page from the strip, and follows one that moves along it', async () => {
    const page = await open({ viewport: { width: 375, height: 700 }, before: () => void Object.assign(globalThis, { count: 365 }) });
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const strip = () => page.evaluate(() => probe.box('strip'));
    const before = (await now(page)).frame;
    const { x, y, width } = await strip();
    // Beside the window, on the window and on a thumb.
    for (const part of [0.3, 0.9, 1 - 89 / 364 - 0.01]) {
      await page.evaluate(() => scrollTo(0, 0));
      const start = { x: x + width * part, y: y + 32 };
      await touch('touchStart', start.x, start.y);
      for (let step = 1; step < 10; step++) await touch('touchMove', start.x + step, start.y - step * 12);
      await touch('touchEnd');
      await page.waitForFunction(() => scrollY > 40);
      await page.evaluate(() => probe.rest(() => scrollY));
      expect((await now(page)).frame).toEqual(before);
    }
    await page.evaluate(() => scrollTo(0, 0));
    await touch('touchStart', x + width * 0.9, y + 32);
    for (let step = 1; step < 11; step++) await touch('touchMove', x + width * (0.9 - step * 0.05), y + 32 + step);
    await touch('touchEnd');
    const moved = await now(page);
    // Chromium takes the first pixels of a finger for a shake, and a pixel is more than a day.
    expect(Math.abs(moved.frame[0]! - (before[0]! - 182))).toBeLessThan(15);
    expect(moved.frame[1]! - moved.frame[0]!).toBeCloseTo(89, 0);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    // A tap beside the window brings it there.
    await touch('touchStart', x + width * 0.75, y + 8);
    await touch('touchEnd');
    const there = await now(page);
    expect(Math.abs(there.frame[0]! - (273 - 44.5))).toBeLessThan(3);
    expect(apart(there.drawn, there.frame)).toBeLessThan(0.5);
  });
});
