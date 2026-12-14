// The calendar of a date picker as it opens and closes, as a popover and as a sheet, where focus goes,
// and the Clear button, which CSS hides. jsdom has no layout and no transition, so the specs see only
// the attributes.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/date-picker';

declare const app: App;

const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const PHONE = { width: 390, height: 780 };
const source = () =>
  buildPage('date-picker', [`${TREE}/date-picker/date-picker.ts`, `${TREE}/calendar/calendar.ts`, `${TREE}/button/button.ts`, `${TREE}/input/input.ts`, `${TREE}/input-group/input-group.ts`]);

/** How visible the calendar is and how it is moved and scaled, after each frame of a click. */
const frames = (page: Page, click: string, popup = 'popup') =>
  page.evaluate(
    async ([click, popup]) => {
      const read = () => {
        const { opacity, transform, display } = getComputedStyle(probe.at(popup));
        const { a: scale, m42: y } = transform === 'none' ? new DOMMatrix() : new DOMMatrix(transform);
        return { shown: display !== 'none', opacity: Number(opacity), scale, y };
      };
      const seen = probe.rest(read);
      document.querySelector<HTMLElement>(click)!.click();
      return seen;
    },
    [click, popup] as const,
  );
const focused = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute('data-value') ?? document.activeElement?.id);
const box = (page: Page, id: string) => page.evaluate((id) => probe.box(id), id);

describeMotion('date picker', source, ({ engine, open }) => {
  it('opens the calendar under the field, on the chosen day, with no movement left', async () => {
    const page = await open({ speed: 6 });
    const seen = await frames(page, '#trigger');
    const moving = seen.filter(({ shown, opacity }) => shown && opacity < 1);
    expect(moving.length).toBeGreaterThan(2);
    expect(Math.min(...moving.map(({ opacity }) => opacity))).toBeLessThan(0.5);
    expect(Math.min(...moving.map(({ scale }) => scale))).toBeLessThan(0.99);
    expect(seen.at(-1)).toEqual({ shown: true, opacity: 1, scale: 1, y: 0 });
    expect(await focused(page)).toBe('2026-10-16');
    const [field, popup] = [await box(page, 'box'), await box(page, 'popup')];
    expect(popup.y - (field.y + field.height)).toBeCloseTo(4, 0);
    expect(Math.abs(popup.x - field.x)).toBeLessThanOrEqual(1);
  });

  it('wraps the presets at the width of the calendar', async () => {
    const page = await open({ motion: 'none' });
    await frames(page, '#trigger');
    const [popup, calendar, rows] = await page.evaluate(() => {
      const popup = probe.at('popup');
      const chips = [...popup.querySelectorAll('[data-slot="date-picker-preset"]')];
      return [popup.clientWidth, popup.querySelector('.group\\/calendar')!.clientWidth, new Set(chips.map((chip) => Math.round(chip.getBoundingClientRect().y))).size];
    });
    expect(popup).toBe(calendar);
    expect(rows).toBeGreaterThan(1);
    // The row starts where the calendar does, and a long text ends in dots before the other edge.
    const ends = await page.evaluate(() => {
      const popup = probe.at('popup');
      const chips = [...popup.querySelectorAll<HTMLElement>('[data-slot="date-picker-preset"]')];
      const grid = popup.querySelector('table')!.getBoundingClientRect();
      const long = chips.at(-1)!;
      const box = long.getBoundingClientRect();
      return { start: chips[0]!.getBoundingClientRect().x - grid.x, end: grid.right - box.right, cut: long.scrollWidth > long.clientWidth, dots: getComputedStyle(long).textOverflow, height: box.height };
    });
    expect(Math.abs(ends.start)).toBeLessThan(0.6);
    expect(ends.end).toBeGreaterThan(-0.6);
    expect([ends.cut, ends.dots, ends.height]).toEqual([true, 'ellipsis', 28]);
  });

  it('closes on a preset and gives focus to the trigger', async () => {
    const page = await open({ speed: 3 });
    await frames(page, '#trigger');
    const seen = await frames(page, '#popup [data-slot="date-picker-preset"]:nth-of-type(2)');
    expect(seen.some(({ shown, opacity }) => shown && opacity > 0 && opacity < 1)).toBe(true);
    expect(seen.at(-1)!.shown).toBe(false);
    expect(await focused(page)).toBe('trigger');
    expect(await page.evaluate(() => app.date())).toBe('2026-10-17');
  });

  it.each(['in place', 'in a container'])('is touched when focus has left it and its calendar, once: %s', async (where) => {
    const page = await open({ motion: 'none' });
    const touches = () => page.evaluate(() => probe.wait(60).then(() => app.touches));
    if (where !== 'in place') await page.evaluate(() => (app.container.set(document.body), probe.frame()));
    await page.click('#input');
    await page.click('#trigger');
    await page.waitForFunction(() => document.activeElement!.getAttribute('data-value') === '2026-10-16');
    expect(await touches()).toBe(0);
    // The page of the next month draws other days, and the one with focus goes.
    for (const key of ['PageDown', 'PageDown', 'ArrowRight']) await page.keyboard.press(key);
    expect(await touches()).toBe(0);
    await page.keyboard.press('Escape');
    expect(await focused(page)).toBe('trigger');
    expect(await touches()).toBe(0);
    await page.evaluate(() => probe.at('after').focus());
    expect(await touches()).toBe(1);
    // A press outside closes the calendar, and takes focus with it.
    await page.click('#trigger');
    await page.waitForFunction(() => document.activeElement!.hasAttribute('data-value'));
    await page.evaluate(() => probe.at('range-box').querySelector('input')!.focus());
    await page.waitForFunction(() => getComputedStyle(probe.at('popup')).display === 'none');
    expect(await touches()).toBe(2);
  });

  it('takes Clear away with its place kept, focus in the field and no tab stop', async () => {
    const page = await open();
    const before = await box(page, 'trigger');
    await page.click('#clear');
    expect(await focused(page)).toBe('input');
    const look = () => page.evaluate(() => getComputedStyle(probe.at('clear')).visibility);
    await expect.poll(look).toBe('hidden');
    expect(await box(page, 'trigger')).toEqual(before);
    // WebKit leaves buttons out of the Tab order unless Alt is held, as Safari does.
    await page.keyboard.press(engine === 'webkit' ? 'Alt+Tab' : 'Tab');
    expect(await focused(page)).toBe('trigger');
    await page.evaluate(() => app.date.set('2026-10-20'));
    await expect.poll(look).toBe('visible');
    // Text that is no date can be cleared too.
    await page.click('#clear');
    await expect.poll(look).toBe('hidden');
    await page.fill('#input', 'soon');
    await page.keyboard.press('Enter');
    await expect.poll(look).toBe('visible');
  });

  it('is a sheet over the bottom of a phone, which only slides', async () => {
    const page = await open({ viewport: PHONE, speed: 3 });
    await page.evaluate(async () => {
      app.presentation.set('sheet');
      await probe.frame();
    });
    const seen = await frames(page, '#trigger');
    expect(new Set(seen.filter(({ shown }) => shown).map(({ scale, y }) => `${scale} ${y}`))).toEqual(new Set(['1 0']));
    // ui-sdk moves a sheet with a spring of its own, after the fade may have ended.
    await expect.poll(async () => Math.round((await box(page, 'popup')).y + (await box(page, 'popup')).height)).toBe(PHONE.height);
    const popup = await box(page, 'popup');
    expect([popup.x, popup.width]).toEqual([0, PHONE.width]);
    expect(await page.evaluate(() => getComputedStyle(probe.at('popup')).borderBottomLeftRadius)).toBe('0px');
  });

  it('puts two months under each other on a phone, inside the screen', async () => {
    const page = await open({ viewport: { width: 390, height: 500 }, motion: 'none' });
    await frames(page, '#range-trigger', 'range-popup');
    const popup = await box(page, 'range-popup');
    expect(popup.x).toBeGreaterThanOrEqual(0);
    expect(popup.x + popup.width).toBeLessThanOrEqual(390);
    expect(popup.y).toBeGreaterThanOrEqual(0);
    expect(popup.y + popup.height).toBeLessThanOrEqual(500);
    const [first, second] = await page.evaluate(() => [...probe.at('range-popup').querySelectorAll('table')].map((table) => table.getBoundingClientRect().y));
    expect(second).toBeGreaterThan(first! + 100);
    expect(await page.evaluate(() => probe.at('range-popup').scrollHeight > probe.at('range-popup').clientHeight)).toBe(true);
  });

  it('only fades with reduced motion, and is there at once at level none', async () => {
    const reduced = await frames(await open({ motion: 'reduced', speed: 3 }), '#trigger');
    expect(reduced.every(({ scale, y }) => scale === 1 && y === 0)).toBe(true);
    expect(reduced.some(({ shown, opacity }) => shown && opacity < 1)).toBe(true);
    const none = await frames(await open({ motion: 'none' }), '#trigger');
    // ui-sdk gives every popup one frame in its starting style. Nothing is between that frame and the end.
    expect(none.filter(({ opacity, scale, y }) => ![0, 1].includes(opacity) || scale !== 1 || y !== 0)).toEqual([]);
    expect(none.at(-1)).toEqual({ shown: true, opacity: 1, scale: 1, y: 0 });
  });
});
