// The motion demos of the card page: a lift that holds under the pointer, details that fade before the
// card closes, and a number that rolls on first view. jsdom has no layout and no transition.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { watch } from './hand';
import { buildPage, describeMotion } from './harness';

const ui = (name: string) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`;
const demo = (name: string) => `projects/docs/src/app/examples/card/${name}-demo.ts`;
const source = () =>
  buildPage('card', [...['card', 'button', 'badge', 'collapsible', 'animated-counter', 'sparkline'].map(ui), ...['expandable', 'hover', 'metric'].map(demo)]);

const top = () => Math.round(probe.at('hover').querySelector('[data-slot="card"]')!.getBoundingClientRect().top * 10) / 10;
/** The height of the panel and how solid its content is. */
const panel = () => {
  const element = probe.at('expandable').querySelector<HTMLElement>('.motion-collapse')!;
  return [element.getBoundingClientRect().height, Number(getComputedStyle(element).opacity)] as const;
};
const box = (page: Page) =>
  page.evaluate(() => {
    const { x, y, width, height } = probe.at('hover').querySelector('[data-slot="card"]')!.getBoundingClientRect();
    return { x, y, width, height };
  });

describeMotion('card', source, ({ open }) => {
  it('lifts under the pointer and stays up at its bottom edge', async () => {
    const page = await open({ speed: 4 });
    const card = await box(page);
    const tops = await watch(page, top, () => page.mouse.move(card.x + card.width / 2, card.y + card.height - 1));
    expect(tops.at(-1)).toBeCloseTo(card.y - 4, 0);
    expect(tops.filter((value) => value > card.y - 3.8 && value < card.y - 0.2).length).toBeGreaterThan(2);
    // The pointer is now under the card. One that loses it comes down again.
    const held = await watch(page, top, () => page.mouse.move(card.x + card.width / 2 + 20, card.y + card.height - 1, { steps: 4 }));
    expect(held).toEqual([tops.at(-1)]);
    expect((await watch(page, top, () => page.mouse.move(0, 0))).at(-1)).toBeCloseTo(card.y, 0);
  });

  it.each([
    ['reduced', 4],
    ['none', 0],
  ] as const)('moves in one step or not at all, and still changes its shadow: %s', async (motion, distance) => {
    const page = await open({ motion });
    const card = await box(page);
    const shadow = () => getComputedStyle(probe.at('hover').querySelector('[data-slot="card"]')!).boxShadow;
    const before = await page.evaluate(shadow);
    const tops = await watch(page, top, () => page.mouse.move(card.x + 20, card.y + 20));
    expect(tops).toHaveLength(distance ? 2 : 1);
    expect(tops.at(-1)).toBeCloseTo(card.y - distance, 0);
    await page.waitForFunction((before) => getComputedStyle(probe.at('hover').querySelector('[data-slot="card"]')!).boxShadow !== before, before);
  });

  it('follows its link from its last pixel, and rings the card for the keyboard', async () => {
    const page = await open();
    const card = await box(page);
    const ring = () => getComputedStyle(probe.at('hover').querySelector('[data-slot="card"]')!).outlineStyle;
    await page.mouse.move(card.x + card.width / 2, card.y + card.height - 2);
    await page.waitForFunction((y) => probe.at('hover').querySelector('[data-slot="card"]')!.getBoundingClientRect().top < y - 3.9, card.y);
    expect(await page.evaluate(ring)).toBe('none');
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForFunction(() => location.hash === '#invite');
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await page.keyboard.press('Shift');
    await page.evaluate(() => probe.at('hover').querySelector('a')!.focus());
    await page.waitForFunction(() => document.activeElement!.matches(':focus-visible'));
    expect(await page.evaluate(ring)).toBe('solid');
  });

  it('opens the details with the card, and fades them before the card closes', async () => {
    const page = await open({ speed: 6 });
    await page.evaluate(() => probe.at('expandable').querySelector<HTMLElement>('[aria-expanded]')!.focus());
    const opening = await watch(page, panel, () => page.keyboard.press('Enter'));
    const [full] = opening.at(-1)!;
    expect(full).toBeGreaterThan(100);
    expect(opening.at(-1)![1]).toBe(1);
    expect(opening.filter(([height]) => height > 2 && height < full - 2).length).toBeGreaterThan(2);

    const closing = await watch(page, panel, () => page.keyboard.press('Enter'));
    expect(closing.at(-1)![0]).toBe(0);
    // The panel keeps its height while the details fade, and they are faint when it starts to move.
    expect(closing.filter(([height, opacity]) => height === full && opacity > 0.05 && opacity < 0.95).length).toBeGreaterThan(1);
    const moving = closing.filter(([height]) => height > 2 && height < full - 1);
    expect(moving.length).toBeGreaterThan(1);
    expect(moving.every(([, opacity]) => opacity < 0.35)).toBe(true);
  });

  it('turns back in the middle of a close', async () => {
    const page = await open({ speed: 4 });
    await page.evaluate(() => probe.at('expandable').querySelector<HTMLElement>('[aria-expanded]')!.focus());
    const full = (await watch(page, panel, () => page.keyboard.press('Enter'))).at(-1)![0];
    const states = await watch(page, panel, async () => {
      await page.keyboard.press('Enter');
      await page.waitForTimeout(100);
      await page.keyboard.press('Enter');
    });
    expect(states.at(-1)).toEqual([full, 1]);
  });

  it.each(['reduced', 'none'] as const)('opens and closes the card at once: %s', async (motion) => {
    const page = await open({ motion });
    const press = () => page.evaluate(async () => {
      const read = probe.rest(() => probe.at('expandable').querySelector('.motion-collapse')!.getBoundingClientRect().height);
      probe.at('expandable').querySelector<HTMLElement>('[aria-expanded]')!.click();
      return read;
    });
    expect(await press()).toHaveLength(2);
    const closing = await press();
    expect(closing).toHaveLength(2);
    expect(closing[1]).toBe(0);
  });

  it('rolls the numbers up from 0 when the cards scroll into view', async () => {
    const page = await open({ speed: 4 });
    const wheels = await page.evaluate(async () => {
      const places = () =>
        [...probe.at('metric').querySelectorAll('.motion-roll')].map((wheel) => {
          const window = wheel.parentElement!.getBoundingClientRect();
          return Math.round(((window.top - wheel.getBoundingClientRect().top) / window.height) * 100) / 100;
        });
      const seen = probe.rest(places);
      probe.at('metric').scrollIntoView();
      return seen;
    });
    const digits = [4, 8, 2, 9, 0, 1, 2, 8, 4];
    expect(wheels.at(-1)).toEqual(digits);
    expect(wheels.some((places) => places.length === digits.length && places.every((place) => place < 1))).toBe(true);
  });
});
