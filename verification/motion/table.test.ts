// The reorder demo of the table: its rows glide after a sort and fade out when removed. jsdom has no
// layout, so the spec of the demo sees the order and the focus.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () => buildPage('table', [`${TREE}/table/table.ts`, `${TREE}/button/button.ts`, 'projects/docs/src/app/examples/table/reorder-demo.ts']);

/** Presses the button with this text or label and reads, on each frame, where the row of `customer` is from the top of the body and how opaque it is. */
const press = (page: Page, button: string, customer: string) =>
  page.evaluate(
    async ([button, customer]) => {
      const body = document.querySelector('tbody')!;
      const row = [...body.rows].find((row) => row.textContent.includes(customer!))!;
      const frames = probe.rest(() =>
        row.isConnected ? [Math.round(row.getBoundingClientRect().y - body.getBoundingClientRect().y), Number(getComputedStyle(row).opacity)] : null,
      );
      const all = [...document.querySelectorAll('button')];
      all.find((element) => (element.getAttribute('aria-label') ?? element.textContent).trim() === button)!.click();
      return frames;
    },
    [button, customer],
  );
const arrow = (page: Page) => page.evaluate(async () => (await probe.rest(() => getComputedStyle(document.querySelector('th svg')!).rotate)).at(-1));

describeMotion('table', source, ({ open }) => {
  it('glides a row from its old place to its new one after a sort, and turns the arrow', async () => {
    const page = await open({ speed: 3 });
    const tops = (await press(page, 'Customer', 'Acme')).map((frame) => frame![0]!);
    const [first, last] = [tops[0]!, tops.at(-1)!];
    expect(first).toBe(0);
    expect(last).toBeGreaterThan(120);
    expect(tops.filter((top) => top > 4 && top < last - 4).length).toBeGreaterThan(2);
    expect(await arrow(page)).toBe('180deg');
  });

  it('fades a removed row out in its place, and then closes the gap', async () => {
    const page = await open({ speed: 3 });
    const frames = await page.evaluate(async () => {
      const body = document.querySelector('tbody')!;
      const [, row, next] = [...body.rows];
      const top = (row: Element) => Math.round(row.getBoundingClientRect().y - body.getBoundingClientRect().y);
      // Both rows in one reading: the next one rests while the first fades, and then moves.
      const frames = probe.rest(() => ({
        left: row!.isConnected ? [top(row!), Number(getComputedStyle(row!).opacity)] : null,
        below: top(next!),
      }));
      row!.querySelector('button')!.click();
      return frames;
    });
    const left = frames.map((frame) => frame.left);
    const below = frames.map((frame) => frame.below);
    expect(left.at(-1)).toBe(null);
    const fading = left.filter((frame) => frame !== null);
    expect(new Set(fading.map(([top]) => top)).size).toBe(1);
    expect(fading.some(([, opacity]) => opacity! > 0 && opacity! < 1)).toBe(true);
    expect(below.at(-1)).toBe(fading[0]![0]);
    expect(below.filter((top) => top > below.at(-1)! + 2 && top < below[0]! - 2).length).toBeGreaterThan(1);
  });

  it.each([
    ['none', [1]],
    ['reduced', undefined],
  ] as const)('puts the rows in their places at once at level %s', async (motion, opacities) => {
    const page = await open({ motion });
    const sorted = (await press(page, 'Customer', 'Acme')).map((frame) => frame![0]!);
    expect(sorted.filter((top) => top !== 0 && top !== sorted.at(-1))).toEqual([]);
    expect(sorted.at(-1)).toBeGreaterThan(120);
    const removed = (await press(page, 'Remove Contoso', 'Contoso')).filter((frame) => frame !== null).map(([, opacity]) => opacity);
    if (opacities) expect([...new Set(removed)]).toEqual(opacities);
    else expect(removed.some((opacity) => opacity! > 0 && opacity! < 1)).toBe(true);
  });
});
