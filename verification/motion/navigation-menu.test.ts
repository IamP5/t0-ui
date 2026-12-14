// The two panels of the navigation menu while one takes over from the other. jsdom has no transition,
// so there the old panel is gone at once.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

/** 13rem, the distance in the rule of `cn-navigation-menu-content`. */
const DISTANCE = 208;
const source = () => buildPage('navigation-menu', ['projects/registry/styles/ui-sdk-nova/ui/navigation-menu/navigation-menu.ts']);

/** Presses a trigger and gives how far each panel is from its place, and how clear it is, frame by frame. */
const swap = (page: Page, to: 'first' | 'second') =>
  page.evaluate(async (to) => {
    const panel = (id: string) => {
      const { display, transform, opacity } = getComputedStyle(probe.at(id));
      return display === 'none' ? null : { x: new DOMMatrix(transform).e, opacity: Number(opacity) };
    };
    const seen = probe.rest(() => ({ first: panel('first'), second: panel('second') }));
    probe.at(`open-${to}`).click();
    return seen;
  }, to);

describeMotion('navigation menu', source, ({ engine, open }) => {
  it('slides the old panel out and the new one in, each by the whole distance, also the first time', async () => {
    const page = await open({ speed: 3 });
    await swap(page, 'first');
    const there = await swap(page, 'second');
    const back = await swap(page, 'first');
    for (const [seen, old, next, towards] of [
      [there, 'first', 'second', -1],
      [back, 'second', 'first', 1],
    ] as const) {
      const leaving = seen.flatMap((frame) => frame[old] ?? []);
      const coming = seen.flatMap((frame) => frame[next] ?? []);
      // It is on the screen for many frames, fades, and goes more than half of the way: an exit of half
      // the travel ends at 104px.
      expect(leaving.length).toBeGreaterThan(4);
      expect(leaving.some(({ opacity }) => opacity > 0.05 && opacity < 0.95)).toBe(true);
      expect(Math.max(...leaving.map(({ x }) => x * towards))).toBeGreaterThan(DISTANCE * 0.6);
      expect(coming[0]!.x * towards).toBeCloseTo(-DISTANCE, 0);
      expect(coming.at(-1)).toEqual({ x: 0, opacity: 1 });
      expect(seen.at(-1)![old]).toBeNull();
    }
  });

  // WebKit reports a "ResizeObserver loop" here, from the size ui-sdk writes to the viewport in one step.
  it.skipIf(engine === 'webkit')('swaps the panels at once at level none', async () => {
    const none = await open({ motion: 'none' });
    await swap(none, 'first');
    expect((await swap(none, 'second')).every(({ first, second }) => !first?.x && !second?.x)).toBe(true);
  });

  it('only fades the panels under reduced motion', async () => {
    const reduced = await open({ motion: 'reduced', speed: 3 });
    await swap(reduced, 'first');
    const seen = await swap(reduced, 'second');
    expect(seen.every(({ first, second }) => !first?.x && !second?.x)).toBe(true);
    expect(seen.some(({ first }) => first && first.opacity > 0.05 && first.opacity < 0.95)).toBe(true);
  });
});
