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
    const popup = document.querySelector('[data-slot="navigation-menu-viewport"]')!;
    const seen = probe.rest(() => {
      const { left, width, height } = popup.getBoundingClientRect();
      return { first: panel('first'), second: panel('second'), popup: { left, width, height } };
    });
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

  it('moves the popup to the next trigger while it takes the size of its panel', async () => {
    const page = await open({ speed: 3 });
    await swap(page, 'first');
    const seen = (await swap(page, 'second')).map(({ popup }) => popup);
    const [from, to] = [seen[0]!, seen.at(-1)!];
    expect(to.left - from.left).toBeGreaterThan(40);
    const between = (edge: 'left' | 'width') =>
      seen.filter((box) => box[edge] > from[edge] + (to[edge] - from[edge]) * 0.05 && box[edge] < to[edge] - (to[edge] - from[edge]) * 0.05);
    expect(between('width').length).toBeGreaterThan(3);
    expect(between('left').length).toBeGreaterThan(3);
  });

  it('slides the panels the other way on a right-to-left page, where the next trigger is to the left', async () => {
    const page = await open({ dir: 'rtl', speed: 3 });
    await swap(page, 'first');
    const seen = await swap(page, 'second');
    expect(seen.flatMap(({ second }) => second ?? [])[0]!.x).toBeCloseTo(-DISTANCE, 0);
    expect(Math.max(...seen.map(({ first }) => first?.x ?? 0))).toBeGreaterThan(DISTANCE * 0.6);
  });

  // WebKit reports a "ResizeObserver loop" here, from the size ui-sdk writes to the viewport in one step.
  it.skipIf(engine === 'webkit')('swaps the panels at once at level none', async () => {
    const none = await open({ motion: 'none' });
    await swap(none, 'first');
    expect((await swap(none, 'second')).every(({ first, second }) => !first?.x && !second?.x)).toBe(true);
  });

  it('only fades the panels under reduced motion', async () => {
    // The popup takes its next size in one step, as at level none, so WebKit has the same report here.
    const before = () => addEventListener('error', (event) => event.message.includes('ResizeObserver loop') && event.preventDefault());
    const reduced = await open({ motion: 'reduced', speed: 3, before });
    await swap(reduced, 'first');
    const seen = await swap(reduced, 'second');
    expect(seen.every(({ first, second }) => !first?.x && !second?.x)).toBe(true);
    expect(seen.some(({ first }) => first && first.opacity > 0.05 && first.opacity < 0.95)).toBe(true);
    // The popup is at the first place or at the next one, and nowhere between.
    expect(new Set(seen.map(({ popup }) => `${popup.left} ${popup.width} ${popup.height}`)).size).toBe(2);
  });
});
