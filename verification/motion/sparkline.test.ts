// A sparkline in a window that scrolls: one that is on the screen at load is drawn from the first frame,
// and one below draws itself from left to right when it comes into view. Also its size in pixels,
// which jsdom does not have.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { press, real } from './finger';
import { watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/sparkline';

declare const app: App;

const source = () => buildPage('sparkline', ['projects/registry/styles/ui-sdk-nova/ui/sparkline/sparkline.ts']);

/** The share that is cut off at each side: top, right, bottom, left. */
const sides = (clip: string) => {
  const parts = clip === 'none' ? ['0'] : clip.replace(/inset\(|\)/g, '').split(' ');
  const [top, right = top, bottom = top, left = right] = parts.map(parseFloat);
  return { right: right!, left: left!, others: [top!, bottom!] };
};

/** Keeps what is cut off of the sparkline at the top on every frame, from before the app starts. */
function watchFirstPaint() {
  const seen: string[] = [];
  Object.assign(globalThis, { seen });
  const look = () => {
    const wipe = document.querySelector('#top > span');
    if (wipe) seen.push(getComputedStyle(wipe).clipPath);
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}
declare const seen: string[];

/** What is cut off of a sparkline on the way into view, from a page at rest. The wipe also plays as a sparkline below the screen goes out of sight at load. */
const scrollTo = (page: Page, id: string) =>
  page.evaluate(async (id) => {
    const wipe = probe.at(id).firstElementChild!;
    while (wipe.getAttribute('data-reveal') !== 'pending') await probe.drawn();
    await probe.rest(() => getComputedStyle(wipe).clipPath);
    const clips = probe.rest(() => getComputedStyle(wipe).clipPath);
    probe.at(id).scrollIntoView({ block: 'center' });
    return clips;
  }, id);

describeMotion('sparkline', source, ({ engine, open }) => {
  it('is drawn from the first frame when it is on the screen at load', async () => {
    const page = await open({ before: watchFirstPaint });
    const clips = await page.evaluate(async () => (await probe.wait(400), seen));
    expect(clips.length).toBeGreaterThan(0);
    expect(clips.map(sides).every(({ left, right }) => left <= 0 && right <= 0)).toBe(true);
  });

  it.each([
    ['line', 'ltr'],
    ['area', 'ltr'],
    ['bars', 'ltr'],
    ['line', 'rtl'],
  ] as const)('draws itself from left to right when it scrolls into view: %s, %s', async (id, dir) => {
    const page = await open({ speed: 6, dir });
    const clips = (await scrollTo(page, id)).map(sides);
    expect(clips[0]!.right).toBeGreaterThanOrEqual(100);
    expect(clips.every(({ left }) => left <= 0)).toBe(true);
    expect(clips.filter(({ right }) => right > 5 && right < 95).length).toBeGreaterThan(2);
    expect(clips.at(-1)!.right).toBeLessThanOrEqual(0);
    expect(clips.map(({ right }) => right)).toEqual(clips.map(({ right }) => right).sort((a, b) => b - a));
  });

  it('draws once, and new data at once', async () => {
    const page = await open();
    await scrollTo(page, 'line');
    const seen = await page.evaluate(async () => {
      const wipe = probe.at('line').firstElementChild!;
      scrollTo(0, 0);
      await probe.wait(100);
      const clips = probe.rest(() => getComputedStyle(wipe).clipPath);
      app.data.set([9, 1, 9]);
      probe.at('line').scrollIntoView({ block: 'center' });
      return new Set(await clips).size;
    });
    expect(seen).toBe(1);
  });

  it('keeps the whole stroke inside its box, 2 pixels wide at any size', async () => {
    const page = await open();
    const boxes = await page.evaluate(() =>
      ['top', 'wide'].map((id) => {
        const path = probe.at(id).querySelector('path')!;
        const [drawn, box] = [path.getBoundingClientRect(), probe.at(id).getBoundingClientRect()];
        return {
          size: [Math.round(box.width), Math.round(box.height)],
          // The box of the path is that of its points, so half of the stroke, 1px, has to fit around it.
          room: Math.min(drawn.left - box.left, box.right - drawn.right, drawn.top - box.top, box.bottom - drawn.bottom),
          scaling: [getComputedStyle(path).strokeWidth, path.getAttribute('vector-effect')],
        };
      }),
    );
    expect(boxes.map(({ size }) => size)).toEqual([
      [96, 32],
      [256, 16],
    ]);
    for (const { room, scaling } of boxes) {
      expect(scaling).toEqual(['2px', 'non-scaling-stroke']);
      expect(room).toBeGreaterThanOrEqual(0.9);
    }
  });

  it.each([{ motion: 'reduced' }, { motion: 'none' }, { system: 'reduce' }] as const)('waits for nothing without motion: %o', async (options) => {
    const page = await open(options);
    const clips = await page.evaluate(async () => {
      await probe.wait(200);
      return ['line', 'area', 'bars', 'wide'].map((id) => getComputedStyle(probe.at(id).firstElementChild!).clipPath);
    });
    expect(clips.map(sides).every(({ left, right }) => left <= 0 && right <= 0)).toBe(true);
  });

  it('prints what has not been in view', async () => {
    const page = await open();
    const clip = () => page.evaluate(() => getComputedStyle(probe.at('line').firstElementChild!).clipPath);
    await expect.poll(async () => sides(await clip()).right).toBeGreaterThanOrEqual(100);
    await page.emulateMedia({ media: 'print' });
    expect(sides(await clip())).toEqual({ right: 0, left: 0, others: [0, 0] });
  });
  /** Where the cursor, the dot and the cut of the scrub are, as shares of its box, and what it says. */
  const scrubbed = (id = 'scrub') => {
    const host = probe.at(id);
    const box = host.getBoundingClientRect();
    const share = (x: number) => Math.round(((x - box.left - 1) / (box.width - 2)) * 1000) / 1000;
    const line = host.querySelector('[data-slot="sparkline-cursor"] > span')!.getBoundingClientRect();
    const dot = host.querySelector('[data-slot="sparkline-dot"]')?.getBoundingClientRect();
    const trail = host.querySelector<SVGElement>('[data-slot="sparkline-trail"]')!;
    return {
      x: share(line.left),
      dot: dot ? [share(dot.left + dot.width / 2), Math.round(((dot.top + dot.height / 2 - box.top - 1) / (box.height - 2)) * 1000) / 1000] : null,
      cursor: Number(getComputedStyle(host.querySelector('[data-slot="sparkline-cursor"]')!).opacity),
      trail: Number(getComputedStyle(trail).opacity),
      scrubbing: host.hasAttribute('data-scrubbing'),
      now: host.getAttribute('aria-valuenow'),
      text: host.getAttribute('aria-valuetext'),
    };
  };
  type Scrubbed = ReturnType<typeof scrubbed>;
  const setup = (page: Page) => page.evaluate(`globalThis.scrubbed = ${scrubbed.toString()}`);
  const read = (id?: string) => (globalThis as unknown as { scrubbed: (id?: string) => Scrubbed }).scrubbed(id);
  /** A point of the scrub at this share of its width, halfway down. */
  const point = (page: Page, share: number, id = 'scrub') =>
    page.evaluate(
      ([share, id]) => {
        const box = probe.box(id);
        return { x: box.x + 1 + (box.width - 2) * share, y: box.y + box.height / 2 };
      },
      [share, id] as const,
    );

  it('follows a mouse over the line with the cursor and the dot, dims the part after it, and tells the app the point', async () => {
    const page = await open({ speed: 3 });
    await setup(page);
    expect(await page.evaluate(() => [probe.at('scrub').getAttribute('role'), probe.at('scrub').getAttribute('aria-label'), probe.at('top').getAttribute('role')])).toEqual(['slider', 'Visits', 'img']);
    expect(await page.evaluate(read)).toMatchObject({ x: 1, cursor: 0, trail: 0, scrubbing: false, now: '5', text: 'Fri: 1' });
    const at = await point(page, 0.52);
    await page.mouse.move(at.x, at.y);
    const seen = await page.evaluate(async () => (await probe.rest(() => (globalThis as unknown as { scrubbed: () => Scrubbed }).scrubbed())).at(-1)!);
    expect(seen).toMatchObject({ x: 0.5, cursor: 1, trail: 1, scrubbing: true, now: '3', text: 'Wed: 4' });
    // The value 4 is halfway between 1 and 9 of the data, at 5/8 from the top.
    expect(seen.dot![0]).toBeCloseTo(0.5, 1);
    expect(seen.dot![1]).toBeCloseTo(5 / 8, 1);
    expect(await page.evaluate(() => [app.index(), getComputedStyle(probe.at('scrub').querySelector('[data-slot="sparkline-trail"]')!).clipPath])).toEqual([2, expect.stringMatching(/^inset\(/)]);
    await page.mouse.move(at.x, at.y + 200);
    await page.evaluate(() => probe.rest(() => (globalThis as unknown as { scrubbed: () => Scrubbed }).scrubbed().cursor));
    expect(await page.evaluate(read)).toMatchObject({ x: 1, cursor: 0, trail: 0, scrubbing: false });
    expect(await page.evaluate(() => app.index())).toBe(null);
  });

  it('glides from point to point, and turns to a new point halfway, from where it is', async () => {
    const page = await open({ speed: 6 });
    await setup(page);
    const [middle, end, start] = await Promise.all([point(page, 0.5), point(page, 1), point(page, 0)]);
    await page.mouse.move(middle.x, middle.y);
    await page.evaluate(() => probe.rest(() => (globalThis as unknown as { scrubbed: () => Scrubbed }).scrubbed().x));
    const seen = await watch(page, () => (globalThis as unknown as { scrubbed: () => Scrubbed }).scrubbed().x, async () => {
      await page.mouse.move(end.x, end.y);
      await page.waitForFunction(() => (globalThis as unknown as { scrubbed: () => Scrubbed }).scrubbed().x > 0.65);
      await page.mouse.move(start.x, start.y);
    });
    const turn = seen.indexOf(Math.max(...seen));
    expect(seen[0]).toBe(0.5);
    expect(seen[turn]).toBeGreaterThan(0.65);
    expect(seen[turn]).toBeLessThan(1);
    expect(seen.slice(1).every((x, at) => Math.abs(x - seen[at]!) < 0.25)).toBe(true);
    expect(seen.at(-1)).toBe(0);
    expect(await page.evaluate(() => app.index())).toBe(0);
  });

  it('cuts bars between two bars, and has no dot', async () => {
    const page = await open();
    await setup(page);
    const at = await point(page, 0.3, 'bars-scrub');
    await page.mouse.move(at.x, at.y);
    await page.evaluate(() => probe.rest(() => (globalThis as unknown as { scrubbed: (id: string) => Scrubbed }).scrubbed('bars-scrub').x));
    const seen = await page.evaluate(() => (globalThis as unknown as { scrubbed: (id: string) => Scrubbed }).scrubbed('bars-scrub'));
    // Five bars in 4.75 slots: the second bar is from 0.21 to 0.37, with its middle at 0.29.
    expect(seen).toMatchObject({ now: '2', dot: null, scrubbing: true });
    expect(seen.x).toBeCloseTo(0.29, 1);
  });

  it('steps with the arrow keys, Page Up and Down, Home and End, and Escape ends the scrub', async () => {
    const page = await open();
    await setup(page);
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('scrub');
    const steps: [string, number | null][] = [
      ['ArrowLeft', 3],
      ['ArrowDown', 2],
      ['ArrowRight', 3],
      ['ArrowUp', 4],
      ['ArrowUp', 4],
      ['Home', 0],
      ['PageUp', 1],
      ['End', 4],
      ['PageDown', 3],
      ['Escape', null],
    ];
    for (const [key, index] of steps) {
      await page.keyboard.press(key);
      await page.evaluate(() => probe.drawn());
      expect([key, await page.evaluate(() => app.index())]).toEqual([key, index]);
    }
    expect(await page.evaluate(read)).toMatchObject({ scrubbing: false, now: '5' });
    await page.keyboard.press('ArrowLeft');
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await page.evaluate(() => probe.drawn());
    expect(await page.evaluate(() => app.index())).toBe(null);
  });

  it('puts the cursor where the app says', async () => {
    const page = await open();
    await setup(page);
    await page.evaluate(() => app.index.set(1));
    await page.evaluate(() => probe.rest(() => (globalThis as unknown as { scrubbed: () => Scrubbed }).scrubbed().x));
    expect(await page.evaluate(read)).toMatchObject({ x: 0.25, scrubbing: true, now: '2', text: 'Tue: 6' });
  });

  it('holds a finger that leaves the line, ends on release, and lets one that goes up scroll the page', async () => {
    const page = await open({ viewport: { width: 500, height: 500 } });
    if (!real(engine, 'touch')) return;
    await setup(page);
    const at = await point(page, 0.25);
    const finger = await press(page, engine, 'touch', at);
    expect(await page.evaluate(() => app.index())).toBe(1);
    await finger.move(400, 30, 6);
    expect(await page.evaluate(() => app.index())).toBe(4);
    await finger.release();
    expect(await page.evaluate(() => app.index())).toBe(null);

    const swipe = await press(page, engine, 'touch', await point(page, 0.5));
    await swipe.move(0, -200, 8);
    await swipe.release();
    expect(await page.evaluate(() => [scrollY > 40, app.index()])).toEqual([true, null]);
  });

  it.each([{ motion: 'reduced' }, { motion: 'none' }] as const)('puts the cursor on a point at once without motion: %o', async (options) => {
    const page = await open(options);
    await setup(page);
    const [first, last] = await Promise.all([point(page, 0.25), point(page, 0.75)]);
    await page.mouse.move(first.x, first.y);
    await page.evaluate(() => probe.rest(() => (globalThis as unknown as { scrubbed: () => Scrubbed }).scrubbed().x));
    const seen = await watch(page, () => (globalThis as unknown as { scrubbed: () => Scrubbed }).scrubbed().x, () => page.mouse.move(last.x, last.y));
    expect(seen).toEqual([0.25, 0.75]);
  });
});
