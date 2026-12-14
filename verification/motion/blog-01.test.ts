// The blog-01 block: the cards of a row come in one after the other, and a card lifts and stays
// lifted with the pointer on its lower edge.
import { expect, it } from 'vitest';

import { watch } from './hand';
import { buildPage, describeMotion } from './harness';

const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const parts = ['avatar', 'badge', 'button', 'card'].map((name) => `${TREE}/${name}/${name}.ts`);
const source = () => buildPage('blog-01', [...parts, 'projects/registry/src/blocks/blog-01/index.ts']);

describeMotion('blog-01', source, ({ open }) => {
  it.each([
    [1280, [0, 1, 2, 0, 1, 2]],
    [800, [0, 1, 0, 1, 0, 1]],
    [375, [0, 0, 0, 0, 0, 0]],
  ])('counts the cards of each row from 0 at %s px', async (width, places) => {
    // Everything is on the screen, and a card that does not wait has its delay all the same.
    const page = await open({ viewport: { width, height: 4000 } });
    const delays = await page.evaluate(() => [...document.querySelectorAll('li')].slice(1).map((item) => parseFloat(getComputedStyle(item).transitionDelay)));
    const step = 0.03;
    expect(delays.map((delay) => Math.round(delay / step))).toEqual(places);
  });

  it('keeps the text of the wide card as far from its picture as from its other edge', async () => {
    const page = await open({ motion: 'none', viewport: { width: 1280, height: 1400 } });
    const [start, end] = await page.evaluate(() => {
      const card = document.querySelector('[data-wide]')!;
      const header = card.querySelector('[data-slot=card-header]')!;
      const { paddingLeft, paddingRight } = getComputedStyle(header);
      const box = header.getBoundingClientRect();
      return [
        box.left + parseFloat(paddingLeft) - card.querySelector('img')!.getBoundingClientRect().right,
        card.getBoundingClientRect().right - box.right + parseFloat(paddingRight),
      ];
    });
    expect(start).toBe(end);
  });

  it('hides no card that is on the screen at load, and reveals the ones below it', async () => {
    const page = await open({ viewport: { width: 1280, height: 600 } });
    const waiting = () => page.evaluate(() => [...document.querySelectorAll('li')].map((item) => item.getAttribute('data-reveal')));
    await page.waitForFunction(() => document.querySelectorAll('[data-reveal=pending]').length > 0);
    expect((await waiting())[0]).toBeNull();
    await page.evaluate(() => document.querySelector('li:last-child')!.scrollIntoView({ behavior: 'instant' }));
    await page.waitForFunction(() => getComputedStyle(document.querySelector('li:last-child')!).opacity === '1');
    expect((await waiting()).at(-1)).toBe('shown');
  });

  it('lifts a card, and keeps it up with the pointer on its lower edge', async () => {
    const page = await open({ speed: 6, viewport: { width: 1280, height: 1400 } });
    const { x, y, width, height } = (await page.locator('li').nth(1).boundingBox())!;
    const top = () => Math.round(document.querySelectorAll('[data-slot=card]')[1]!.getBoundingClientRect().y * 10) / 10;
    const tops = await watch(page, top, () => page.mouse.move(x + width / 2, y + height - 1));
    expect(tops.at(-1)).toBeCloseTo(y - 4, 0);
    // Up and not down again on the way.
    expect(tops).toEqual([...tops].sort((a, b) => b - a));
    expect(tops.length).toBeGreaterThan(3);
  });

  it('leaves the card in its place at the level none', async () => {
    const page = await open({ motion: 'none', viewport: { width: 1280, height: 1400 } });
    const card = page.locator('[data-slot=card]').nth(1);
    const before = await card.boundingBox();
    await card.hover();
    expect(await card.boundingBox()).toEqual(before);
  });
});
