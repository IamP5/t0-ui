// The comparison-01 block: a header that stays on the screen, rows that fade out and close the gap,
// and the two columns of a phone. jsdom has no layout, so the spec of the block sees the rows alone.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { watch } from './hand';
import { buildPage, describeMotion } from './harness';

const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const parts = ['badge', 'button', 'field', 'label', 'native-select', 'switch', 'table'].map((name) => `${TREE}/${name}/${name}.ts`);
const source = () => buildPage('comparison-01', [...parts, 'projects/registry/src/blocks/comparison-01/index.ts']);

/** Presses the switch and reads, on each frame, how opaque the row that leaves is, where the one below it is, and how high the table is. */
const press = (page: Page) =>
  page.evaluate(async () => {
    const row = (name: string) => [...document.querySelectorAll('tr')].find((row) => row.querySelector('th')!.textContent.trim() === name);
    const box = document.querySelector('[t0AutoSize]')!;
    const frames = probe.rest(() => {
      const leaving = row('Comments and mentions');
      return {
        opacity: leaving ? Number(getComputedStyle(leaving).opacity) : null,
        top: Math.round(row('Automation')!.getBoundingClientRect().y - box.getBoundingClientRect().y),
        height: Math.round(box.getBoundingClientRect().height),
      };
    });
    document.querySelector<HTMLElement>('[role=switch]')!.click();
    return frames;
  });

describeMotion('comparison-01', source, ({ open }) => {
  it('keeps the names of the columns at the top of the screen while the table is there', async () => {
    const page = await open({ viewport: { width: 1280, height: 500 } });
    const top = () => page.evaluate(() => [...document.querySelectorAll('thead th')].map((head) => Math.round(head.getBoundingClientRect().y)));
    const scroll = (selector: string) => page.evaluate((selector) => document.querySelector(selector)!.scrollIntoView({ block: 'center', behavior: 'instant' }), selector);
    expect((await top())[0]).toBeGreaterThan(100);
    await scroll('tbody:nth-of-type(2)');
    expect(await top()).toEqual([0, 0, 0, 0, 0]);
    // What scrolls under a name does not show through it.
    const seen = await page.evaluate(() => [...document.querySelectorAll('thead th')].map((head) => getComputedStyle(head).backgroundColor));
    expect(seen.filter((color) => /rgba\(0, 0, 0, 0\)|transparent|\/ 0/.test(color))).toEqual([]);
    await page.evaluate(() => scrollTo(0, 1e6));
    expect(Math.max(...(await top()))).toBeLessThan(0);
  });

  it('fades a row out, then glides the rest up as the table gets shorter', async () => {
    const page = await open({ speed: 6, viewport: { width: 1280, height: 1400 } });
    const frames = await press(page);
    const [first, last] = [frames[0]!, frames.at(-1)!];
    expect(frames.filter(({ opacity }) => opacity !== null && opacity > 0 && opacity < 1).length).toBeGreaterThan(2);
    expect(last.opacity).toBeNull();
    // Nothing moves before the row is gone, and then both pass through places in between.
    expect(new Set(frames.filter(({ opacity }) => opacity !== null).map(({ top }) => top))).toEqual(new Set([first.top]));
    expect(frames.filter(({ top }) => top < first.top && top > last.top).length).toBeGreaterThan(2);
    expect(frames.filter(({ height }) => height < first.height && height > last.height).length).toBeGreaterThan(2);

    const back = await press(page);
    expect(back.at(-1)).toEqual(first);
  });

  it.each([1280, 375])('keeps the tint of the product in one piece behind the rows while they move, at %i px', async (width) => {
    const page = await open({ speed: 6, viewport: { width, height: 1400 } });
    const run = () =>
      page.evaluate(() => {
        const box = document.querySelector('[t0AutoSize]')!;
        const head = document.querySelector('thead th:nth-child(2)')!;
        const strip = box.querySelector('[aria-hidden] > .bg-muted')!;
        const clear = (element: Element) => /rgba\(0, 0, 0, 0\)|transparent|\/ 0/.test(getComputedStyle(element).backgroundColor);
        const frames = probe.rest(() => {
          const [at, under, around] = [head, strip, box].map((element) => element.getBoundingClientRect());
          return {
            beside: Math.max(Math.abs(at!.left - under!.left), Math.abs(at!.right - under!.right)) > 1,
            short: Math.abs(under!.top - around!.top) > 1 || Math.abs(under!.bottom - around!.bottom) > 1,
            painted: [...box.querySelectorAll('tbody tr, tbody th, tbody td')].filter((element) => !clear(element)).length,
            height: Math.round(around!.height),
          };
        });
        document.querySelector<HTMLElement>('[role=switch]')!.click();
        return frames;
      });
    for (const frames of [await run(), await run()]) {
      expect(frames.length).toBeGreaterThan(5);
      expect(frames.filter(({ beside, short, painted }) => beside || short || painted)).toEqual([]);
    }
  });

  it('shows a row that comes back only once the others have made room for its text', async () => {
    const page = await open({ speed: 6, viewport: { width: 1280, height: 1400 } });
    await press(page);
    const frames = await page.evaluate(() => {
      const row = (name: string) => [...document.querySelectorAll('tr')].find((row) => row.querySelector('th')!.textContent.trim().startsWith(name));
      const frames = probe.rest(() => {
        const back = row('Comments and mentions');
        if (!back) return null;
        // The text stands in the middle of its row, and the next row comes from above it.
        const { top, height } = back.getBoundingClientRect();
        return { opacity: Number(getComputedStyle(back).opacity), over: Math.round(top + height / 2 + 8 - row('Editing together')!.getBoundingClientRect().top) };
      });
      document.querySelector<HTMLElement>('[role=switch]')!.click();
      return frames;
    });
    const back = frames.filter((frame) => frame !== null);
    expect(back.filter(({ opacity }) => opacity > 0 && opacity < 1).length).toBeGreaterThan(1);
    expect(back.filter(({ opacity, over }) => opacity > 0.05 && over > 0)).toEqual([]);
    expect(back.at(-1)!.opacity).toBe(1);
  });

  it('ends as it began when the switch is pressed again before the rows are gone', async () => {
    const page = await open({ viewport: { width: 1280, height: 1400 } });
    const rows = () =>
      [...document.querySelectorAll<HTMLElement>('tbody tr')].map((row) => `${row.querySelector('th')!.textContent.trim()} ${getComputedStyle(row).opacity} ${Math.round(row.getBoundingClientRect().y)}`);
    const before = await page.evaluate(rows);
    await page.getByRole('switch').focus();
    const frames = await watch(page, rows, async () => {
      await page.keyboard.press('Space');
      await page.evaluate(() => probe.wait(100));
      await page.keyboard.press('Space');
    });
    expect(frames.length).toBeGreaterThan(2);
    expect(frames.at(-1)).toEqual(before);
  });

  it.each(['none', 'reduced'] as const)('has the rows in their new places at once at the level %s', async (motion) => {
    const page = await open({ motion, viewport: { width: 1280, height: 1400 } });
    const tops = (await press(page)).map(({ top }) => top);
    expect(new Set(tops).size).toBe(2);
  });

  it('shows a phone two columns that fit, and compares the one that is picked', async () => {
    const page = await open({ motion: 'none', viewport: { width: 375, height: 700 } });
    const names = () =>
      page.evaluate(() => [...document.querySelectorAll<HTMLElement>('thead th[scope=col]')].filter((head) => head.offsetParent).map((head) => head.firstChild!.textContent!.trim()));
    const rows = () => page.evaluate(() => document.querySelectorAll('tbody th[scope=row]').length);
    expect(await names()).toEqual(['Acme', 'Legacy suite']);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
    expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('th, td')].filter((cell) => cell.scrollWidth > cell.clientWidth).length)).toBe(0);

    // Legacy suite differs in six features, and In-house in others.
    await page.getByRole('switch').click();
    await page.waitForFunction(() => document.querySelectorAll('tbody th[scope=row]').length === 6);
    await page.getByLabel('Compare with').selectOption({ label: 'In-house' });
    await page.waitForFunction(() => document.querySelectorAll('tbody th[scope=row]').length === 5);
    expect(await names()).toEqual(['Acme', 'In-house']);
    expect(await rows()).toBe(5);
  });
});
