// The rows of the dashboard-01 table while one is dragged by its handle or moved with the keys. jsdom
// has no layout, so the spec of the block sees the order and which rows start to glide.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { grab, watch } from './hand';
import { buildPage, describeMotion } from './harness';

const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () =>
  buildPage('dashboard-01', [
    'projects/registry/src/blocks/dashboard-01/components/data-table.ts',
    ...['badge', 'button', 'checkbox', 'input', 'label', 'select', 'table', 'tabs'].map((name) => `${TREE}/${name}/${name}.ts`),
  ]);

/** Names each row and its handle by the place it starts in. */
const name = (page: Page) =>
  page.evaluate(() =>
    document.querySelectorAll<HTMLElement>('tbody tr').forEach((row, index) => {
      row.id = `row-${index + 1}`;
      row.querySelector('[t0SortableRowHandle]')!.id = `handle-${index + 1}`;
    }),
  );
const order = (page: Page) => page.evaluate(() => [...document.querySelectorAll('tbody tr')].slice(0, 4).map(({ id }) => id.slice(4)).join(''));
const settled = (page: Page) => page.evaluate(() => probe.rest(() => [...document.querySelectorAll('tbody tr')].map(({ id }) => probe.box(id).y)));
const gliding = () => document.getAnimations().filter(({ id }) => id === 't0-flip').length;
const heightOf = (page: Page) => page.evaluate(() => probe.at('row-2').offsetTop - probe.at('row-1').offsetTop);
const near = (value: number, other: number) => expect(Math.abs(value - other)).toBeLessThan(1);

describeMotion('dashboard-01', source, ({ engine, open }) => {
  it('glides the rows a drag passes, and keeps the dragged row under the pointer', async () => {
    const page = await open({ speed: 6 });
    await name(page);
    const height = await heightOf(page);
    const start = await page.evaluate(() => probe.box('row-1').y);
    const hand = await grab(page, 'handle-1');
    const seen = await watch(
      page,
      () => probe.box('row-2').y,
      () => hand.move(0, height + 6),
    );
    expect(await order(page)).toBe('2134');
    near(seen[0]! - seen.at(-1)!, height);
    expect(new Set(seen).size).toBeGreaterThan(4);
    near(await page.evaluate(() => probe.box('row-1').y), start + height + 6);
    await hand.release();
  });

  // A slow processor gives the frame between the new order and the new place: CI's runner showed it. The
  // throttle is a call of Chromium's protocol.
  it.skipIf(engine !== 'chromium')('draws the dragged row under the pointer in every frame, also in the frame the rows change order', async () => {
    const page = await open({ speed: 6 });
    await name(page);
    const height = await heightOf(page);
    const hand = await grab(page, 'handle-1');
    // Records, at the end of each frame, how far the row is from where the pointer has it: a
    // ResizeObserver runs after every frame callback and layout, just before the paint. A frame in
    // which the rows had their new order but the row its old offset showed it a row away.
    await page.evaluate(() => {
      const row = probe.at('row-1');
      const from = { top: row.getBoundingClientRect().top, y: 0 };
      let y: number | null = null;
      addEventListener('pointermove', (event) => (y = event.clientY), true);
      const off: number[] = [];
      Object.assign(window, { off, from });
      const beat = document.body.appendChild(document.createElement('div'));
      beat.style.cssText = 'position:fixed;top:0;left:0;height:1px;width:1px';
      new ResizeObserver(() => {
        if (y !== null) off.push(Math.abs(row.getBoundingClientRect().top - from.top - (y - from.y)));
      }).observe(beat);
      const tick = () => {
        beat.style.width = beat.style.width === '1px' ? '2px' : '1px';
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setCPUThrottlingRate', { rate: 8 });
    const at = await page.evaluate(() => probe.at('handle-1').getBoundingClientRect());
    await page.evaluate((y) => ((window as unknown as { from: { y: number } }).from.y = y), at.y + at.height / 2);
    for (const step of [height / 2, height + 6, height / 2, 2 * height + 6, height + 6]) {
      await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2 + step);
      await page.evaluate(() => probe.frame());
      await page.evaluate(() => probe.frame());
    }
    await session.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const off = await page.evaluate(() => (window as unknown as { off: number[] }).off);
    expect(off.length).toBeGreaterThan(5);
    expect(Math.max(...off)).toBeLessThan(1);
    await hand.release();
  });

  it('glides a dropped row from under the pointer to its place', async () => {
    const page = await open({ speed: 6 });
    await name(page);
    const height = await heightOf(page);
    const start = await page.evaluate(() => probe.box('row-1').y);
    const hand = await grab(page, 'handle-1');
    const down = height + 20;
    await hand.move(0, down);
    await settled(page);
    const seen = await watch(
      page,
      () => probe.box('row-1').y,
      () => hand.release(),
    );
    near(seen[0]!, start + down);
    near(seen.at(-1)!, start + height);
    // It starts close to where the pointer had it, and is in places in between.
    expect(seen[1]!).toBeGreaterThan(start + height + 8);
    expect(new Set(seen).size).toBeGreaterThan(4);
    expect(await order(page)).toBe('2134');
  });

  it('glides a dragged row back to its place when Escape is pressed', async () => {
    const page = await open({ speed: 6 });
    await name(page);
    const height = await heightOf(page);
    const start = await page.evaluate(() => probe.box('row-1').y);
    const hand = await grab(page, 'handle-1');
    await hand.move(0, 2 * height + 6);
    await settled(page);
    const seen = await watch(
      page,
      () => probe.box('row-1').y,
      () => page.keyboard.press('Escape'),
    );
    near(seen[0]!, start + 2 * height + 6);
    near(seen.at(-1)!, start);
    expect(new Set(seen).size).toBeGreaterThan(4);
    expect(await order(page)).toBe('1234');
    await hand.release();
  });

  it('glides a row that the keys move, and turns it back halfway', async () => {
    const page = await open({ speed: 6 });
    await name(page);
    const height = await heightOf(page);
    const start = await page.evaluate(() => probe.box('row-1').y);
    await page.focus('#handle-1');
    await page.keyboard.press('Space');
    const seen = await watch(
      page,
      () => probe.box('row-1').y,
      async () => {
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('ArrowDown');
      },
    );
    near(seen[0]!, start);
    near(seen.at(-1)!, start + 2 * height);
    expect(new Set(seen).size).toBeGreaterThan(4);
    const back = await watch(
      page,
      () => probe.box('row-1').y,
      async () => {
        await page.keyboard.press('ArrowUp');
        await page.keyboard.press('ArrowUp');
      },
    );
    near(back.at(-1)!, start);
    await page.keyboard.press('Enter');
    expect(await page.evaluate(gliding)).toBe(0);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('handle-1');
  });

  it('moves no row when the page turns', async () => {
    const page = await open({ speed: 6 });
    await page.evaluate(() => [...document.querySelectorAll('button')].find((button) => button.textContent.includes('Go to next page'))!.click());
    await page.evaluate(() => probe.drawn());
    expect(await page.evaluate(() => document.querySelector('tbody tr')!.textContent)).toContain('Adaptive Communication Protocols');
    expect(await page.evaluate(gliding)).toBe(0);
  });

  it.each(['none', 'reduced'] as const)('puts the rows in their places at once: %s', async (motion) => {
    const page = await open({ motion });
    await name(page);
    const height = await heightOf(page);
    await page.focus('#handle-1');
    await page.keyboard.press('Space');
    const seen = await watch(
      page,
      () => probe.box('row-1').y,
      () => page.keyboard.press('ArrowDown'),
    );
    expect(seen).toHaveLength(2);
    near(seen[1]! - seen[0]!, height);
  });
});
