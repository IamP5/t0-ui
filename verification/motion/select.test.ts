// The highlight of the select against the highlighted row, in pixels, the rows of a list with a highlight
// against those of a list without one, and the list of times of the docs. jsdom has no layout and no
// cascade layers, so the specs of the component see a box of 0px and no computed background.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { STYLES, createStyleMap, styleCssPath } from '../../scripts/styles';
import { watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/select';

declare const app: App;

const ROOT = resolve(import.meta.dirname, '../..');
const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const DEMOS = 'projects/docs/src/app/examples';
const source = () =>
  buildPage('select', [
    `${TREE}/select/select.ts`,
    `${TREE}/field/field.ts`,
    `${TREE}/segmented-control/segmented-control.ts`,
    `${DEMOS}/select/time-slots-demo.ts`,
  ]);

const CLEAR = 'rgba(0, 0, 0, 0)';

/** How far the edges of two elements are apart, at most. */
const apart = (page: Page, one: string, other: string) =>
  page.evaluate(
    ([one, other]) => {
      const [a, b] = [probe.at(one!).getBoundingClientRect(), probe.at(other!).getBoundingClientRect()];
      return Math.max(...(['left', 'top', 'width', 'height'] as const).map((edge) => Math.abs(a[edge] - b[edge])));
    },
    [one, other],
  );
const settled = (page: Page, id: string) =>
  page.evaluate(async (id) => void (await probe.rest(() => [...Object.values(probe.box(id)), getComputedStyle(probe.at(id)).opacity, getComputedStyle(probe.at(id)).color])), id);
const style = (page: Page, id: string, property: 'backgroundColor' | 'color' | 'opacity' | 'visibility') =>
  page.evaluate(async ([id, property]) => (await probe.rest(() => getComputedStyle(probe.at(id!))[property as 'color'])).at(-1)!, [id, property]);
/** Opens a list with the mouse, and waits until it no longer grows. */
const openList = async (page: Page, prefix = '') => {
  await page.click(`#${prefix}trigger`);
  await settled(page, `${prefix}list`);
};
const close = async (page: Page, id: string) => {
  await page.keyboard.press('Escape');
  await page.waitForFunction((id) => !document.getElementById(id)?.checkVisibility(), id);
};
/** A point of a row, for a mouse that goes there without the checks of Playwright, which waits for a disabled row to take a click. */
const point = async (page: Page, id: string) => {
  const { x, y, height } = await page.evaluate((id) => probe.box(id), id);
  await page.mouse.move(x + 20, y + height / 2);
};

/** The rows of a list, without its outer edge, where the shadow is over what else is on the page. */
const rowsOf = async (page: Page, id: string) => {
  const { x, y, width, height } = await page.evaluate((id) => probe.box(id), id);
  return page.screenshot({ clip: { x: x + 2, y: y + 2, width: width - 4, height: height - 4 } });
};

/** What a list that gives the accent another color has to draw: the color, and the color of the text on it. */
const brand = (page: Page) =>
  page.evaluate(() =>
    ['var(--primary)', 'var(--primary-foreground)'].map((color) => {
      const swatch = document.body.appendChild(document.createElement('i'));
      swatch.style.backgroundColor = color;
      return getComputedStyle(swatch).backgroundColor;
    }),
  );

/** How much of the check of a row is hidden, in percent, in each frame from before a click until it rests. */
const drawn = (page: Page, row: string) =>
  watch(
    page,
    (row) => {
      const check = document.querySelector(`#${row} [data-slot="select-item-indicator"]`);
      return check ? Number(/ ([\d.]+)%/.exec(getComputedStyle(check).clipPath)?.[1] ?? 0) : 100;
    },
    () => page.click(`#${row}`),
    row,
  );

// The highlight replaces the background of the row, so it has to be the same one.
it.each(STYLES)('gives the highlight the background its style gives a highlighted row: %s', (name) => {
  const rules = createStyleMap(readFileSync(join(ROOT, styleCssPath(name)), 'utf8'));
  const fills = rules
    .get('cn-select-item')!
    .filter((token) => token.startsWith('focus:bg-'))
    .map((token) => token.replace('focus:', ''));
  expect(fills).toHaveLength(1);
  expect(rules.get('cn-select-highlight')).toEqual(fills);
});

describeMotion('select', source, ({ open }) => {
  it.each([false, true])('is behind the chosen row when the list opens, without a glide, virtualFocus %s', async (virtual) => {
    const page = await open();
    await page.evaluate((virtual) => app.virtual.set(virtual), virtual);
    expect(await style(page, 'fill', 'visibility')).toBe('hidden');
    await page.evaluate(() => probe.transitions('fill'));
    await openList(page);
    await settled(page, 'fill');
    expect(await apart(page, 'fill', 'grape')).toBeLessThan(0.1);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe(virtual ? 'trigger' : 'grape');
    expect((await page.evaluate(() => probe.transitions('fill'))).filter((property) => property !== 'opacity')).toEqual([]);
  });

  it.each([
    ['mouse', false],
    ['keys', false],
    ['keys', true],
  ] as const)('glides to the next row through the places in between: %s, virtualFocus %s', async (by, virtual) => {
    const page = await open({ speed: 6 });
    await page.evaluate((virtual) => app.virtual.set(virtual), virtual);
    await openList(page);
    await settled(page, 'fill');
    const [from, to] = await page.evaluate(() => [probe.box('grape').y, probe.box('leek').y] as const);
    const tops = await watch(page, () => probe.box('fill').y, () => (by === 'mouse' ? page.hover('#leek') : page.keyboard.press('End')));
    expect(tops.filter((top) => top > from + 2 && top < to - 2).length).toBeGreaterThan(2);
    expect(await apart(page, 'fill', 'leek')).toBeLessThan(0.1);
    expect(await page.evaluate(() => getComputedStyle(probe.at('fill')).borderRadius)).toBe(await page.evaluate(() => getComputedStyle(probe.at('leek')).borderRadius));
  });

  it.each(['light', 'dark'] as const)('looks like the highlighted row of a list without a highlight: %s', async (scheme) => {
    const page = await open();
    await page.evaluate((dark) => document.documentElement.classList.toggle('dark', dark), scheme === 'dark');
    const looks: Record<string, Buffer[]> = { '': [], 'plain-': [] };
    for (const prefix of ['', 'plain-']) {
      await openList(page, prefix);
      for (const row of ['apple', 'banana', 'grape', 'leek']) {
        await page.hover(`#${prefix}${row}`);
        await settled(page, prefix ? `${prefix}${row}` : 'fill');
        await settled(page, `${prefix}${row}`);
        if (!prefix) {
          expect(await style(page, row, 'backgroundColor')).toBe(CLEAR);
          expect(await style(page, 'fill', 'backgroundColor')).not.toBe(CLEAR);
        }
        looks[prefix]!.push(await rowsOf(page, `${prefix}list`));
      }
      await close(page, `${prefix}list`);
    }
    for (const [at, look] of looks['']!.entries()) expect(look.equals(looks['plain-']![at]!), `row ${at}`).toBe(true);
  });

  it('stays where it is over a disabled row, which ui-sdk does not highlight', async () => {
    const page = await open();
    await openList(page);
    await page.hover('#banana');
    await settled(page, 'fill');
    await point(page, 'fig');
    await settled(page, 'fill');
    expect(await apart(page, 'fill', 'banana')).toBeLessThan(0.1);
  });

  it('is behind the row after the list scrolled to it', async () => {
    const page = await open();
    await page.evaluate(() => app.short.set(true));
    await openList(page);
    await page.keyboard.press('End');
    await settled(page, 'fill');
    expect(await page.evaluate(() => probe.at('list').scrollTop)).toBeGreaterThan(20);
    expect(await apart(page, 'fill', 'leek')).toBeLessThan(0.1);
  });

  it.each(['reduced', 'none', 'system'] as const)('jumps from row to row: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    await openList(page);
    await settled(page, 'fill');
    const ends = await page.evaluate(() => [probe.box('grape').y, probe.box('leek').y]);
    const tops = await watch(page, () => probe.box('fill').y, () => page.keyboard.press('End'));
    expect(tops.every((top) => ends.some((end) => Math.abs(end - top) < 0.2))).toBe(true);
    expect(await apart(page, 'fill', 'leek')).toBeLessThan(0.1);
  });

  // The docs page gives these two variables for another color.
  it('takes the accent color of its list, and the rows their text color, which fades', async () => {
    const page = await open({ speed: 4 });
    const [fill, ink] = await brand(page);
    await page.click('#brand-trigger');
    await settled(page, 'brand-fill');
    const inks = await watch(page, () => getComputedStyle(probe.at('two')).color, () => page.hover('#two'));
    expect(inks.length).toBeGreaterThan(4);
    expect(inks.at(-1)).toBe(ink);
    expect(await style(page, 'brand-fill', 'backgroundColor')).toBe(fill);
    const inner = await page.evaluate(() => [...probe.at('two').querySelectorAll('*')].map((element) => getComputedStyle(element).color));
    expect(inner.every((color) => color === ink), inner.join(' ')).toBe(true);
  });

  it('changes no timing in a list without a highlight', async () => {
    const page = await open();
    const timing = (id: string) => page.evaluate((id) => getComputedStyle(probe.at(id)).transitionDuration, id);
    expect([await timing('plain-apple'), await timing('apple')]).toEqual(['0s', '0.15s']);
  });

  it('draws in the check of a row that is chosen', async () => {
    const page = await open({ speed: 6 });
    await page.click('#brand-trigger');
    await settled(page, 'brand-list');
    const hidden = await drawn(page, 'two');
    expect(hidden.filter((part) => part > 5 && part < 95).length).toBeGreaterThan(2);
    expect([...hidden].sort((a, b) => b - a)).toEqual(hidden);
    expect(hidden.at(-1)).toBe(0);
  });

  // A list that takes one value closes as a row is chosen. A check that is drawn in is never seen whole then.
  it('has the whole check at once in a list that takes one value', async () => {
    const page = await open({ speed: 6 });
    await openList(page);
    const hidden = await drawn(page, 'apple');
    expect(hidden.filter((part) => part > 0 && part < 100)).toEqual([]);
    expect(hidden.at(-1)).toBe(0);
  });

  it('is at most one row behind a held arrow key, also where the list scrolls, and does not go back', async () => {
    const page = await open();
    await page.click('#slots [data-slot="select-trigger"]');
    const seen = await page.evaluate(async () => {
      const list = document.querySelector('#slots [data-slot="select-content"]')!;
      await probe.rest(() => [list.getBoundingClientRect().height, list.scrollTop]);
      const fill = list.querySelector('[data-slot="select-highlight-item"]')!;
      const height = document.activeElement!.getBoundingClientRect().height;
      const reading = probe.roll(() => (document.activeElement!.getBoundingClientRect().top - fill.getBoundingClientRect().top) / height);
      for (let press = 0; press < 12; press++) {
        document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
        await probe.wait(33);
      }
      return { row: document.activeElement!.textContent!.trim(), behind: await reading.stop() };
    });
    expect(seen.row).toBe('8:30 PM');
    expect(Math.max(...seen.behind)).toBeLessThan(1.05);
    expect(Math.min(...seen.behind)).toBeGreaterThan(-0.05);
    expect(Math.abs(seen.behind.at(-1)!)).toBeLessThan(0.05);
  });

  it.each(['none', 'reduced'] as const)('draws no wipe at level %s', async (motion) => {
    const page = await open({ motion });
    await page.click('#brand-trigger');
    await settled(page, 'brand-list');
    expect((await drawn(page, 'two')).filter((part) => part > 0 && part < 100)).toEqual([]);
  });

  // `*t0PopupLazy` makes the rows on the first open, so their checks are new to ui-sdk then. They were chosen before.
  it('does not draw in the check of a lazy list that opens', async () => {
    const page = await open({ speed: 6 });
    const seen = await watch(
      page,
      () => {
        const check = document.querySelector('#one [data-slot="select-item-indicator"]');
        return check && { hidden: Number(/ ([\d.]+)%/.exec(getComputedStyle(check).clipPath)?.[1] ?? 0), opacity: getComputedStyle(check).opacity };
      },
      () => page.click('#brand-trigger'),
    );
    const looks = seen.filter((look) => look !== null);
    expect(looks.length).toBeGreaterThan(0);
    for (const look of looks) expect(look).toEqual({ hidden: 0, opacity: '1' });
  });

  // The docs page gives these classes for a trigger whose arrow turns.
  it('turns the arrow of a trigger with the classes of the docs, and of no other', async () => {
    const page = await open({ speed: 6 });
    const turn = (trigger: string) => watch(page, (trigger) => getComputedStyle(document.querySelector(`#${trigger} > svg`)!).rotate, () => page.click(`#${trigger}`), trigger);
    const turned = await turn('brand-trigger');
    expect(turned.length).toBeGreaterThan(4);
    expect(turned.at(-1)).toBe('180deg');
    await close(page, 'brand-list');
    expect(await turn('trigger')).toEqual(['none']);
  });

  it('opens the list of times on the chosen one, highlighted and with later times under it, on both clocks', async () => {
    const page = await open();
    for (const [clock, name] of [
      ['12 hours', '2:30 PM'],
      ['24 hours', '14:30'],
    ] as const) {
      await page.getByText(clock).click();
      await page.click('#slots [data-slot="select-trigger"]');
      const seen = await page.evaluate(async () => {
        const list = document.querySelector('#slots [data-slot="select-content"]')!;
        await probe.rest(() => [list.getBoundingClientRect().height, list.scrollTop]);
        const row = document.activeElement!;
        const [inside, outside] = [row.getBoundingClientRect(), list.getBoundingClientRect()];
        return {
          rows: list.querySelectorAll('[data-slot="select-item"]').length,
          row: row.textContent!.trim(),
          chosen: row.getAttribute('aria-selected'),
          inView: inside.top >= outside.top + 2 * inside.height && inside.bottom <= outside.bottom - 2 * inside.height,
          scrolled: list.scrollTop > 100,
        };
      });
      expect(seen).toEqual({ rows: 48, row: name, chosen: 'true', inView: true, scrolled: true });
      // A row near the edge that takes the highlight from the mouse does not scroll the list away from it.
      const { x, bottom, top } = await page.evaluate(() => {
        const list = document.querySelector('#slots [data-slot="select-content"]')!;
        const { x, bottom } = list.getBoundingClientRect();
        return { x, bottom, top: list.scrollTop };
      });
      await page.mouse.move(x + 40, bottom - 60, { steps: 3 });
      await page.waitForFunction((name) => document.activeElement?.textContent?.trim() !== name, name);
      expect(Math.abs((await page.evaluate(() => document.querySelector('#slots [data-slot="select-content"]')!.scrollTop)) - top)).toBeLessThan(1);
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('#slots [data-slot="select-content"]')!.checkVisibility());
    }
  });
});
