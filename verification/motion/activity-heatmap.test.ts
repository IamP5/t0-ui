// The heatmap in a real browser: that its weeks appear one after the other when it scrolls into view,
// that it shows the last weeks first, and that the tooltip follows the pointer and the focus. jsdom
// has no layout, no transition and no IntersectionObserver.
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/activity-heatmap';

declare const app: App;

const source = () =>
  buildPage('activity-heatmap', ['projects/registry/styles/ui-sdk-nova/ui/activity-heatmap/activity-heatmap.ts', 'projects/registry/styles/ui-sdk-nova/ui/tooltip/tooltip.ts']);
/** Puts `weeks(id)` on the page: the opacity of the Sunday of each week, from the first to the last. */
function readers() {
  Object.assign(globalThis, {
    weeks: (id: string) => [...document.querySelectorAll(`#${id} tbody tr:first-child [role="gridcell"]`)].map((day) => Number(getComputedStyle(day).opacity)),
    tip: () => document.querySelector('[role="tooltip"]')?.textContent?.trim() ?? '',
  });
}
declare const weeks: (id: string) => number[];
declare const tip: () => string;

const day = (id: string, name: string) => `#${id} [aria-label$=" on ${name}, 2026"]`;

describeMotion('activity heatmap', source, ({ open }) => {
  it('shows every day of a heatmap on the screen when the page loads', async () => {
    const page = await open({ before: readers });
    expect(await page.evaluate(() => weeks('top'))).toEqual(Array(8).fill(1));
  });

  it('is empty below the screen, and shows its weeks from the first to the last when it comes into view', async () => {
    const page = await open({ speed: 6, before: readers });
    expect(await page.evaluate(async () => (await probe.rest(() => weeks('below'))).at(-1))).toEqual(Array(8).fill(0));
    const seen = await page.evaluate(() => {
      const values = probe.rest(() => weeks('below'));
      probe.at('below').scrollIntoView({ block: 'center' });
      return values;
    });
    expect(seen.at(-1)).toEqual(Array(8).fill(1));
    // A week is never ahead of the one before it, and the first and the last come at another time.
    for (const at of seen) expect(at).toEqual([...at].sort((a, b) => b - a));
    expect(seen.filter((at) => at[0]! - at[7]! > 0.2).length).toBeGreaterThan(2);
  });

  it.each(['reduced', 'none', 'system'] as const)('holds nothing back: %s', async (motion) => {
    const page = await open({ before: readers, ...(motion === 'system' ? { system: 'reduce' } : { motion }) });
    expect(await page.evaluate(async () => (await probe.rest(() => weeks('below'))).at(-1))).toEqual(Array(8).fill(1));
  });

  it('prints a heatmap that has not been in view', async () => {
    const page = await open({ before: readers });
    await page.evaluate(() => probe.rest(() => weeks('below')));
    await page.emulateMedia({ media: 'print' });
    const read = () => {
      const last = document.querySelector('#below tbody tr:first-child td:last-child')!;
      return [...weeks('below'), getComputedStyle(last).scale];
    };
    const printed = await page.evaluate(async (read) => (await probe.rest(new Function(`return (${read})()`) as () => unknown)).at(-1), String(read));
    expect(printed).toEqual([...Array(8).fill(1), expect.stringMatching(/^(none|1)$/)]);
  });

  it('shows the last weeks where not all fit, in both directions, and after its dates change', async () => {
    const page = await open({ before: readers });
    const gaps = () =>
      page.evaluate(() =>
        ['narrow', 'rtl'].map((id) => {
          const scroller = probe.at(id).firstElementChild!;
          const last = document.querySelector(`#${id} [aria-label$="Dec 31, 2026"]`)!.getBoundingClientRect();
          const box = scroller.getBoundingClientRect();
          return [scroller.scrollWidth > scroller.clientWidth, last.left >= box.left && last.right <= box.right];
        }),
      );
    expect(await gaps()).toEqual([[true, true], [true, true]]);
    await page.evaluate(async () => {
      app.from.set('2025-06-01');
      await probe.drawn();
    });
    expect(await gaps()).toEqual([[true, true], [true, true]]);
  });

  it('scrolls to the day that the keyboard goes to, with its outline in view', async () => {
    const page = await open({ before: readers });
    await page.locator(day('narrow', 'Dec 31')).focus();
    await page.keyboard.press('Home');
    const seen = await page.evaluate(async () => {
      await probe.rest(() => document.activeElement!.getBoundingClientRect().left);
      const cell = document.activeElement!;
      const box = cell.getBoundingClientRect();
      const { left, right } = probe.at('narrow').firstElementChild!.getBoundingClientRect();
      return { label: cell.getAttribute('aria-label'), inside: box.left - 3 >= left && box.right + 3 <= right, outline: getComputedStyle(cell).outlineStyle };
    });
    expect(seen).toEqual({ label: '0 on Jan 1, 2026', inside: true, outline: expect.not.stringMatching('none') });
  });

  it('shows the tooltip of the day under the pointer, and of the next one above it', async () => {
    const page = await open({ before: readers });
    await page.hover(day('top', 'May 12'));
    await page.waitForFunction(() => tip() === '2 on May 12, 2026');
    // The tooltip of 12 May is over 11 May, and the pointer has to go through it.
    await page.hover(day('top', 'May 11'));
    await page.waitForFunction(() => tip() === '0 on May 11, 2026');
    await page.hover(day('top', 'May 20'));
    await page.waitForFunction(() => tip() === '3 on May 20, 2026');
    await page.mouse.move(600, 700);
    await page.waitForFunction(() => !document.querySelector('[role="tooltip"][data-open]'));
  });

  it('shows the tooltip of the day with focus, and closes it with Escape', async () => {
    const page = await open({ before: readers });
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await page.waitForFunction(() => tip() === '0 on Jun 27, 2026');
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(() => tip() === '0 on Jun 20, 2026');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('[role="tooltip"][data-open]'));
  });
});
