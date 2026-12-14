// The indicator of the pagination against the link of the current page, in pixels, and that link against
// the one of a pagination without an indicator. jsdom has no layout, so the specs see boxes of 0px.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/pagination';

declare const app: App;

/** How far the edges of two elements are apart, at most. */
const apart = (page: Page, one: string, other: string) =>
  page.evaluate(
    ([one, other]) => {
      const [a, b] = [probe.at(one!).getBoundingClientRect(), probe.at(other!).getBoundingClientRect()];
      return Math.max(...(['left', 'top', 'width', 'height'] as const).map((edge) => Math.abs(a[edge] - b[edge])));
    },
    [one, other],
  );
const settled = (page: Page, id = 'fill') => page.evaluate((id) => probe.rest(() => Object.values(probe.box(id))), id);
const look = (page: Page, id: string) =>
  page.evaluate(
    async (id) =>
      (
        await probe.rest(() => {
          const { backgroundColor, borderColor, borderWidth, borderRadius, boxShadow } = getComputedStyle(probe.at(id));
          return { backgroundColor, borderColor, borderWidth, borderRadius, boxShadow: /[1-9]/.test(boxShadow.replace(/rgba?\([^)]*\)/g, '')) };
        })
      ).at(-1)!,
    id,
  );

const CLEAR = 'rgba(0, 0, 0, 0)';
const MOVES = ['transform', 'width', 'height'];
const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () => buildPage('pagination', [`${TREE}/pagination/pagination.ts`, `${TREE}/button/button.ts`]);

describeMotion('pagination', source, ({ open }) => {
  it.each(['light', 'dark'] as const)('draws what the link of the current page draws without it, and the link draws nothing: %s', async (scheme) => {
    const page = await open();
    await page.evaluate((dark) => document.documentElement.classList.toggle('dark', dark), scheme === 'dark');
    expect(await apart(page, 'fill', 'page-2')).toBeLessThan(0.1);
    expect(await look(page, 'fill')).toEqual(await look(page, 'plain-page-2'));
    expect(await look(page, 'page-2')).toMatchObject({ backgroundColor: CLEAR, borderColor: CLEAR, boxShadow: false });
  });

  it('is in place at load and did not glide there', async () => {
    const page = await open();
    await page.evaluate(() => probe.wait(300));
    expect(await apart(page, 'fill', 'page-2')).toBeLessThan(0.1);
    expect((await page.evaluate(() => probe.transitions('fill'))).filter((property) => MOVES.includes(property))).toEqual([]);
  });

  it.each(['ltr', 'rtl'] as const)('glides through the places between two pages, and takes the width of the next: %s', async (dir) => {
    const page = await open({ dir, speed: 6 });
    const { lefts, from, to } = await page.evaluate(async () => {
      const left = () => probe.box('fill').x;
      const [from, to] = [left(), probe.box('page-4').x];
      probe.at('page-4').click();
      return { lefts: await probe.rest(left), from, to };
    });
    expect(Math.sign(to - from)).toBe(dir === 'ltr' ? 1 : -1);
    expect(lefts.filter((left) => left > Math.min(from, to) + 2 && left < Math.max(from, to) - 2).length).toBeGreaterThan(2);
    expect(await apart(page, 'fill', 'page-4')).toBeLessThan(0.1);
  });

  // `motion-press` would scale the link as the mouse is released, which is when it is measured.
  it('is on the whole link after a press of the mouse', async () => {
    const page = await open();
    const width = await page.evaluate(() => probe.box('page-3').width);
    await page.hover('#page-3');
    await page.mouse.down();
    await page.evaluate(() => probe.wait(150));
    expect(await page.evaluate(() => probe.box('page-3').width)).toBe(width);
    await page.mouse.up();
    await settled(page);
    expect(await apart(page, 'fill', 'page-3')).toBeLessThan(0.1);
  });

  it('leaves the current link its border under the keyboard focus', async () => {
    const page = await open();
    const focused = async (id: string) => {
      // Safari does not go to links with Tab. Focus given by a script after a key is shown as a key gives it.
      await page.focus('#before');
      await page.keyboard.press('Tab');
      await page.focus(`#${id}`);
      expect(await page.evaluate((id) => probe.at(id).matches(':focus-visible'), id)).toBe(true);
      return (await look(page, id)).borderColor;
    };
    const ring = await focused('page-2');
    expect(ring).not.toBe(CLEAR);
    expect(await focused('plain-page-2')).toBe(ring);
  });

  it('is as faint as the link when that is disabled', async () => {
    const page = await open();
    await page.evaluate(() => app.disabled.set(true));
    const opacity = (id: string) => page.evaluate(async (id) => (await probe.rest(() => getComputedStyle(probe.at(id)).opacity)).at(-1), id);
    expect([await opacity('fill'), await opacity('page-2')]).toEqual(['0.5', '0.5']);
  });

  it('fades out when no page is the current one', async () => {
    const page = await open();
    await page.evaluate(() => app.page.set(9));
    const opacities = await page.evaluate(() => probe.rest(() => Number(getComputedStyle(probe.at('fill')).opacity)));
    expect(opacities.at(-1)).toBe(0);
  });

  it.each(['reduced', 'none', 'system'] as const)('jumps to the next page: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const ends = [probe.box('page-2').x, probe.box('page-4').x];
      probe.at('page-4').click();
      return { lefts: await probe.rest(() => probe.box('fill').x), ends };
    });
    expect(seen.lefts.every((left) => seen.ends.some((end) => Math.abs(end - left) < 0.2))).toBe(true);
    expect(await apart(page, 'fill', 'page-4')).toBeLessThan(0.1);
  });
});
