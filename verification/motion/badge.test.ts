// The count badge of the docs: it pops for each change and for none at load, its digits roll, and it
// grows for a second digit. jsdom has no layout and no animation.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { watch } from './hand';
import { buildPage, describeMotion } from './harness';

const source = () =>
  buildPage('badge', [...['badge', 'button', 'animated-counter'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`), 'projects/docs/src/app/examples/badge/count-demo.ts']);

const badge = () => {
  const element = document.querySelector<HTMLElement>('[data-slot="badge"]')!;
  const { scale } = getComputedStyle(element);
  return { scale: scale === 'none' ? 1 : Number(scale.split(' ')[0]), width: element.offsetWidth };
};
const focus = (page: Page, name: string) => page.getByRole('button', { name }).focus();

describeMotion('badge', source, ({ open }) => {
  it('is at rest when the page loads', async () => {
    const page = await open();
    const seen = await page.evaluate(async () => {
      await probe.wait(200);
      return document.getAnimations().length;
    });
    expect(seen).toBe(0);
  });

  it('pops for each change, also for a second one, and grows for the second digit', async () => {
    const page = await open({ speed: 4 });
    await focus(page, 'Add one');
    const { width } = await page.evaluate(badge);
    for (const digits of [1, 2]) {
      const states = await watch(page, badge, () => page.keyboard.press('Enter'));
      expect(Math.max(...states.map(({ scale }) => scale))).toBeGreaterThan(1.1);
      expect(states.filter(({ scale }) => scale > 1.02 && scale < 1.24).length).toBeGreaterThan(2);
      expect(states.at(-1)!.scale).toBe(1);
      if (digits === 1) expect(states.at(-1)!.width).toBe(width);
      else expect(states.at(-1)!.width).toBeGreaterThan(width);
    }
  });

  it('ends at the last count and at its own size when the key repeats', async () => {
    const page = await open({ speed: 2 });
    await focus(page, 'Add one');
    const states = await watch(page, badge, async () => {
      for (let press = 0; press < 5; press++) {
        await page.keyboard.press('Enter');
        await page.waitForTimeout(100);
      }
    });
    expect(states.at(-1)!.scale).toBe(1);
    expect(await page.evaluate(() => document.querySelector('[data-slot="badge"] .sr-only')!.textContent)).toBe('13');
    expect(await page.evaluate(() => document.querySelector('[data-slot="badge"]')!.classList.contains('motion-pop'))).toBe(false);
  });

  it.each(['reduced', 'none'] as const)('keeps its size, and is ready for the next change: %s', async (motion) => {
    const page = await open({ motion });
    await focus(page, 'Add one');
    const states = await watch(page, badge, () => page.keyboard.press('Enter'));
    expect(new Set(states.map(({ scale }) => scale))).toEqual(new Set([1]));
    await page.waitForFunction(() => !document.querySelector('[data-slot="badge"]')!.classList.contains('motion-pop'));
  });
});
