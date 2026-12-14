// An OTP input with the real `motion-pop` and `motion-shake`: a typed character pops while its slot
// keeps its box, the slots shake together, and the caret is lit where nothing moves.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/input-otp';

declare const app: App;

const source = () => buildPage('input-otp', ['projects/registry/styles/ui-sdk-nova/ui/input-otp/input-otp.ts']);

/** The scale of the character of slot 2 and the width of the slot, on each frame after it is typed. */
async function type(page: Page) {
  await page.focus('input');
  await page.keyboard.press('End');
  const seen = page.evaluate(async () => {
    const read = () => {
      const character = probe.at('slot-2').querySelector('span');
      return character ? { scale: Number(getComputedStyle(character).scale.replace('none', '1')), width: probe.box('slot-2').width } : null;
    };
    while (!read()) await new Promise(requestAnimationFrame);
    return probe.rest(read);
  });
  await page.keyboard.press('3');
  return (await seen).map((value) => value!);
}

describeMotion('input otp', source, ({ open }) => {
  it('pops a typed character and leaves the slot as it is', async () => {
    const page = await open({ speed: 4 });
    const seen = await type(page);
    expect(Math.min(...seen.map(({ scale }) => scale))).toBeLessThan(0.95);
    expect(seen.at(-1)!.scale).toBe(1);
    expect(new Set(seen.map(({ width }) => width)).size).toBe(1);
  });

  it('holds the characters still that are there when the page loads', async () => {
    const page = await open({ speed: 20 });
    expect(await page.evaluate(() => [0, 1].map((index) => probe.at(`slot-${index}`).getAnimations({ subtree: true }).length))).toEqual([0, 0]);
  });

  it('shakes the slots as one, and ends where they were', async () => {
    const page = await open({ speed: 3 });
    const xs = await page.evaluate(async () => {
      const x = () => [probe.box('slot-0').x, probe.box('slot-3').x];
      const from = x();
      const seen = probe.rest(() => x().map((value, index) => Math.round((value - from[index]!) * 10) / 10));
      app.shake.set(1);
      return seen;
    });
    expect(Math.min(...xs.flat())).toBeLessThan(-2);
    expect(Math.max(...xs.flat())).toBeGreaterThan(2);
    for (const [first, last] of xs) expect(Math.abs(first! - last!)).toBeLessThan(0.3);
    expect(xs.at(-1)).toEqual([0, 0]);
    expect(await page.evaluate(() => probe.at('code').hasAttribute('data-shake'))).toBe(false);
  });

  it.each(['reduced', 'none'] as const)('moves nothing: %s', async (motion) => {
    const page = await open({ motion });
    expect((await type(page)).map(({ scale }) => scale)).toEqual([1]);
    const xs = await page.evaluate(() => {
      const seen = probe.rest(() => probe.box('code').x);
      app.shake.set(1);
      return seen;
    });
    expect(xs).toHaveLength(1);
  });

  it.each([['full', true], ['none', false]] as const)('blinks the caret: %s', async (motion, blinks) => {
    const page = await open(motion === 'none' ? { motion } : {});
    await page.focus('input');
    const opacities = await page.evaluate(async () => {
      while (!probe.at('slot-2').querySelector('.animate-caret-blink')) await probe.drawn();
      const caret = probe.at('slot-2').querySelector('.animate-caret-blink')!;
      return probe.record(() => Number(getComputedStyle(caret).opacity), 1500);
    });
    expect(Math.max(...opacities)).toBe(1);
    expect(Math.min(...opacities) < 0.5).toBe(blinks);
  });
});
