// The notifications-01 block with a real mouse and real focus: where focus goes when rows leave, the
// swipe that deletes, and how the list turns into the empty state. The spec of the block covers the rest.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { grab, watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/notifications-01';

const BLOCK = 'projects/registry/src/blocks/notifications-01';
const UI = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () =>
  buildPage('notifications-01', [
    ...['index.ts', 'components/notification-list.ts', 'components/notification-row.ts'].map((file) => `${BLOCK}/${file}`),
    ...['avatar', 'badge', 'button', 'dropdown-menu', 'empty', 'item', 'swipe-actions', 'tabs', 'toast'].map((name) => `${UI}/${name}/${name}.ts`),
  ]);

const rows = (page: Page) => page.evaluate(() => document.querySelectorAll('[role=tabpanel] li').length);
const left = (page: Page, count: number) => page.waitForFunction((count) => document.querySelectorAll('[role=tabpanel] li').length === count, count);
const focused = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.localName);
/** Chooses the last item of the open menu, which is Delete. */
const del = async (page: Page) => {
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.activeElement?.getAttribute('role') === 'menuitem');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
};

describeMotion('notifications-01', source, ({ open }) => {
  it.each(['default', 'none'] as const)('deletes every row with the keyboard, and focus stays in the list: %s', async (motion) => {
    const page = await open({ motion });
    await page.getByRole('button', { name: 'Actions for Deployments, acme-web' }).focus();
    const seen: (string | undefined)[] = [];
    for (let count = 4; count >= 0; count--) {
      await del(page);
      await left(page, count);
      await page.waitForFunction(() => !document.querySelector('[role=menu]:popover-open'));
      seen.push(await focused(page));
    }
    expect(seen).toEqual([
      'Actions for Jackson Lee, Invoice export',
      'Actions for Billing, March 2026',
      'Actions for Sofia Davis, Brand guidelines',
      'Actions for Olivia Martin, Q3 roadmap',
      'Notifications',
    ]);
  });

  it('deletes with one long swipe, and undo opens the row in its place', async () => {
    const page = await open();
    const row = page.getByRole('group', { name: 'Notification from Jackson Lee, Invoice export' });
    const box = (await row.boundingBox())!;
    const hand = await grab(page, { x: box.x + box.width - 80, y: box.y + 8 });
    await hand.move(-box.width * 0.75);
    await hand.wait(200);
    await hand.release();
    await left(page, 4);
    await page.getByRole('button', { name: 'Undo' }).click();
    await left(page, 5);
    expect(await page.evaluate(() => [...document.querySelectorAll('li > div [role=group]')].findIndex((row) => row.getAttribute('aria-label')!.includes('Jackson')))).toBe(2);
  });

  it('keeps a long name and its time on one line of a phone, and the page as wide as the window', async () => {
    const page = await open({ viewport: { width: 375, height: 700 } });
    const seen = () =>
      page.evaluate(() => {
        const [title, next] = document.querySelectorAll('[data-slot=item-title]');
        const [name, time] = title!.children;
        return {
          page: document.documentElement.scrollWidth - innerWidth,
          wider: title!.closest('li')!.firstElementChild!.getBoundingClientRect().width - next!.closest('li')!.firstElementChild!.getBoundingClientRect().width,
          taller: title!.getBoundingClientRect().height - next!.getBoundingClientRect().height,
          cut: name!.scrollWidth > name!.clientWidth,
          time: time!.scrollWidth > time!.clientWidth,
        };
      });
    await page.evaluate(() => (globalThis.app as App).rename('Maximiliana Konstantinopoulou-Fitzgerald'));
    await page.getByText('Maximiliana').waitFor();
    expect(await seen()).toEqual({ page: 0, wider: 0, taller: 0, cut: true, time: false });
    // The button beside the title lines up with the cards: its icon, and not its box, ends where they end.
    const [title, all] = [await page.getByRole('heading', { level: 1 }).boundingBox(), await page.getByRole('button', { name: 'Mark all as read' }).boundingBox()];
    expect(Math.abs(title!.y + title!.height / 2 - all!.y - all!.height / 2)).toBeLessThan(3);
  });

  it('opens the empty state while the last row closes, with no step back', async () => {
    const page = await open({ speed: 6 });
    await page.getByRole('tab', { name: 'Archive' }).click();
    await page.waitForFunction(() => document.querySelectorAll('[role=tabpanel] li').length === 1);
    await page.getByRole('button', { name: 'Actions for William Kim, Design weekly' }).focus();
    const panel = () => {
      const { top } = document.querySelector('[role=tabpanel] ul')!.getBoundingClientRect();
      const empty = document.querySelector('[role=tabpanel] t0-notification-list > div');
      return Math.round((empty ?? document.querySelector('[role=tabpanel] ul')!).getBoundingClientRect().bottom - top);
    };
    const heights = await watch(page, panel, () => del(page));
    expect(heights.length).toBeGreaterThan(4);
    // The two start up to a frame apart, which is a few pixels at most.
    expect(Math.min(...heights.slice(1).map((height, i) => height - heights[i]!))).toBeGreaterThanOrEqual(-3);
    expect(await rows(page)).toBe(0);
    await page.getByText('Nothing archived').waitFor();
  });
});
