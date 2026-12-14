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
    scroller: (id: string) => document.querySelector(`#${id} table`)!.parentElement,
    tip: () => document.querySelector('[role="tooltip"]')?.textContent?.trim() ?? '',
  });
}
declare const weeks: (id: string) => number[];
declare const tip: () => string;
declare const scroller: (id: string) => HTMLElement;

const day = (id: string, name: string) => `#${id} [aria-label$=" on ${name}, 2026"]`;

describeMotion('activity heatmap', source, ({ engine, open }) => {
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
          const last = document.querySelector(`#${id} [aria-label$="Dec 31, 2026"]`)!.getBoundingClientRect();
          const box = scroller(id).getBoundingClientRect();
          return [scroller(id).scrollWidth > scroller(id).clientWidth, last.left >= box.left && last.right <= box.right];
        }),
      );
    expect(await gaps()).toEqual([[true, true], [true, true]]);
    await page.evaluate(async () => {
      app.from.set('2025-06-01');
      await probe.drawn();
    });
    expect(await gaps()).toEqual([[true, true], [true, true]]);
  });

  it('shows the last weeks in a place that opens later, and the weeks of the user when it opens again', async () => {
    const page = await open({ before: readers });
    const left = () =>
      page.evaluate(async () => {
        await probe.drawn();
        await probe.drawn();
        const { scrollLeft, scrollWidth, clientWidth } = scroller('closed');
        return [scrollWidth > clientWidth, Math.round(scrollWidth - clientWidth - scrollLeft)];
      });
    const set = (closed: boolean) => page.evaluate((closed) => app.closed.set(closed), closed);
    await left();
    await set(false);
    expect(await left()).toEqual([true, 0]);
    await page.evaluate(() => void (scroller('closed').scrollLeft = 150));
    const [, seen] = await left();
    expect(seen).toBeGreaterThan(100);
    await set(true);
    await left();
    await set(false);
    expect(await left()).toEqual([true, seen]);
  });

  it('keeps the weeks in view when days come before and after them, and follows the last day until the user scrolls', async () => {
    const page = await open({ before: readers });
    const at = (date: string) =>
      page.evaluate(async (date) => {
        await probe.drawn();
        await probe.drawn();
        return Math.round(document.querySelector(`#grows [aria-label$=" on ${date}"]`)!.getBoundingClientRect().left - scroller('grows').getBoundingClientRect().left);
      }, date);
    await page.evaluate(() => app.last.set('2026-12-31'));
    const end = await at('Dec 31, 2026');
    expect(end).toBeGreaterThan(0);
    expect(end).toBeLessThan(240);
    await page.evaluate(() => void (scroller('grows').scrollLeft = 300));
    const june = await at('Jun 3, 2026');
    await page.evaluate(() => app.last.set('2027-02-28'));
    expect(await at('Jun 3, 2026')).toBe(june);
    await page.evaluate(() => app.first.set('2025-10-01'));
    expect(await at('Jun 3, 2026')).toBe(june);
  });

  it('keeps the weekdays in place, and cuts no week and no month at the start', async () => {
    const page = await open({ before: readers });
    const read = (id: string) =>
      page.evaluate((id) => {
        const root = probe.at(id);
        const view = scroller(id).getBoundingClientRect();
        const startOf = (box: DOMRect) => (id === 'rtl' ? view.right - box.right : box.left - view.left);
        const cut = (box: DOMRect) => startOf(box) < -0.5 && startOf(box) + box.width > 0.5;
        const seen = (box: DOMRect) => startOf(box) > 0 && startOf(box) + box.width < view.width;
        const boxes = (selector: string) => [...root.querySelectorAll(selector)].map((el) => el.getBoundingClientRect());
        const names = [...root.querySelectorAll('thead span')].filter((name) => name.textContent).map((name) => {
          const range = document.createRange();
          range.selectNodeContents(name);
          return range.getBoundingClientRect();
        });
        const weekdays = boxes('[data-slot="activity-heatmap-weekdays"] > span').slice(1);
        const rows = [...root.querySelectorAll('tbody tr')].map((row) => row.querySelector('[role="gridcell"]')!.getBoundingClientRect());
        return {
          cut: [boxes('[role="gridcell"]').filter(cut).length, names.filter(cut).length],
          months: names.filter(seen).length > 1,
          beside: weekdays.every((box, row) => Math.abs(box.top - rows[row]!.top) < 0.5 && Math.abs(box.height - rows[row]!.height) < 0.5 && startOf(box) + box.width <= 0),
        };
      }, id);
    const whole = { cut: [0, 0], months: true, beside: true };
    for (const id of ['narrow', 'rtl']) expect(await read(id), id).toEqual(whole);
    for (const week of [3, 7, 8, 9, 20]) {
      await page.evaluate(async (week) => {
        scroller('narrow').scrollLeft = week * 15;
        await probe.drawn();
        await probe.drawn();
      }, week);
      expect(await read('narrow'), `from week ${week}`).toEqual(whole);
    }
  });

  // Playwright sends the touches of a finger to Chromium alone.
  it.skipIf(engine !== 'chromium')('shows the count of a day that a finger taps, and closes it on a tap elsewhere', async () => {
    const page = await open({ before: readers });
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const tap = async (selector: string) => {
      const box = (await page.locator(selector).boundingBox())!;
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const shown = async (name: string, text: string) => {
      await page.waitForFunction((text) => tip() === text && document.querySelector('[role="tooltip"][data-open]'), text);
      // It comes to stand over the day, and not over the one before it.
      await expect
        .poll(() =>
          page.evaluate((day) => {
            const [x, middle] = [day, '[role="tooltip"]'].map((part) => {
              const box = document.querySelector(part)!.getBoundingClientRect();
              return box.left + box.width / 2;
            });
            return Math.abs(x! - middle!);
          }, day('top', name)),
        )
        .toBeLessThan(2);
    };
    await tap(day('top', 'May 12'));
    await shown('May 12', '2 on May 12, 2026');
    await tap(day('top', 'May 20'));
    await shown('May 20', '3 on May 20, 2026');
    await tap('#before');
    await page.waitForFunction(() => !document.querySelector('[role="tooltip"][data-open]'));
  });

  it('scrolls to the day that the keyboard goes to, with its outline in view', async () => {
    const page = await open({ before: readers });
    await page.locator(day('narrow', 'Dec 31')).focus();
    await page.keyboard.press('Home');
    const seen = await page.evaluate(async () => {
      await probe.rest(() => document.activeElement!.getBoundingClientRect().left);
      const cell = document.activeElement!;
      const box = cell.getBoundingClientRect();
      const { left, right } = scroller('narrow').getBoundingClientRect();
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
