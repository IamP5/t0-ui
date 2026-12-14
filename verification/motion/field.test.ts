// A field with the real `motion-shake` and `motion-enter`: only the control shakes, it ends where it
// was, and an error enters unless it is there when the page loads. jsdom runs no animation.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/field';

declare const app: App;

const source = () =>
  buildPage('field', ['field', 'input', 'select', 'separator'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));

/** The x of each element on each frame of one shake, less where it was. */
const shake = (page: Page, ids: readonly string[]) =>
  page.evaluate(async (ids) => {
    const from = ids.map((id) => probe.box(id).x);
    const seen = probe.rest(() => ids.map((id, index) => probe.box(id).x - from[index]!));
    app.shake.update((count) => count + 1);
    return seen;
  }, ids);
const error = (page: Page) =>
  page.evaluate(async () => {
    const seen = probe.rest(() => {
      const { opacity, display, transform } = getComputedStyle(probe.at('error'));
      return { shown: display !== 'none', opacity: Number(opacity), y: new DOMMatrixReadOnly(transform).f };
    });
    app.invalid.set(true);
    return (await seen).filter(({ shown }) => shown);
  });

describeMotion('field', source, ({ open }) => {
  it('shakes the control to both sides and ends where it was, and can do it again', async () => {
    const page = await open({ speed: 3 });
    for (let round = 0; round < 2; round++) {
      const xs = (await shake(page, ['input'])).map(([x]) => x!);
      expect(Math.min(...xs)).toBeLessThan(-2);
      expect(Math.max(...xs)).toBeGreaterThan(2);
      expect(Math.max(...xs.map(Math.abs))).toBeLessThan(5);
      expect(xs.at(-1)).toBe(0);
      expect(await page.evaluate(() => probe.at('field').hasAttribute('data-shake'))).toBe(false);
    }
  });

  it('holds the label, a row with the label and the error still, and moves a control in a wrapper', async () => {
    const page = await open({ speed: 3 });
    await page.evaluate(() => app.invalid.set(true));
    // An error that is not drawn yet has no place to hold.
    await page.waitForFunction(() => probe.box('error').width > 0);
    const seen = await shake(page, ['label', 'error', 'row', 'password', 'select']);
    const reach = seen[0]!.map((_, index) => Math.max(...seen.map((xs) => Math.abs(xs[index]!))));
    expect(reach.slice(0, 3)).toEqual([0, 0, 0]);
    for (const far of reach.slice(3)) expect(far).toBeGreaterThan(2);
  });

  it('starts over when the next refusal comes in the middle', async () => {
    const page = await open({ speed: 6 });
    const times = await page.evaluate(async () => {
      const time = () => Number(probe.at('input').getAnimations()[0]?.currentTime ?? -1);
      app.shake.set(1);
      while (time() < 300) await probe.drawn();
      const before = time();
      app.shake.set(2);
      await probe.drawn();
      return [before, time()];
    });
    expect(times[1]).toBeGreaterThanOrEqual(0);
    expect(times[1]).toBeLessThan(times[0]!);
  });

  it('lets a new error fade in and slide down', async () => {
    const page = await open({ speed: 4 });
    const seen = await error(page);
    expect(seen[0]!.opacity).toBeLessThan(0.5);
    expect(seen[0]!.y).toBeLessThan(-1);
    expect(seen.length).toBeGreaterThan(4);
    expect(seen.at(-1)).toEqual({ shown: true, opacity: 1, y: 0 });
  });

  it('draws an error at once that is there when the page loads', async () => {
    const page = await open({ speed: 20 });
    expect(await page.evaluate(() => [probe.at('first').getAnimations().length, getComputedStyle(probe.at('first')).opacity])).toEqual([0, '1']);
  });

  it.each(['reduced', 'system'] as const)('moves nothing and still fades the error in: %s', async (motion) => {
    const page = await open({ ...(motion === 'system' ? { system: 'reduce' } : { motion }), speed: 3 });
    expect(await shake(page, ['input'])).toEqual([[0]]);
    const seen = await error(page);
    expect(seen.every(({ y }) => y === 0)).toBe(true);
    expect(seen[0]!.opacity).toBeLessThan(0.5);
    expect(seen.at(-1)!.opacity).toBe(1);
  });

  it('does both at once at level none, and takes the mark off', async () => {
    const page = await open({ motion: 'none' });
    expect(await shake(page, ['input'])).toEqual([[0]]);
    expect(await error(page)).toEqual([{ shown: true, opacity: 1, y: 0 }]);
    expect(await page.evaluate(() => probe.at('field').hasAttribute('data-shake'))).toBe(false);
  });
});
