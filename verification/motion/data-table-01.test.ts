// The data-table-01 block in a browser: rows that glide on a sort, the bar over a long page, the
// columns dragged in the View popover, and the keys. The spec of the block covers what needs no layout.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { grab, watch } from './hand';
import { buildPage, describeMotion } from './harness';

const BLOCK = 'projects/registry/src/blocks/data-table-01';
const PARTS = [
  'badge',
  'button',
  'card',
  'checkbox',
  'dropdown-menu',
  'floating-button-group',
  'input',
  'input-group',
  'label',
  'pagination',
  'popover',
  'reorderable-list',
  'table',
  'toast',
  'toolbar',
];
const source = () =>
  buildPage('data-table-01', [`${BLOCK}/index.ts`, `${BLOCK}/components`, ...PARTS.map((part) => `projects/registry/styles/ui-sdk-nova/ui/${part}/${part}.ts`)]);

const DESKTOP = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 700 };

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const box = (page: Page, id: number) => page.getByRole('checkbox', { name: `Select order ${id}` });
const heads = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll('th')].slice(1).map((head) => head.getAttribute('aria-label')));
const selected = (page: Page) => page.evaluate(() => document.querySelectorAll('tr[data-state=selected]').length);

describeMotion('data-table-01', source, ({ open }) => {
  it('glides a row to its new place on a sort, and keeps every column in its place', async () => {
    const page = await open({ speed: 6, viewport: DESKTOP });
    const lefts = () => page.evaluate(() => [...document.querySelectorAll('th')].map((head) => Math.round(head.getBoundingClientRect().x)));
    const before = await lefts();
    const tops = await watch(
      page,
      () => {
        const body = document.querySelector('tbody')!;
        const row = [...body.rows].find((row) => row.textContent.includes('3204'))!;
        return Math.round(row.getBoundingClientRect().y - body.getBoundingClientRect().y);
      },
      () => button(page, 'Sort by Items').click(),
    );
    // Seventh of the eight rows, and the first one when the highest count of items leads.
    const [first, last] = [tops[0]!, tops.at(-1)!];
    expect(last).toBeLessThan(first);
    expect(tops.filter((top) => top > last + 4 && top < first - 4).length).toBeGreaterThan(2);
    expect(await lefts()).toEqual(before);
  });

  it('draws a row that comes in at once, and behind the rows that glide', async () => {
    const page = await open({ speed: 6, viewport: DESKTOP });
    // The order 3204 glides from the seventh row to the first, over orders of other pages.
    const frames = await watch(
      page,
      () => {
        const rows = [...document.querySelector('tbody')!.rows];
        const row = rows.find((row) => row.textContent.includes('3204'))!;
        const { x, y, width, height } = row.getBoundingClientRect();
        // Of two rows that glide, either one may be in front.
        const glides = (top?: HTMLElement | null) => top === row || (!!top && getComputedStyle(top).translate !== 'none');
        const on = [0.1, 0.5, 0.9].map((part) => document.elementFromPoint(x + width / 2, y + height * part)?.closest('tr'));
        return { top: Math.round(y), over: on.every(glides), solid: rows.every((row) => getComputedStyle(row).opacity === '1') };
      },
      () => button(page, 'Sort by Total').click(),
    );
    expect(frames.length).toBeGreaterThan(4);
    expect(frames.filter(({ over, solid }) => !over || !solid)).toEqual([]);
  });

  it('selects a range with Shift and no text of the page, and marks the rows', async () => {
    const page = await open({ viewport: DESKTOP });
    await box(page, 3209).click();
    await box(page, 3206).click({ modifiers: ['Shift'] });
    expect(await selected(page)).toBe(4);
    expect(await page.evaluate(() => getSelection()!.toString())).toBe('');
    const [plain, marked] = await page.evaluate(() => [...document.querySelectorAll('tbody tr')].slice(0, 2).map((row) => getComputedStyle(row).backgroundColor));
    expect(marked).not.toBe(plain);
  });

  it.each(['an item', 'the trigger'])('keeps the selection when Escape closes the menu of the bar from %s, and gives it up on the next one', async (from) => {
    const page = await open({ viewport: DESKTOP });
    await box(page, 3209).click();
    await button(page, 'Set status').click();
    const item = page.getByRole('menuitem', { name: 'Paid' });
    await item.waitFor();
    await (from === 'an item' ? item : button(page, 'Set status')).focus();
    await page.keyboard.press('Escape');
    await item.waitFor({ state: 'detached' });
    expect(await selected(page)).toBe(1);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelectorAll('tr[data-state=selected]').length === 0);
  });

  it('keeps the bar in the window while the page is longer than it, and moves nothing when it opens', async () => {
    const page = await open({ viewport: { width: 1280, height: 360 } });
    const height = () => page.evaluate(() => document.documentElement.scrollHeight);
    const before = await height();
    await box(page, 3210).click();
    const bar = page.getByRole('toolbar', { name: 'Selected orders' });
    await bar.waitFor();
    await page.evaluate(() => probe.rest(() => Math.round(document.querySelector('[role=toolbar]')!.getBoundingClientRect().bottom)));
    const { y, height: tall } = (await bar.boundingBox())!;
    expect(y).toBeGreaterThan(0);
    expect(y + tall).toBeLessThanOrEqual(360);
    expect(await height()).toBe(before);
  });

  it('keeps the page buttons in place on the short last page', async () => {
    const page = await open({ viewport: DESKTOP });
    const next = () => page.evaluate(() => Math.round(document.querySelector('[data-slot=pagination]')!.getBoundingClientRect().y));
    const before = await next();
    await button(page, 'Go to next page').click();
    await button(page, 'Go to next page').click();
    await page.getByText('17–22 of 22').waitFor();
    const places = await page.evaluate(() => probe.rest(() => Math.round(document.querySelector('[data-slot=pagination]')!.getBoundingClientRect().y)));
    expect(places.every((place) => Math.abs(place - before) <= 1)).toBe(true);
  });

  it('moves a column that is dragged in the View popover, which stays open', async () => {
    const page = await open({ viewport: DESKTOP });
    expect(await heads(page)).toEqual(['Order', 'Customer', 'Status', 'Placed', 'Items', 'Total']);
    await button(page, 'View').click();
    await page.evaluate(() => probe.rest(() => document.querySelector('[data-slot=popover-content]')?.getBoundingClientRect().y));
    const [handle, first] = await Promise.all([button(page, 'Reorder Total').boundingBox(), button(page, 'Reorder Customer').boundingBox()]);
    const hand = await grab(page, { x: handle!.x + handle!.width / 2, y: handle!.y + handle!.height / 2 });
    await hand.move(0, first!.y - handle!.y - 6, { ms: 400, steps: 10 });
    await hand.release();
    await page.waitForFunction(() => document.querySelectorAll('th')[2]?.getAttribute('aria-label') === 'Total');
    expect(await heads(page)).toEqual(['Order', 'Total', 'Customer', 'Status', 'Placed', 'Items']);
    expect(await page.getByRole('dialog', { name: 'Columns' }).isVisible()).toBe(true);
  });

  it('puts a column back on Escape and leaves the popover open', async () => {
    const page = await open({ viewport: DESKTOP });
    await button(page, 'View').click();
    await button(page, 'Reorder Status').focus();
    for (const key of ['Space', 'ArrowDown', 'Escape']) {
      await page.keyboard.press(key);
      await page.evaluate(() => probe.drawn());
    }
    expect(await heads(page)).toEqual(['Order', 'Customer', 'Status', 'Placed', 'Items', 'Total']);
    expect(await page.getByRole('dialog', { name: 'Columns' }).isVisible()).toBe(true);
  });

  it('keeps the bar clear of a toast on a phone, and puts it back after', async () => {
    const page = await open({ viewport: { width: 390, height: 667 } });
    const places = () =>
      page.evaluate(async () => {
        const read = () => {
          const toast = document.querySelector('[data-slot=toast]')?.getBoundingClientRect();
          const bar = document.querySelector('[role=toolbar]')!.getBoundingClientRect();
          return [toast && Math.round(toast.top), Math.round(bar.bottom)] as const;
        };
        return (await probe.rest(read)).at(-1)!;
      });
    await box(page, 3209).click();
    const [, low] = await places();
    await button(page, 'Archive').click();
    await button(page, 'Undo').waitFor();
    await box(page, 3210).click();
    const [toast, high] = await places();
    expect(high).toBeLessThan(toast!);
    // A pointer gets to every button of the bar.
    for (const name of ['Set status', 'Archive', 'Clear the selection']) await button(page, name).click({ trial: true });
    await button(page, 'Undo').click();
    await page.locator('[data-slot=toast]').waitFor({ state: 'detached' });
    expect((await places())[1]).toBe(low);
  });

  it('fits a phone: only the table scrolls sideways, and the bar shows every action', async () => {
    const page = await open({ viewport: PHONE });
    await box(page, 3210).click();
    await page.getByRole('toolbar', { name: 'Selected orders' }).waitFor();
    const seen = await page.evaluate(() => {
      const table = document.querySelector('[data-slot=table-container]')!;
      const bar = document.querySelector('[role=toolbar]')!;
      return {
        page: document.documentElement.scrollWidth - innerWidth,
        table: table.scrollWidth > table.clientWidth,
        bar: bar.scrollWidth - bar.clientWidth,
      };
    });
    expect(seen).toEqual({ page: 0, table: true, bar: 0 });
    // Wide enough for a name, which the other columns do not squeeze.
    expect((await page.getByRole('columnheader', { name: 'Customer' }).boundingBox())!.width).toBeGreaterThan(140);
    // The columns that are cut off fade, which says that there are more.
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('[data-slot=table-container]')!).maskImage)).toContain('linear-gradient');
  });
});
