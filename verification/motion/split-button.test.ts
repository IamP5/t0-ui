// The split button with the real stylesheet, mouse and finger: a press of the action shrinks the whole
// pill and a press of the chevron moves nothing, the chevron turns while the menu is open, and a new
// label cross-fades while the width follows, from where it is when the label changes again halfway.
// jsdom has no layout, no transition and no :active.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { press } from './finger';
import { watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/split-button';

declare const app: App;

const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () =>
  buildPage(
    'split-button',
    ['split-button', 'button-group', 'button', 'dropdown-menu', 'action-swap', 'action-button', 'spinner'].map((name) => `${TREE}/${name}/${name}.ts`),
  );
/** The widths of the pill and its two halves once they rest. */
const sizes = (page: Page) =>
  page.evaluate(async () => (await probe.rest(() => ['split', 'main', 'more'].map((id) => probe.at(id).getBoundingClientRect().width))).at(-1)!);
const angle = () => parseFloat(getComputedStyle(probe.at('more').querySelector('svg')!).rotate) || 0;
const choose = (page: Page, method: string) => page.evaluate((method) => app.method.set(method), method);

describeMotion('split button', source, ({ engine, open }) => {
  it('shrinks the whole pill while the action is down, and nothing while the chevron is', async () => {
    const page = await open();
    const before = await sizes(page);
    await page.hover('#main');
    await page.mouse.down();
    const pressed = await sizes(page);
    expect(pressed[0]).toBeLessThan(before[0]! - 0.5);
    for (const part of [1, 2]) expect(pressed[part]! / pressed[0]!).toBeCloseTo(before[part]! / before[0]!, 3);
    await page.mouse.up();
    expect(await sizes(page)).toEqual(before);
    expect(await page.evaluate(() => app.presses)).toBe(1);
    await page.hover('#more');
    await page.mouse.down();
    expect(await sizes(page)).toEqual(before);
    await page.mouse.up();
  });

  // Chromium's touches through the DevTools protocol never set :active, so the press under a finger is
  // the mouse test above. What a finger does here is run the action and open the menu.
  it.runIf(engine === 'chromium')('runs the action once for a finger, and opens the menu for one on the chevron', async () => {
    const page = await open();
    const before = await sizes(page);
    let finger = await press(page, engine, 'touch', 'main');
    await finger.release();
    await page.waitForFunction(() => app.presses === 1);
    expect(await sizes(page)).toEqual(before);
    finger = await press(page, engine, 'touch', 'more');
    await finger.release();
    await page.waitForFunction(() => probe.at('more').getAttribute('aria-expanded') === 'true');
    expect(await page.evaluate(async () => (await probe.rest(() => getComputedStyle(probe.at('more').querySelector('svg')!).rotate)).at(-1))).toBe('180deg');
    expect(await page.evaluate(() => app.presses)).toBe(1);
  });

  it('turns the chevron while the menu is open, and back from where it is when the menu closes halfway', async () => {
    const page = await open({ speed: 6 });
    const angles = await watch(page, angle, () => page.click('#more'));
    expect(angles.at(-1)).toBe(180);
    expect(angles.filter((at) => at > 5 && at < 175).length).toBeGreaterThan(2);
    await page.keyboard.press('Escape');
    await page.evaluate(() => probe.rest(() => getComputedStyle(probe.at('more').querySelector('svg')!).rotate));
    // Open, and close again before the turn ends: it goes back from the angle it reached.
    const turns = await watch(page, angle, async () => {
      await page.click('#more');
      await page.waitForFunction(() => (parseFloat(getComputedStyle(probe.at('more').querySelector('svg')!).rotate) || 0) > 40);
      await page.keyboard.press('Escape');
    });
    const top = Math.max(...turns);
    expect(top).toBeLessThan(180);
    const back = turns.slice(turns.indexOf(top));
    expect(back).toEqual([...back].sort((a, b) => b - a));
    expect(turns.at(-1)).toBe(0);
  });

  // The width of the popup, `w-60`, is a class of the app. The page behind a sheet is inert, and an action
  // button there has a hidden spinner, which ui-sdk took for a live region to keep in reach.
  it('opens the menu as a sheet across the window, and leaves the labels behind it as they are', async () => {
    const page = await open();
    const send = () => page.evaluate(async () => (await probe.rest(() => probe.at('send').getBoundingClientRect().width)).at(-1)!);
    const before = [await sizes(page), await send()];
    await page.evaluate(() => app.presentation.set('sheet'));
    await page.click('#more');
    await page.evaluate(() => probe.rest(() => probe.at('menu').getBoundingClientRect().y));
    const menu = await page.evaluate(() => [probe.at('menu').dataset['presentation'], probe.at('menu').getBoundingClientRect().width, document.documentElement.clientWidth]);
    expect(menu).toEqual(['sheet', menu[2], menu[2]]);
    // 44px is the smallest target Apple names for a finger, and the bottom corners lie on the edge of the window.
    const look = await page.evaluate(() => {
      const menu = probe.at('menu');
      return { rows: [...menu.querySelectorAll('[role^=menuitem]')].map((row) => row.getBoundingClientRect().height), corner: getComputedStyle(menu).borderBottomLeftRadius };
    });
    expect(look.corner).toBe('0px');
    expect(look.rows.length).toBeGreaterThan(1);
    expect(Math.min(...look.rows)).toBeGreaterThanOrEqual(44);
    expect([await sizes(page), await send()]).toEqual(before);
  });

  it('cross-fades a label the menu chose while the width follows it', async () => {
    const page = await open({ speed: 4 });
    const before = await sizes(page);
    await page.click('#more');
    const frames = await watch(
      page,
      () => ({
        width: probe.at('main').getBoundingClientRect().width,
        shown: [...probe.at('main').querySelectorAll('[t0ActionSwapItem]')].map((item) => Number(getComputedStyle(item).opacity)),
      }),
      () => page.click('#Merge'),
    );
    const widths = frames.map(({ width }) => width);
    expect(widths).toEqual([...widths].sort((a, b) => b - a));
    expect(widths.filter((width) => width < before[1]! - 1 && width > widths.at(-1)! + 1).length).toBeGreaterThan(2);
    // Both labels are partly drawn in some frame: one fades out while the other fades in.
    expect(frames.some(({ shown }) => shown.filter((opacity) => opacity > 0.05 && opacity < 0.95).length === 2)).toBe(true);
    expect(await page.locator('#main').innerText()).toBe('Merge');
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe('more');
  });

  it('follows a second label from the width it reached when the first was halfway', async () => {
    const page = await open({ speed: 4 });
    const widths = await watch(
      page,
      () => probe.at('main').getBoundingClientRect().width,
      async () => {
        const from = await page.evaluate(() => probe.at('main').getBoundingClientRect().width);
        await choose(page, 'Rebase and merge, then delete the branch');
        await page.waitForFunction((from) => probe.at('main').getBoundingClientRect().width > from + 40, from);
        await choose(page, 'Merge');
      },
    );
    const top = Math.max(...widths);
    const end = await page.evaluate(() => probe.at('main').scrollWidth);
    expect(top).toBeLessThan(widths.at(-1)! + 400);
    // It turned where it was, and shrank without a jump to the long label's width.
    const back = widths.slice(widths.indexOf(top));
    expect(back).toEqual([...back].sort((a, b) => b - a));
    for (let at = 1; at < back.length; at++) expect(back[at - 1]! - back[at]!).toBeLessThan(top / 2);
    expect(Math.abs(widths.at(-1)! - end)).toBeLessThan(2);
    expect(await page.locator('#main').innerText()).toBe('Merge');
  });

  it.each([{ motion: 'none' }, { system: 'reduce' }] as const)('presses nothing, turns at once and changes the width at once: %o', async (options) => {
    const page = await open(options);
    const before = await sizes(page);
    await page.hover('#main');
    await page.mouse.down();
    await page.evaluate(() => probe.wait(150));
    expect(await sizes(page)).toEqual(before);
    await page.mouse.up();
    expect(await watch(page, angle, () => page.click('#more'))).toEqual([0, 180]);
    const widths = await watch(page, () => probe.at('main').getBoundingClientRect().width, () => page.click('#Merge'));
    expect(widths.length).toBeLessThanOrEqual(2);
  });
});
