// The JSON viewer with the real stylesheet, a real mouse and real keys: a group that is drawn when it
// first opens grows to its rows, the copy button comes with the mouse and with the focus and takes no
// room, and "Show more" hands its focus on. jsdom has no layout, no transition and no tab order of its own.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/json-viewer';

declare const app: App;

const source = () =>
  buildPage(
    'json-viewer',
    ['json-viewer', 'tree-view', 'copy-button', 'action-swap', 'button'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`),
  );
const clipboard = () => {
  const copies: string[] = [];
  Object.assign(globalThis, { copies });
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text: string) => void copies.push(text) } });
};
const copies = (page: Page) => page.evaluate(() => (globalThis as unknown as { copies: string[] }).copies);
const item = (path: string) => `[role="treeitem"][data-path="${path}"]`;
const row = (path: string) => `${item(path)} > [data-slot="tree-label"]`;
const focused = (page: Page) =>
  page.evaluate(() => {
    const active = document.activeElement as HTMLElement;
    return active.dataset['path'] ?? active.getAttribute('aria-label') ?? active.id;
  });
const buttons = (page: Page) => page.evaluate(() => [...document.querySelectorAll('[t0CopyButton]')].map((button) => button.getAttribute('aria-label')));
// WebKit on macOS tabs to a button with Alt alone.
const tab = (engine: string) => (engine === 'webkit' ? 'Alt+Tab' : 'Tab');

describeMotion('json viewer', source, ({ open, engine }) => {
  it('opens a group that was not drawn before to the height of its rows, and closes it with them', async () => {
    const page = await open({ speed: 6 });
    const run = (call: 'expand' | 'collapse') =>
      page.evaluate((call) => {
        const tree = document.querySelector<HTMLElement>('[role="tree"]')!;
        app.controller[call]('order.customer');
        return probe.rest(() => [tree.offsetHeight, document.querySelectorAll('[data-path^="order.customer."]').length]);
      }, call);
    const opened = await run('expand');
    expect(opened.at(-1)![0]! - opened[0]![0]!).toBe(64);
    expect(opened.filter(([height]) => height! > opened[0]![0]! + 2 && height! < opened.at(-1)![0]! - 2).length).toBeGreaterThan(2);
    expect(Math.max(...opened.map(([height]) => height!))).toBe(opened.at(-1)![0]);
    const closed = await run('collapse');
    expect(closed.at(-1)![0]).toBe(opened[0]![0]);
    expect(closed.filter(([height, rows]) => rows === 2 && height! < closed[0]![0]! - 2 && height! > closed.at(-1)![0]! + 2).length).toBeGreaterThan(2);
  });

  it('opens at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const heights = await page.evaluate(() => {
      const tree = document.querySelector<HTMLElement>('[role="tree"]')!;
      app.controller.expand('order.customer');
      return probe.rest(() => tree.offsetHeight);
    });
    expect(heights.filter((height) => height !== heights[0] && height !== heights.at(-1))).toEqual([]);
  });

  it('shows the copy button of the row under the mouse in the middle of its first line, and moves nothing', async () => {
    const page = await open({ before: clipboard });
    expect(await buttons(page)).toEqual([]);
    const height = () => page.evaluate(() => document.querySelector<HTMLElement>('[role="tree"]')!.offsetHeight);
    const before = await height();
    await page.hover(row('order.customer'));
    await page.waitForSelector(`${item('order.customer')} > button`);
    expect(await buttons(page)).toEqual(['Copy order.customer']);
    expect(await height()).toBe(before);
    const [line, button] = [(await page.locator(row('order.customer')).boundingBox())!, (await page.locator('[t0CopyButton]').boundingBox())!];
    expect(button.y + button.height / 2).toBeCloseTo(line.y + line.height / 2, 0);
    expect(button.x + button.width).toBeLessThanOrEqual(line.x + line.width);
    // A press copies and leaves the branch closed.
    await page.mouse.move(button.x + 5, button.y + 5);
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForSelector('[data-copied]');
    expect(await copies(page)).toEqual(['{\n  "name": "Ada",\n  "city": "London"\n}']);
    expect(await page.getAttribute(item('order.customer'), 'aria-expanded')).toBe('false');
    await page.mouse.move(2, 2);
  });

  it('tabs from a row to its copy button and out of the tree, and Enter there copies once', async () => {
    const page = await open({ before: clipboard });
    await page.focus('#before');
    await page.keyboard.press(tab(engine));
    expect(await focused(page)).toBe('order');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    expect(await focused(page)).toBe('order.customer');
    await page.waitForSelector(`${item('order.customer')} > button`);
    await page.keyboard.press(tab(engine));
    expect(await focused(page)).toBe('Copy order.customer');
    for (let press = 0; press < 3; press++) await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    await page.waitForSelector('[data-copied]');
    expect((await copies(page)).length).toBe(1);
    expect(await page.getAttribute(item('order.customer'), 'aria-expanded')).toBe('false');
    // The arrow keys go on from the button.
    await page.keyboard.press('ArrowDown');
    expect(await focused(page)).toBe('order.items');
    await page.waitForSelector(`${item('order.items')} > button`);
    await page.keyboard.press(tab(engine));
    await page.keyboard.press(tab(engine));
    expect(await focused(page)).toBe('after');
    await page.waitForFunction(() => !document.querySelector('[t0CopyButton]'));
  });

  it('copies the row with focus with Ctrl+C or Command+C, and leaves selected text to the browser', async () => {
    const page = await open({ before: clipboard });
    await page.focus(item('order.id'));
    await page.waitForSelector(`${item('order.id')} > button`);
    await page.keyboard.press('ControlOrMeta+c');
    await page.waitForSelector('[data-copied]');
    expect(await copies(page)).toEqual(['7']);
    await page.evaluate(() => getSelection()!.selectAllChildren(document.getElementById('after')!));
    await page.keyboard.press('ControlOrMeta+c');
    await page.evaluate(() => probe.wait(100));
    expect(await copies(page)).toEqual(['7']);
  });

  it('puts the first new row where "Show more" was and gives it the focus, and a held key stops there', async () => {
    const page = await open();
    await page.evaluate(() => (app.controller.expand('order.items'), probe.rest(() => document.querySelector<HTMLElement>('[role="tree"]')!.offsetHeight)));
    const more = page.locator('[role="treeitem"]', { hasText: /^Show \d+ more/ });
    expect(await more.innerText()).toBe('Show 3 more of 4');
    const place = (await more.boundingBox())!.y;
    await more.focus();
    await page.keyboard.down('Enter');
    await page.waitForFunction(() => document.activeElement?.getAttribute('data-path') === 'order.items[3]');
    for (let press = 0; press < 3; press++) await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    expect(await focused(page)).toBe('order.items[3]');
    expect(await page.getAttribute(item('order.items[3]'), 'aria-expanded')).toBe('false');
    expect((await page.locator(item('order.items[3]')).boundingBox())!.y).toBe(place);
    expect(await more.innerText()).toBe('Show 1 more of 1');
    // The last page takes the row away.
    await more.click();
    await page.waitForFunction(() => document.activeElement?.getAttribute('data-path') === 'order.items[6]');
    expect(await more.count()).toBe(0);
  });

  it('leaves a cut text cut when a drag selects a part of it, and shows all of it on a press', async () => {
    const page = await open();
    const text = () => page.evaluate(() => document.querySelector('[data-path="texts.long"]')!.textContent!);
    const line = (await page.locator(`${item('texts.long')} [data-type]`).boundingBox())!;
    await page.mouse.move(line.x + 40, line.y + 8);
    await page.mouse.down();
    await page.mouse.move(line.x + 120, line.y + 8, { steps: 4 });
    await page.mouse.up();
    expect((await page.evaluate(() => getSelection()!.toString())).length).toBeGreaterThan(3);
    expect(await text()).toContain('100 more characters');
    // The first press takes the selection away, and the browser does that before the click.
    await page.mouse.click(line.x + 60, line.y + 30);
    await page.waitForFunction(() => !document.querySelector('[data-path="texts.long"]')!.textContent!.includes('more characters'));
  });

  it('keeps the row of a branch to one line, with its summary cut off', async () => {
    const page = await open();
    const [height, code] = await page.evaluate(() => {
      const row = document.querySelector<HTMLElement>('[data-path="texts.wide"] > [data-slot="tree-label"]')!;
      const code = row.querySelector('code')!;
      return [row.offsetHeight, code.scrollWidth > code.clientWidth];
    });
    expect([height, code]).toEqual([32, true]);
  });

  it('stays left to right in a page from right to left', async () => {
    const page = await open({ dir: 'rtl' });
    await page.focus(item('order.customer'));
    await page.keyboard.press('ArrowRight');
    expect(await page.getAttribute(item('order.customer'), 'aria-expanded')).toBe('true');
    const turns = await page.evaluate(() => {
      const arrow = (path: string) => getComputedStyle(document.querySelector(`[data-path="${path}"] [data-slot="tree-indicator"]`)!);
      return probe.rest(() => [arrow('order.items').rotate, arrow('order.customer').rotate]);
    });
    expect(turns.at(-1)).toEqual(['0deg', '90deg']);
  });
});
