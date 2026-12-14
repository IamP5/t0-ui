// The grip of a resizable handle answers the pointer and the focus, and the panels follow a drag at once.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

const source = () => buildPage('resizable', ['projects/registry/styles/ui-sdk-nova/ui/resizable/resizable.ts']);

/** What the grip comes to rest at. */
const grip = (page: Page, id: string) =>
  page.evaluate(async (id) => {
    const read = () => {
      const { scale, backgroundColor } = getComputedStyle(probe.at(`${id}-grip`));
      const { width, height } = probe.box(`${id}-grip`);
      return { scale: scale === 'none' ? 1 : Number(scale), color: backgroundColor, width, height };
    };
    return (await probe.rest(read)).at(-1)!;
  }, id);
const center = async (page: Page, id: string) => {
  const box = await page.evaluate((id) => probe.box(id), id);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

describeMotion('resizable handle', source, ({ open }) => {
  it.each(['across', 'down'])('grows near the pointer, stays so during a drag, and goes back: %s', async (id) => {
    const page = await open();
    const rest = await grip(page, id);
    const { x, y } = await center(page, id);
    const [dx, dy] = id === 'across' ? [1, 0] : [0, 1];
    // Beside the line, in the area that grabs it.
    await page.mouse.move(x + 3 * dx, y + 3 * dy);
    const near = await grip(page, id);
    expect(near.scale).toBeCloseTo(1.25, 2);
    expect(near.color).not.toBe(rest.color);
    await page.mouse.down();
    await page.mouse.move(x + 43 * dx, y + 43 * dy);
    const held = await grip(page, id);
    expect(held.scale).toBeCloseTo(1.25, 2);
    expect([held.width, held.height]).toEqual(id === 'across' ? [5, 30] : [30, 5]);
    expect(held.color).toBe(near.color);
    const moved = await center(page, id);
    expect(id === 'across' ? moved.x - x : moved.y - y).toBeCloseTo(40, 0);
    await page.mouse.up();
    await page.mouse.move(0, 0);
    expect(await grip(page, id)).toEqual(rest);
  });

  it('passes through the sizes in between', async () => {
    const page = await open({ speed: 3 });
    const { x, y } = await center(page, 'across');
    const seen = page.evaluate(
      () => new Promise<number[]>((done) => document.addEventListener('pointermove', () => void probe.rest(() => probe.box('across-grip').height).then(done), { once: true, capture: true })),
    );
    await page.mouse.move(x, y);
    const sizes = await seen;
    expect(sizes.filter((size) => size > 24 && size < 30).length).toBeGreaterThan(2);
  });

  it('takes its color on keyboard focus, and a key moves the panel at once', async () => {
    const page = await open();
    const rest = await grip(page, 'across');
    await page.focus('#before');
    await page.keyboard.press('Tab');
    const focused = await grip(page, 'across');
    expect(focused.color).not.toBe(rest.color);
    expect(focused.scale).toBe(1);
    await page.evaluate(() => probe.transitions('across-panel'));
    await page.keyboard.press('ArrowRight');
    await page.evaluate(() => probe.drawn());
    expect(await page.evaluate(() => probe.transitions('across-panel'))).toEqual([]);
  });

  it('does not answer while it is disabled', async () => {
    const page = await open();
    const rest = await grip(page, 'off');
    const { x, y } = await center(page, 'off');
    await page.mouse.move(x, y);
    expect(await grip(page, 'off')).toEqual(rest);
  });

  it.each(['reduced', 'none', 'system'] as const)('changes its color and not its size: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    const rest = await grip(page, 'across');
    const { x, y } = await center(page, 'across');
    await page.mouse.move(x, y);
    const near = await grip(page, 'across');
    expect(near).toEqual({ ...rest, color: near.color });
    expect(near.color).not.toBe(rest.color);
  });
});
