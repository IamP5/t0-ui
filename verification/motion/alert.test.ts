// The two demos of the alert page that move. A dismissed alert folds away, so what is below it closes
// the gap without a jump at the end, and focus goes to a place that stays. A changing status fades
// its icon and its text in their place, and the alert keeps its size.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

const source = () =>
  buildPage('alert', [
    'projects/docs/src/app/examples/alert/dismiss-demo.ts',
    'projects/docs/src/app/examples/alert/status-demo.ts',
    ...['alert', 'button'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`),
  ]);

const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);

/** Presses the button with this name in the dismissible demo. Gives the place of the text below on each frame. */
const below = (page: Page, name: string): Promise<number[]> =>
  page.evaluate((name) => {
    const demo = probe.at('dismiss');
    const places = probe.rest(() => Math.round(demo.querySelector('section > p')!.getBoundingClientRect().y * 10) / 10);
    const buttons = [...demo.querySelectorAll('button')];
    buttons.find((button) => (button.ariaLabel ?? button.textContent!.trim()) === name)!.click();
    return places;
  }, name);

const CARD = 'Dismiss: Your card expires this month';
const INVOICE = 'Dismiss: Your invoice is ready';

describeMotion('alert', source, ({ open }) => {
  it('folds a dismissed alert away, and what is below it closes the gap with no jump', async () => {
    const page = await open({ speed: 4 });
    const height = await page.evaluate(() => document.querySelector('#dismiss [data-slot="alert"]')!.getBoundingClientRect().height);
    const places = await below(page, CARD);
    expect(places.length).toBeGreaterThan(5);
    expect(places).toEqual(sorted(places).reverse());
    // The alert and the 16px under it, which fold together.
    expect(places[0]! - places.at(-1)!).toBeCloseTo(height + 16, 0);
    expect(places.at(-2)! - places.at(-1)!).toBeLessThan(16);
    expect(await page.evaluate(() => document.querySelectorAll('#dismiss [data-slot="alert"]').length)).toBe(1);
  });

  it('opens the gap again for an alert that comes back, and draws the first ones at rest', async () => {
    const page = await open({ speed: 3 });
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    const [start] = await below(page, CARD);
    const places = await below(page, 'Show the alerts again');
    expect(places.length).toBeGreaterThan(5);
    expect(places).toEqual(sorted(places));
    expect(places.at(-1)).toBe(start);
  });

  it('moves focus to the next close button, and from the last alert to the section', async () => {
    const page = await open();
    const focused = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
    await page.getByRole('button', { name: CARD }).press('Enter');
    await page.waitForFunction((name) => document.activeElement?.ariaLabel === name, INVOICE);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement?.ariaLabel === 'Billing');
    await page.evaluate(() => probe.rest(() => document.querySelectorAll('#dismiss [data-slot="alert"]').length));
    expect(await focused()).toBe('Billing');
    expect(await page.evaluate(() => document.querySelectorAll('#dismiss [data-slot="alert"]').length)).toBe(0);
  });

  it.each(['none', 'reduced'] as const)('closes the gap at once at level %s', async (motion) => {
    const page = await open({ motion, speed: motion === 'none' ? undefined : 3 });
    const places = await below(page, CARD);
    expect(places).toHaveLength(2);
  });

  it('cross-fades the icon and the text of a status in one place, and keeps the size of the alert', async () => {
    const page = await open({ speed: 3 });
    const seen = await page.evaluate(async () => {
      const alert = probe.at('status').querySelector<HTMLElement>('[data-slot="alert"]')!;
      const opacity = (element: Element) => Number(getComputedStyle(element).opacity);
      const icons = [...alert.querySelectorAll('svg')];
      const titles = [...alert.querySelectorAll('[data-slot="alert-title"] > span > span')];
      const frames = probe.rest(() => ({ icons: icons.map(opacity), titles: titles.map(opacity), height: alert.getBoundingClientRect().height }));
      probe.at('status').querySelector('button')!.click();
      const texts = { title: alert.querySelector('[data-slot="alert-title"]')!, text: alert.querySelector('[data-slot="alert-description"]')! };
      return {
        frames: await frames,
        centers: icons.map((icon) => Math.round(icon.getBoundingClientRect().x + icon.getBoundingClientRect().width / 2)),
        tops: [icons[1]!.getBoundingClientRect().top, texts.title.getBoundingClientRect().top],
        gone: getComputedStyle(titles[0]!).visibility,
      };
    });
    for (const part of ['icons', 'titles'] as const) {
      expect(seen.frames[0]![part], part).toEqual([1, 0, 0]);
      expect(seen.frames.at(-1)![part], part).toEqual([0, 1, 0]);
      const both = seen.frames.some(({ [part]: [out, into] }) => out! > 0 && out! < 1 && into! > 0 && into! < 1);
      expect(both, part).toBe(true);
    }
    expect(new Set(seen.frames.map(({ height }) => height)).size).toBe(1);
    expect(new Set(seen.centers).size).toBe(1);
    // The icon is beside the title, and not in a row above it.
    expect(Math.abs(seen.tops[0]! - seen.tops[1]!)).toBeLessThan(6);
    expect(seen.gone).toBe('hidden');
  });

  it('fades the bar that the sera style draws with ::after, and adds no box where a style draws none', async () => {
    const page = await open();
    const bar = await page.evaluate(() => {
      const { content, transitionProperty, transitionDuration } = getComputedStyle(probe.at('status').querySelector('[data-slot="alert"]')!, '::after');
      return { content, transitionProperty, transitionDuration };
    });
    expect(bar).toEqual({ content: 'none', transitionProperty: 'background-color', transitionDuration: '0.15s' });
  });
});
