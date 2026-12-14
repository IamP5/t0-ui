// What moves in five blocks of an app, and where focus goes: comments, cookie consent, file upload,
// filters and the page header. Each is tried as it is, at level none and from right to left. jsdom has
// no layout, so the specs of the blocks see the order and the states.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { watch } from './hand';
import { buildPage, describeMotion, type OpenOptions } from './harness';
import type { App, Block } from './pages/app-flow-blocks';

declare const app: App;

const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const BLOCKS = ['comments', 'cookie-consent', 'file-upload', 'filters', 'page-header'];
const PARTS = ['action-swap', 'animated-counter', 'attachment', 'avatar', 'badge', 'breadcrumb', 'button', 'card', 'chip-group', 'collapsible', 'dropdown-menu', 'empty'];
const MORE = ['expandable-text', 'expanding-search', 'field', 'file-dropzone', 'floating-button-group', 'item', 'kbd', 'label', 'popover', 'progress', 'reactions', 'slider', 'switch', 'tabs', 'textarea'];
const source = () =>
  buildPage('app-flow-blocks', [...BLOCKS.map((name) => `projects/registry/src/blocks/${name}-01/**/*.ts`), ...[...PARTS, ...MORE].map((name) => `${TREE}/${name}/${name}.ts`)]);

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
/** The steps between the values of a motion, without its direction. */
const steps = (values: readonly number[]) => values.slice(1).map((value, at) => Math.abs(value - values[at]!));
/** It goes all of the way in more than a few small steps. */
const glides = (values: readonly number[]) => {
  const way = Math.max(...values) - Math.min(...values);
  expect(way).toBeGreaterThan(8);
  expect(Math.max(...steps(values))).toBeLessThan(way * 0.6);
};

describeMotion('blocks of an app', source, ({ open }) => {
  const show = async (block: Block, { speed, ...options }: OpenOptions = {}) => {
    // A speed on the root takes the place of the one of level none, which is 0.
    const page = await open(options.motion === 'none' || !speed ? options : { ...options, speed });
    await page.evaluate((block) => app.block.set(block), block);
    await page.waitForSelector('app-root > *');
    await page.evaluate(() => probe.rest(() => document.querySelector('app-root')!.getBoundingClientRect().height));
    return page;
  };

  // Cookie consent -----------------------------------------------------------------------------------

  /** Where the button that shows the kinds is, and how tall the panel over it is. */
  const card = () => {
    const region = document.querySelector('section[aria-labelledby=cookie-consent-title]');
    const trigger = region?.querySelector('[aria-expanded]');
    const round = (value = 0) => Math.round(value * 10) / 10;
    return region && { opacity: Number(getComputedStyle(region).opacity), top: round(region.getBoundingClientRect().top), trigger: round(trigger!.getBoundingClientRect().top) };
  };

  it('opens the kinds of cookies over the button that shows them, which stays where it is', async () => {
    const page = await show('cookies', { speed: 3 });
    const seen = await watch(page, card, () => button(page, 'Choose cookies').click());
    glides(seen.map((frame) => frame!.top));
    expect(Math.max(...seen.map((frame) => frame!.trigger)) - Math.min(...seen.map((frame) => frame!.trigger))).toBeLessThan(1.5);
  });

  it('takes a second press on the same spot for no answer, at once and after the kinds are open', async () => {
    const page = await show('cookies');
    const trigger = button(page, 'Choose cookies');
    const box = (await trigger.boundingBox())!;
    const spot = [box.x + box.width / 2, box.y + box.height / 2] as const;
    const rest = () => page.evaluate(() => probe.rest(() => document.querySelector('section')!.getBoundingClientRect().top));
    await page.mouse.dblclick(...spot);
    await rest();
    // The card moved as far as it goes, and the pointer did not. What lies under it now is still the button.
    await page.mouse.click(...spot);
    await rest();
    await page.mouse.click(...spot);
    await rest();
    expect(await page.getByRole('status').textContent()).toContain('until you choose');
    expect(await button(page, 'Accept all').count()).toBe(1);
    expect(await trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps every answer in view on a short screen', async () => {
    const page = await show('cookies', { viewport: { width: 375, height: 440 } });
    await button(page, 'Choose cookies').click();
    await page.evaluate(() => probe.rest(() => document.querySelector('section')!.getBoundingClientRect().top));
    const boxes = await page.evaluate(() => [...document.querySelectorAll('section button:not([role=switch])')].map((button) => button.getBoundingClientRect()).map(({ top, bottom }) => [top, innerHeight - bottom]));
    expect(boxes).toHaveLength(4);
    expect(Math.min(...boxes.flat())).toBeGreaterThan(0);
    // The last kind scrolls into view.
    await page.getByRole('switch', { name: 'Marketing' }).click();
    expect(await page.getByRole('switch', { name: 'Marketing' }).getAttribute('aria-checked')).toBe('true');
  });

  it('gives focus back without a scroll, to what had it before or to the page', async () => {
    const page = await show('cookies', { viewport: { width: 1000, height: 500 } });
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
    await button(page, 'Accept all').click();
    await page.waitForFunction(() => !document.querySelector('section[aria-labelledby=cookie-consent-title]'));
    expect(await page.evaluate(() => [scrollY, document.activeElement!.tagName])).toEqual([0, 'MAIN']);
    await button(page, 'Cookie settings').click();
    await page.waitForFunction(() => document.activeElement!.id === 'cookie-consent-title');
    const at = await page.evaluate(() => scrollY);
    await page.locator('section').evaluate((region) => probe.rest(() => region.getBoundingClientRect().top));
    await button(page, 'Decline all').click();
    await page.waitForFunction(() => document.activeElement!.textContent === 'Cookie settings');
    expect(await page.evaluate(() => scrollY)).toBe(at);
  });

  it.each([
    ['ltr', 'none'],
    ['rtl', 'none'],
    ['rtl', 'default'],
  ] as const)('stands at the end edge, and is there at once at level none: %s, %s', async (dir, motion) => {
    const page = await show('cookies', { dir, motion, speed: 3, viewport: { width: 1000, height: 700 } });
    const { left, right } = await page.evaluate(() => document.querySelector('section')!.getBoundingClientRect());
    expect(Math.round(dir === 'rtl' ? left : await page.evaluate((right) => document.documentElement.clientWidth - right, right))).toBe(16);
    const tops = (await watch(page, card, () => button(page, 'Choose cookies').click())).map((frame) => frame!.top);
    if (motion === 'none') expect(tops).toHaveLength(2);
    else glides(tops);
    const gone = await watch(page, card, () => button(page, 'Accept all').click());
    expect(gone.at(-1)).toBeNull();
    if (motion === 'none') expect(gone).toHaveLength(2);
  });

  // Comments -----------------------------------------------------------------------------------------

  const list = () => Math.round(document.querySelector('ol')!.getBoundingClientRect().height * 10) / 10;

  it('opens the height of a new comment, and keeps its lines and the focus', async () => {
    const page = await show('comments', { speed: 3 });
    const field = page.getByRole('textbox', { name: 'Comment' });
    await field.fill('One\nTwo\nThree');
    const heights = await watch(page, list, () => field.press('ControlOrMeta+Enter'));
    glides(heights);
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
    const text = page.getByText('One');
    const lines = await text.evaluate((text) => text.getBoundingClientRect().height / parseFloat(getComputedStyle(text).lineHeight));
    expect(Math.round(lines)).toBe(3);
    expect(await field.evaluate((field) => field === document.activeElement)).toBe(true);
  });

  it('cuts a comment of many short lines, and opens it', async () => {
    const page = await show('comments');
    const field = page.getByRole('textbox', { name: 'Comment' });
    await field.fill('1\n2\n3\n4\n5\n6\n7\n8\n9\n10');
    await field.press('ControlOrMeta+Enter');
    const more = button(page, 'Show more of the comment by You');
    const before = (await page.evaluate(() => probe.rest(() => document.querySelector('ol')!.getBoundingClientRect().height))).at(-1)!;
    await more.click();
    const after = (await page.evaluate(() => probe.rest(() => document.querySelector('ol')!.getBoundingClientRect().height))).at(-1)!;
    expect(after - before).toBeGreaterThan(80);
  });

  /** How far the start of `Reply` is from the start of its row. */
  const reply = (author: string) => {
    const row = document.querySelector(`[aria-label="Reactions to ${author}"]`)!.getBoundingClientRect();
    const box = document.querySelector(`[aria-label="Reply to ${author}"]`)!.getBoundingClientRect();
    return Math.round((getComputedStyle(document.documentElement).direction === 'rtl' ? row.right - box.right : box.left - row.left) * 10) / 10;
  };

  it.each(['ltr', 'rtl'] as const)('glides the buttons beside a reaction that comes and goes: %s', async (dir) => {
    const page = await show('comments', { dir, speed: 3 });
    await button(page, 'Add a reaction to Nora Haddad').click();
    const comes = await watch(page, reply, () => button(page, 'Party').click(), 'Nora Haddad');
    glides(comes);
    await page.waitForFunction(() => document.activeElement!.getAttribute('aria-label') === 'Add a reaction to Nora Haddad');
    const goes = await watch(page, reply, () => button(page, /^Party/).click(), 'Nora Haddad');
    glides(goes);
    expect(goes.at(-1)).toBe(comes[0]);
  });

  it.each(['ltr', 'rtl'] as const)('sets a comment and a reaction at once at level none, and goes to the field for a reply: %s', async (dir) => {
    const page = await show('comments', { dir, motion: 'none' });
    await button(page, 'Reply to Maya Chen').click();
    await page.waitForFunction(() => document.activeElement!.tagName === 'TEXTAREA');
    await page.keyboard.type('Yes');
    expect(new Set(await watch(page, list, () => page.keyboard.press('ControlOrMeta+Enter'))).size).toBe(2);
    await button(page, 'Add a reaction to Nora Haddad').click();
    expect(new Set(await watch(page, reply, () => button(page, 'Party').click(), 'Nora Haddad')).size).toBe(2);
  });

  // File upload --------------------------------------------------------------------------------------

  const uploads = () => Math.round(document.querySelector('ul[aria-label=Uploads] li')!.getBoundingClientRect().top - document.querySelector('[data-slot=file-input-dropzone]')!.getBoundingClientRect().bottom);

  it.each(['default', 'none'] as const)('says why it refuses a file under the zone, and the uploads go down for it: %s', async (motion) => {
    const page = await show('files', { speed: 3, motion });
    const gaps = await watch(page, uploads, () => page.evaluate(() => app.refuse()));
    if (motion === 'none') expect(gaps).toHaveLength(2);
    else glides(gaps);
    const message = (await page.locator('[data-slot=field-error]').boundingBox())!;
    const zone = (await page.locator('[data-slot=file-input-dropzone]').boundingBox())!;
    const first = (await page.locator('ul[aria-label=Uploads] li').first().boundingBox())!;
    expect(message.y).toBeGreaterThanOrEqual(zone.y + zone.height);
    expect(first.y).toBeGreaterThanOrEqual(message.y + message.height);
  });

  it.each([
    ['ltr', 'default'],
    ['rtl', 'none'],
  ] as const)('takes an upload off with the keyboard, and goes to the next one: %s, %s', async (dir, motion) => {
    const page = await show('files', { dir, motion, speed: 3 });
    const row = page.locator('ul[aria-label=Uploads] li').first();
    const [box, remove] = [(await row.boundingBox())!, (await row.getByRole('button').last().boundingBox())!];
    // The button is at the end of the row.
    expect(dir === 'rtl' ? remove.x - box.x : box.x + box.width - remove.x - remove.width).toBeLessThan(24);
    await row.focus();
    const heights = await watch(page, () => Math.round(document.querySelector('ul[aria-label=Uploads]')!.getBoundingClientRect().height), () => page.keyboard.press('Delete'));
    if (motion === 'none') expect(heights).toHaveLength(2);
    else glides(heights);
    expect(await page.evaluate(() => document.activeElement!.closest('li')?.textContent)).toContain('Floor plan.pdf');
  });

  // Filters ------------------------------------------------------------------------------------------

  const place = (name: string) => {
    const card = [...document.querySelectorAll('li')].find((card) => card.querySelector('h2')!.textContent === name)!.getBoundingClientRect();
    return [Math.round(card.x), Math.round(card.y)] as const;
  };

  it.each(['ltr', 'rtl'] as const)('glides the places that stay to the start of the list: %s', async (dir) => {
    const page = await show('filters', { dir, speed: 3, viewport: { width: 1100, height: 800 } });
    const seen = await watch(page, place, () => button(page, 'Cabin').click(), 'Snow Cabin');
    const [from, to] = [seen[0]!, seen.at(-1)!];
    expect(from).not.toEqual(to);
    expect(new Set(seen.map(String)).size).toBeGreaterThan(4);
    const start = await page.evaluate((dir) => document.querySelector('ul')!.getBoundingClientRect()[dir === 'rtl' ? 'right' : 'left'], dir);
    const first = (await page.locator('li').first().boundingBox())!;
    expect(Math.abs((dir === 'rtl' ? first.x + first.width : first.x) - start)).toBeLessThan(1);
  });

  it('changes the list at once at level none', async () => {
    const page = await show('filters', { motion: 'none', viewport: { width: 1100, height: 800 } });
    expect(new Set((await watch(page, place, () => button(page, 'Cabin').click(), 'Snow Cabin')).map(String)).size).toBe(2);
    await button(page, 'Clear all').click();
    await page.waitForFunction(() => document.querySelectorAll('li').length === 9);
  });

  // A chip has another shape in each style, so the price is a button of the style, apart from the chips.
  it.each(['ltr', 'rtl'] as const)('puts the price at the end of the row of chips, and fills it while a range is set: %s', async (dir) => {
    const page = await show('filters', { dir, viewport: { width: 700, height: 700 } });
    const price = button(page, /^Price/);
    const fill = () => price.evaluate((button) => getComputedStyle(button).backgroundColor);
    const [box, row] = [(await price.boundingBox())!, (await page.getByRole('status').first().boundingBox())!];
    expect(Math.abs(dir === 'rtl' ? box.x - row.x : row.x + row.width - box.x - box.width)).toBeLessThan(1);
    const empty = await fill();
    await price.click();
    await page.getByRole('slider', { name: 'Highest price' }).focus();
    await page.keyboard.press('PageDown');
    await page.keyboard.press('Escape');
    await page.mouse.move(0, 0);
    await page.evaluate(() => probe.rest(() => [...document.querySelectorAll('button')].map((button) => getComputedStyle(button).backgroundColor)));
    expect(await price.getAttribute('data-variant')).toBe('secondary');
    expect(await fill()).not.toBe(empty);
  });

  it('leaves one gap over the note that no place fits', async () => {
    const page = await show('filters');
    await button(page, 'Search places').click();
    await page.keyboard.type('nowhere');
    const note = page.locator('[data-slot=empty]');
    await note.waitFor();
    const status = (await page.getByRole('status').first().boundingBox())!;
    expect((await note.boundingBox())!.y - status.y - status.height).toBeCloseTo(16, 0);
  });

  // Page header --------------------------------------------------------------------------------------

  const line = () => {
    const { left, right, width, bottom } = document.querySelector('[data-slot=tabs-indicator]')!.getBoundingClientRect();
    const header = document.querySelector('header')!.getBoundingClientRect();
    const title = document.querySelector('h1')!.getBoundingClientRect();
    const rtl = getComputedStyle(document.documentElement).direction === 'rtl';
    const round = (value: number) => Math.round(value * 10) / 10;
    return { start: round(rtl ? title.right - right : left - title.left), width: round(width), over: round(header.bottom - bottom) };
  };

  it.each([
    ['ltr', 'default'],
    ['rtl', 'default'],
    ['ltr', 'none'],
  ] as const)('glides the line of the tab on the border, from the edge of the title: %s, %s', async (dir, motion) => {
    const page = await show('header', { dir, motion, speed: 3 });
    const seen = await watch(page, line, () => page.getByRole('tab', { name: /^Issues/ }).click());
    // The line reaches the lower edge of the header, so it lies on the border and no rule shows under it.
    expect(Math.max(...seen.map(({ over }) => over))).toBeLessThanOrEqual(0);
    expect(seen[0]!.start).toBeLessThanOrEqual(1);
    if (motion === 'none') expect(seen).toHaveLength(2);
    else glides(seen.map(({ start }) => start));
    expect(await page.getByRole('tabpanel').textContent()).not.toContain('Milestones');
    await page.keyboard.press(dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight');
    await page.waitForFunction(() => document.activeElement!.textContent === 'Files');
    expect(await page.evaluate(() => document.querySelector('[role=tablist]')!.parentElement!.scrollTop)).toBe(0);
  });
});
