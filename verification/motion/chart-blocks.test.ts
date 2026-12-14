// The blocks chart-waffle-01, chart-slope-01 and stats-01 in a window that scrolls: what is on the
// screen at load is final from the first frame, what is below it plays once on the way into view, and
// without motion nothing waits. Also that each fits a phone.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

const blocks = ['chart-waffle-01', 'chart-slope-01', 'stats-01'].map((name) => `projects/registry/src/blocks/${name}`);
const source = () => buildPage('chart-blocks', [...blocks, 'projects/registry/styles/ui-sdk-nova/ui']);

const TALL = { width: 1280, height: 2600 };

/** Scrolls a block that waits below the screen into view, and gives each state of `read` until it rests. */
async function enter<T>(page: Page, id: string, read: () => T): Promise<T[]> {
  await page.waitForFunction((id) => document.querySelector(`#${id} [data-reveal="pending"]`), id);
  return page.evaluate(
    async ([id, read]) => {
      const states = probe.rest(new Function(`return (${read})()`) as () => never);
      probe.at(id!).scrollIntoView({ block: 'center' });
      return states;
    },
    [id, read.toString()],
  );
}

const opacities = () => [...document.querySelectorAll('#waffle [aria-hidden] > .aspect-square')].map((cell) => Number(getComputedStyle(cell).opacity));
const slope = () => ({
  // In the order of the rows, which the labels have. The line in focus is drawn last.
  left: [...document.querySelectorAll<SVGLineElement>('#slope line.motion-draw')]
    .sort((a, b) => Number(a.style.getPropertyValue('--motion-index')) - Number(b.style.getPropertyValue('--motion-index')))
    .map((line) => parseFloat(getComputedStyle(line).strokeDashoffset)),
  ends: [...document.querySelectorAll('#slope [data-side="end"]')].map((label) => Number(getComputedStyle(label).opacity)),
});
/** How far the first digit of the first card is from its place, in px. */
const wheel = () => new DOMMatrix(getComputedStyle(document.querySelector('#stats .motion-roll')!).transform).f || parseFloat(getComputedStyle(document.querySelector('#stats .motion-roll')!).translate.split(' ')[1] ?? '0');

describeMotion('chart blocks', source, ({ open }) => {
  it('draws what is on the screen at load in its final state, from the first frame', async () => {
    const page = await open({
      viewport: TALL,
      before: () => {
        const seen = new Set<string>();
        Object.assign(globalThis, { atTop: true, seen });
        const look = () => {
          for (const element of document.querySelectorAll('.motion-reveal, .motion-draw')) {
            const { opacity, strokeDashoffset } = getComputedStyle(element);
            seen.add(`${opacity} ${parseFloat(strokeDashoffset)}`);
          }
          for (const digit of document.querySelectorAll('.motion-roll')) seen.add(`${digit.className.includes('starting:') ? 'rolls' : 'still'}`);
          requestAnimationFrame(look);
        };
        requestAnimationFrame(look);
      },
    });
    await page.evaluate(() => probe.wait(400));
    expect(await page.evaluate(() => [...(globalThis as unknown as { seen: Set<string> }).seen].sort())).toEqual(['1 0', 'still']);
  });

  it('reveals the squares of the waffle one after the other', async () => {
    const page = await open({ speed: 6 });
    const states = await enter(page, 'waffle', opacities);
    expect(states[0]!.every((opacity) => opacity === 0)).toBe(true);
    expect(states.at(-1)!.every((opacity) => opacity === 1)).toBe(true);
    const between = states.filter((cells) => cells[0]! > cells[99]!);
    expect(between.length).toBeGreaterThan(2);
    // No square is ahead of one before it.
    for (const cells of states) expect(cells.every((opacity, at) => at === 0 || opacity <= cells[at - 1]! + 0.001)).toBe(true);
  });

  it('draws the lines of the slope chart, and the end of a line appears as the line arrives', async () => {
    const page = await open({ speed: 6 });
    const states = await enter(page, 'slope', slope);
    expect(states[0]).toEqual({ left: [1, 1, 1, 1, 1], ends: [0, 0, 0, 0, 0] });
    expect(states.at(-1)).toEqual({ left: [0, 0, 0, 0, 0], ends: [1, 1, 1, 1, 1] });
    expect(states.filter(({ left }) => left[0]! > 0.05 && left[0]! < 0.95).length).toBeGreaterThan(2);
    for (const { left, ends } of states) for (const [at, end] of ends.entries()) if (end > 0.05) expect(left[at]).toBeLessThan(0.05);
  });

  it('ends each line on the middle of its two dots', async () => {
    const page = await open({ viewport: TALL, before: () => void Object.assign(globalThis, { atTop: true }) });
    const gaps = await page.evaluate(() =>
      [...document.querySelectorAll('#slope g')].flatMap((row) => {
        const line = row.querySelector('line')!.getBoundingClientRect();
        const [from, to] = [...row.querySelectorAll('circle')].map((dot) => dot.getBoundingClientRect());
        const middle = (box: DOMRect) => [box.x + box.width / 2, box.y + box.height / 2] as const;
        const [a, b] = [middle(from!), middle(to!)];
        // An engine may count the stroke in the box of a line, which is the same on both sides.
        return [line.x + line.width / 2 - (a[0] + b[0]) / 2, line.y + line.height / 2 - (a[1] + b[1]) / 2];
      }),
    );
    expect(gaps).toHaveLength(10);
    expect(Math.max(...gaps.map(Math.abs))).toBeLessThan(0.6);
  });

  it('rolls the numbers of the stats up from 0 on the way into view', async () => {
    const page = await open({ speed: 6 });
    await page.waitForFunction(() => document.querySelector('#stats [data-reveal="pending"]'));
    const rolls = () => page.evaluate(() => document.querySelectorAll('#stats .motion-roll[class*="starting:"]').length);
    expect(await rolls()).toBe(0);
    const places = await page.evaluate(
      async ([read]) => {
        probe.at('stats').scrollIntoView({ block: 'center' });
        while (!document.querySelector('#stats .motion-roll[class*="starting:"]')) await probe.frame();
        return probe.rest(new Function(`return (${read})()`) as () => number);
      },
      [wheel.toString()],
    );
    expect(new Set(places).size).toBeGreaterThan(2);
    // 12,480, 48.25M, 84 and 99.98%.
    expect(await rolls()).toBe(5 + 4 + 2 + 4);
  });

  it('rolls the number of a card when the number is on the screen, and shows none before', async () => {
    const page = await open({ speed: 6, viewport: { width: 375, height: 700 } });
    await page.waitForFunction(() => document.querySelector('#stats [data-reveal="pending"]'));
    const seen = await page.evaluate(async () => {
      const card = document.querySelectorAll('#stats [data-slot="card"]')[3]!;
      const title = card.querySelector('[data-slot="card-title"]')!;
      const reading = probe.rest(() => ({
        number: Number(getComputedStyle(title).opacity) > 0,
        rolls: !!title.querySelector('.motion-roll[class*="starting:"]'),
        onScreen: title.getBoundingClientRect().bottom <= innerHeight,
      }));
      const top = card.getBoundingClientRect().top + scrollY - innerHeight;
      for (let step = 0; step < 50; step++) {
        scrollTo(0, top + step * 6);
        await probe.frame();
      }
      return reading;
    });
    expect(seen[0]).toEqual({ number: false, rolls: false, onScreen: false });
    expect(seen.at(-1)).toEqual({ number: true, rolls: true, onScreen: true });
    expect(seen.filter(({ number, rolls, onScreen }) => (number && !rolls) || (rolls && !onScreen))).toEqual([]);
  });

  it('leaves a number that is on the screen at load as it is when the rest of its card comes', async () => {
    const atTop = () => void Object.assign(globalThis, { atTop: true });
    const parts = () => {
      const card = document.querySelectorAll('#stats [data-slot="card"]')[3]!;
      return [card.querySelector('[data-slot="card-title"]')!, card.querySelector('[data-slot="sparkline"]')!];
    };
    const tall = await open({ viewport: { width: 375, height: 3000 }, before: atTop });
    const [title, line] = await tall.evaluate(`(${parts})().map((part) => part.getBoundingClientRect())`) as DOMRect[];
    expect(line!.top).toBeGreaterThan(title!.bottom + 8);
    // The screen ends between the number and the line under it.
    const page = await open({ speed: 6, viewport: { width: 375, height: Math.ceil(title!.bottom) + 4 }, before: atTop });
    const seen = await page.evaluate(async (read) => {
      const [title, line] = (new Function(`return (${read})()`) as () => Element[])();
      const state = () => ({ number: getComputedStyle(title!).opacity, rolls: !!title!.querySelector('.motion-roll[class*="starting:"]'), line: line!.querySelector('[data-reveal]')?.getAttribute('data-reveal') });
      const states = [state()];
      for (let step = 0; step < 30; step++) {
        scrollTo(0, step * 6);
        await probe.frame();
        states.push(state());
      }
      return states;
    }, parts.toString());
    expect(seen[0]).toEqual({ number: '1', rolls: false, line: 'pending' });
    expect(seen.at(-1)).toEqual({ number: '1', rolls: false, line: 'shown' });
    expect(seen.filter(({ number, rolls }) => number !== '1' || rolls)).toEqual([]);
  });

  it.each([{ motion: 'reduced' }, { motion: 'none' }, { system: 'reduce' }] as const)('waits for nothing without motion: %o', async (options) => {
    const page = await open(options);
    await page.evaluate(() => probe.wait(200));
    expect(await page.evaluate(() => document.querySelector('[data-reveal="pending"]'))).toBeNull();
    expect(new Set(await page.evaluate(opacities))).toEqual(new Set([1]));
    expect(await page.evaluate(slope)).toEqual({ left: [0, 0, 0, 0, 0], ends: [1, 1, 1, 1, 1] });
  });

  it.each(['ltr', 'rtl'] as const)('fits a phone, %s', async (dir) => {
    const page = await open({ dir, viewport: { width: 375, height: 700 }, before: () => void Object.assign(globalThis, { atTop: true }) });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    // The plot between the labels keeps most of the card.
    expect(await page.evaluate(() => document.querySelector('#slope svg')!.getBoundingClientRect().width)).toBeGreaterThan(120);
    // Time runs from left to right in both directions.
    const [start, end] = await page.evaluate(() => ['start', 'end'].map((side) => document.querySelector(`#slope [data-side="${side}"]`)!.getBoundingClientRect().x));
    expect(start).toBeLessThan(end!);
    // A sign stays before its number, and a unit after it.
    const places = await page.evaluate(() =>
      ['#stats [data-slot="badge"] [dir]', '#waffle td [dir]'].map((name) => {
        const text = document.querySelector(name)!.firstChild!;
        return [0, text.textContent!.length - 1].map((at) => {
          const range = document.createRange();
          range.setStart(text, at);
          range.setEnd(text, at + 1);
          return range.getBoundingClientRect().x;
        });
      }),
    );
    for (const [first, last] of places) expect(first).toBeLessThan(last!);
  });

  it('keeps the lines and the rows on a phone where a name is long', async () => {
    const page = await open({ viewport: { width: 375, height: 700 }, before: () => void Object.assign(globalThis, { atTop: true }) });
    const seen = await page.evaluate(() => {
      const row = () => document.querySelectorAll('#waffle tbody tr')[1]!.getBoundingClientRect().height;
      const before = row();
      const name = [...document.querySelector('#waffle tbody th > span')!.childNodes].at(-1)!;
      name.textContent = 'Recordings of meetings and webinars';
      document.querySelector('#slope [data-side="start"] span')!.textContent = 'Partner referrals and affiliates';
      const { scrollWidth } = document.documentElement;
      return { row: row() - before, plot: document.querySelector('#slope svg')!.getBoundingClientRect().width, wide: scrollWidth - innerWidth };
    });
    expect(seen.row).toBe(0);
    expect(seen.plot).toBeGreaterThanOrEqual(96);
    expect(seen.wide).toBeLessThanOrEqual(0);
  });

  it('takes a width on each card, outside of the page of its block', async () => {
    const page = await open();
    const display = await page.evaluate(() => ['t0-chart-waffle', 't0-chart-slope', 't0-stats-cards'].map((name) => getComputedStyle(document.body.appendChild(document.querySelector(name)!.cloneNode() as Element)).display));
    expect(display).toEqual(['block', 'block', 'block']);
  });
});
