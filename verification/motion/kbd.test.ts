// A pressed key sinks by one pixel and has a ring, with the timing of the motion level.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/kbd';

declare const app: App;

const source = () => buildPage('kbd', ['projects/registry/styles/ui-sdk-nova/ui/kbd/kbd.ts']);

/** How far the key is under its twin, and the spread of its ring, after each frame of the change. */
const press = (page: Page, pressed: boolean) =>
  page.evaluate(async (pressed) => {
    const spread = () => Number(/([\d.]+)px inset/.exec(getComputedStyle(probe.at('key')).boxShadow)?.[1] ?? 0);
    const top = (id: string) => probe.at(id).getBoundingClientRect().top;
    const seen = probe.rest(() => ({ down: Math.round((top('key') - top('plain')) * 100) / 100, ring: spread() }));
    app.pressed.set(pressed);
    return seen;
  }, pressed);

describeMotion('kbd', source, ({ open }) => {
  it('sinks by a pixel with a ring, comes back, and passes through what is between', async () => {
    const page = await open({ speed: 4 });
    const down = await press(page, true);
    expect(down[0]).toEqual({ down: 0, ring: 0 });
    expect(down.at(-1)).toEqual({ down: 1, ring: 1 });
    expect(down.filter(({ ring }) => ring > 0.05 && ring < 0.95).length).toBeGreaterThan(1);
    expect(down.filter(({ down }) => down > 0.05 && down < 0.95).length).toBeGreaterThan(1);
    const up = await press(page, false);
    expect(up.at(-1)).toEqual({ down: 0, ring: 0 });
    expect(up.filter(({ ring }) => ring > 0.05 && ring < 0.95).length).toBeGreaterThan(1);
    expect(up.filter(({ down }) => down > 0.05 && down < 0.95).length).toBeGreaterThan(1);
  });

  it.each(['reduced', 'system'] as const)('has its ring and does not move: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    const seen = await press(page, true);
    expect(seen.every(({ down }) => down === 0)).toBe(true);
    expect(seen.at(-1)!.ring).toBe(1);
  });

  it('changes at once at level none', async () => {
    const page = await open({ motion: 'none' });
    await press(page, true);
    expect(await page.evaluate(() => probe.transitions('key'))).toEqual([]);
  });
});
