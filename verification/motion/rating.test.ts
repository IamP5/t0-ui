// The stars of a rating as they are drawn: the fill of each one, in which order they fill, the pop of a
// new score, and that a press lands on the half the pointer is over. jsdom has no layout and no motion.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/rating';

declare const app: App;

const source = () => buildPage('rating', ['projects/registry/styles/ui-sdk-nova/ui/rating/rating.ts', 'projects/registry/styles/ui-sdk-nova/ui/field/field.ts']);

/** Puts `fills()` and `scales()` on the page: how much of each star is drawn full, from 0 to 1, and how large each star is. */
const helpers = (page: Page) =>
  page.evaluate(() => {
    const layers = (id: string) => [...probe.at(id).querySelectorAll('.motion-wipe')];
    Object.assign(globalThis, {
      fills: (id: string) => layers(id).map((layer) => Math.round(Number(getComputedStyle(layer).getPropertyValue('--motion-wipe-amount')) * 100) / 100),
      clips: (id: string) => layers(id).map((layer) => getComputedStyle(layer).clipPath),
      scales: (id: string) =>
        layers(id).map((layer) => {
          const { scale } = getComputedStyle(layer.parentElement!);
          const { transform } = getComputedStyle(layer.parentElement!);
          return scale === 'none' ? new DOMMatrix(transform).a : Number(scale.split(' ')[0]);
        }),
    });
  });
declare const clips: (id: string) => string[];
declare const scales: (id: string) => number[];

/** The box of a star of `id`, by its place from 0. */
const starBox = (page: Page, id: string, at: number) =>
  page.evaluate(
    ([id, at]) => {
      const { x, y, width, height } = probe.at(id).querySelectorAll('[data-slot="rating-item"]')[at]!.getBoundingClientRect();
      return { x, y, width, height };
    },
    [id, at] as const,
  );
/** The end of `inset(0 12% 0 0)` that is cut off, as a share, for each star. */
const cuts = (values: readonly string[]) =>
  values.map((clip) => Math.max(...[...clip.matchAll(/([\d.]+)%/g)].map(([, share]) => Number(share)), 0) / 100);

describeMotion('rating', source, ({ open }) => {
  it('draws its score at load and moves nothing', async () => {
    const page = await open();
    await helpers(page);
    const seen = await page.evaluate(async () => {
      await probe.wait(200);
      return { clips: clips('half'), scales: scales('half'), running: document.getAnimations().length };
    });
    expect(cuts(seen.clips)).toEqual([0, 0, 0.5, 1, 1]);
    expect([seen.scales, seen.running]).toEqual([[1, 1, 1, 1, 1], 0]);
  });

  it('fills the stars of a new score one after the other, and empties them from the end', async () => {
    const page = await open({ speed: 4 });
    await helpers(page);
    const frames = (score: number) =>
      page.evaluate(async (score) => {
        const seen = probe.rest(() => clips('rating'));
        app.score.set(score);
        return seen;
      }, score);
    const up = (await frames(5)).map(cuts);
    expect(up.at(-1)).toEqual([0, 0, 0, 0, 0]);
    expect(up.every(([, second, , , fifth]) => second! <= fifth!)).toBe(true);
    expect(up.some(([, second, , , fifth]) => second! < fifth! - 0.1)).toBe(true);
    const down = (await frames(1)).map(cuts);
    expect(down.at(-1)).toEqual([0, 1, 1, 1, 1]);
    expect(down.every(([, second, , , fifth]) => second! <= fifth!)).toBe(true);
    expect(down.some(([, second, , , fifth]) => second! < fifth! - 0.1)).toBe(true);
  });

  it('pops only the stars a press fills, and is ready to pop them again', async () => {
    const page = await open({ speed: 3 });
    await helpers(page);
    const press = (name: string) =>
      page.evaluate(async (name) => {
        const seen = probe.rest(() => scales('rating'));
        probe.at('rating').querySelector<HTMLElement>(`[aria-label="${name}"]`)!.click();
        return seen;
      }, name);
    const moved = (seen: readonly (readonly number[])[]) => [0, 1, 2, 3, 4].filter((star) => seen.some((scales) => Math.abs(scales[star]! - 1) > 0.02));
    expect(moved(await press('3 stars'))).toEqual([1, 2]);
    expect(moved(await press('1 star'))).toEqual([0]);
    expect(moved(await press('3 stars'))).toEqual([1, 2]);
    expect(await page.evaluate(() => probe.at('rating').querySelectorAll('.motion-pop').length)).toBe(0);
  });

  it('does not shrink a star that the pointer had filled when a press picks it', async () => {
    const page = await open({ speed: 3 });
    await helpers(page);
    const { x, y, width, height } = await starBox(page, 'rating', 3);
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.evaluate(() => probe.rest(() => clips('rating')));
    const frames = await watch(page, () => scales('rating'), async () => {
      await page.mouse.down();
      await page.mouse.up();
    });
    expect(Math.max(...frames.map((scales) => scales[3]!))).toBeGreaterThan(1.1);
    expect(Math.min(...frames.flat())).toBeGreaterThan(0.95);
    expect(new Set(frames.flatMap((scales) => [scales[0], scales[1], scales[2], scales[4]]))).toEqual(new Set([1]));
    expect(frames.at(-1)).toEqual([1, 1, 1, 1, 1]);
  });

  it('is as wide as its stars in a field, so the preview ends beside them', async () => {
    const page = await open();
    await helpers(page);
    const { x, y, width, height } = await starBox(page, 'field', 4);
    const shown = async () => cuts(await page.evaluate(async () => (await probe.rest(() => clips('field'))).at(-1)!));
    await page.mouse.move(x + width / 2, y + height / 2);
    expect(await shown()).toEqual([0, 0, 0, 0, 0]);
    await page.mouse.move(x + width + 20, y + height / 2);
    expect(await shown()).toEqual([0, 0, 1, 1, 1]);
  });

  it('draws an icon in the size of its own class', async () => {
    const page = await open();
    const width = (id: string) => page.evaluate((id) => probe.at(id).querySelector('svg')!.getBoundingClientRect().width, id);
    expect([await width('rating'), await width('large')]).toEqual([20, 32]);
  });

  it.each(['ltr', 'rtl'] as const)('picks the half the pointer is over, and an arrow key moves the score: %s', async (dir) => {
    const page = await open({ dir });
    await helpers(page);
    const { x, y, width, height } = await starBox(page, 'half', 3);
    await page.mouse.click(x + width * (dir === 'ltr' ? 0.25 : 0.75), y + height / 2);
    const picked = () => page.evaluate(() => probe.at('half').querySelector('[aria-checked="true"]')?.getAttribute('aria-label'));
    expect(await picked()).toBe('3.5 stars');
    await page.mouse.move(0, 0);
    await page.evaluate(() => probe.rest(() => clips('half')));
    expect(cuts(await page.evaluate(() => clips('half')))).toEqual([0, 0, 0, 0.5, 1]);
    // The empty half is the one at the end of the line.
    const [, right, , left] = (await page.evaluate(() => clips('half')))[3]!.replace('inset(', '').split(/[ )]/);
    expect(dir === 'ltr' ? parseFloat(right!) : parseFloat(left ?? right!)).toBe(50);
    await page.keyboard.press('ArrowUp');
    expect(await picked()).toBe('3 stars');
    await page.keyboard.press(dir === 'ltr' ? 'ArrowRight' : 'ArrowLeft');
    expect(await picked()).toBe('3.5 stars');
  });

  it('shows where the focus is, and gives each star 24 pixels to press', async () => {
    const page = await open();
    await page.focus('#before');
    await page.keyboard.press('Tab');
    const shadow = (at: number) =>
      page.evaluate((at) => getComputedStyle(probe.at('rating').querySelectorAll('[data-slot="rating-item"]')[at]!).boxShadow, at);
    await page.evaluate(() => probe.rest(() => getComputedStyle(probe.at('rating').querySelector('[data-slot="rating-item"]')!).boxShadow));
    expect(await shadow(0)).toMatch(/3px/);
    expect(await shadow(1)).not.toMatch(/ 3px/);
    const { width, height } = await starBox(page, 'small', 0);
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
  });

  it.each(['reduced', 'none', 'system'] as const)('shows the new score at once and moves nothing: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    await helpers(page);
    const seen = await page.evaluate(async () => {
      const frames = probe.rest(() => ({ clips: clips('rating'), scales: scales('rating') }));
      probe.at('rating').querySelector<HTMLElement>('[aria-label="4 stars"]')!.click();
      return frames;
    });
    expect(seen.flatMap(({ scales }) => scales).every((scale) => Math.abs(scale - 1) < 0.001)).toBe(true);
    expect([...new Set(seen.flatMap(({ clips }) => cuts(clips)))].every((cut) => cut === 0 || cut === 1)).toBe(true);
    expect(cuts(seen.at(-1)!.clips)).toEqual([0, 0, 0, 0, 1]);
  });
});
