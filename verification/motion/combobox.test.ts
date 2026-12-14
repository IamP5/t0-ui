// The highlight of the combobox against the highlighted row, in pixels, the rows of a list with a
// highlight against those of a list without one, its empty text, and the chips of the docs demo. Focus
// stays in the field, so the highlight follows `data-highlighted` and not focus.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { STYLES, createStyleMap, styleCssPath } from '../../scripts/styles';
import { watch } from './hand';
import { buildPage, describeMotion } from './harness';

const ROOT = resolve(import.meta.dirname, '../..');
const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const DEMOS = 'projects/docs/src/app/examples';
const source = () =>
  buildPage('combobox', [
    `${TREE}/combobox/combobox.ts`,
    `${TREE}/input-group/input-group.ts`,
    `${TREE}/button/button.ts`,
    `${DEMOS}/combobox/animated-chips-demo.ts`,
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
/** Opens a list with the button of its field, and waits until it no longer grows. */
const openList = async (page: Page, prefix = '') => {
  await page.click(`#${prefix}field button`);
  await settled(page, `${prefix}popup`);
};
/** The chips of the demo: the text of each, how much of it is drawn, and whether it is leaving. */
const chips = () =>
  [...document.querySelectorAll<HTMLElement>('#chips [data-slot="combobox-chip"]')].map((chip) => ({
    text: chip.textContent!.trim(),
    opacity: Number(getComputedStyle(chip).opacity),
    scale: new DOMMatrix(getComputedStyle(chip).transform).a,
    leaving: chip.inert,
  }));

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
      const check = document.querySelector(`#${row} [data-slot="combobox-item-indicator"]`);
      return check ? Number(/ ([\d.]+)%/.exec(getComputedStyle(check).clipPath)?.[1] ?? 0) : 100;
    },
    () => page.click(`#${row}`),
    row,
  );

// The highlight replaces the background of the row, so it has to be the same one.
it.each(STYLES)('gives the highlight the background its style gives a highlighted row: %s', (name) => {
  const rules = createStyleMap(readFileSync(join(ROOT, styleCssPath(name)), 'utf8'));
  const fills = rules
    .get('cn-combobox-item')!
    .filter((token) => token.startsWith('data-highlighted:bg-'))
    .map((token) => token.replace('data-highlighted:', ''));
  expect(fills).toHaveLength(1);
  expect(rules.get('cn-combobox-highlight')).toEqual(fills);
});

describeMotion('combobox', source, ({ open }) => {
  it('is hidden until a row is highlighted, then is behind that row without a glide', async () => {
    const page = await open();
    await openList(page);
    expect(await style(page, 'fill', 'visibility')).toBe('hidden');
    await page.evaluate(() => probe.transitions('fill'));
    await page.hover('#banana');
    await settled(page, 'fill');
    expect(await apart(page, 'fill', 'banana')).toBeLessThan(0.1);
    expect((await page.evaluate(() => probe.transitions('fill'))).filter((property) => property !== 'opacity')).toEqual([]);
  });

  it.each(['mouse', 'keys'] as const)('glides to the next row while focus stays in the field: %s', async (by) => {
    const page = await open({ speed: 6 });
    await openList(page);
    await page.hover('#apple');
    await settled(page, 'fill');
    const [from, to] = await page.evaluate(() => [probe.box('apple').y, probe.box('banana').y] as const);
    const tops = await watch(page, () => probe.box('fill').y, () => (by === 'mouse' ? page.hover('#banana') : page.keyboard.press('ArrowDown')));
    expect(tops.filter((top) => top > from + 2 && top < to - 2).length).toBeGreaterThan(2);
    expect(await apart(page, 'fill', 'banana')).toBeLessThan(0.1);
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('INPUT');
  });

  it.each(['light', 'dark'] as const)('looks like the highlighted row of a list without a highlight: %s', async (scheme) => {
    const page = await open();
    await page.evaluate((dark) => document.documentElement.classList.toggle('dark', dark), scheme === 'dark');
    const looks: Record<string, Buffer[]> = { '': [], 'plain-': [] };
    for (const prefix of ['', 'plain-']) {
      await openList(page, prefix);
      for (const row of ['apple', 'fig', 'lemon']) {
        await page.hover(`#${prefix}${row}`);
        await settled(page, prefix ? `${prefix}${row}` : 'fill');
        await settled(page, `${prefix}${row}`);
        if (!prefix) expect(await style(page, row, 'backgroundColor')).toBe(CLEAR);
        looks[prefix]!.push(await rowsOf(page, `${prefix}popup`));
      }
      await page.keyboard.press('Escape');
      await page.waitForFunction((id) => !document.getElementById(id)?.checkVisibility(), `${prefix}popup`);
    }
    for (const [at, look] of looks['']!.entries()) expect(look.equals(looks['plain-']![at]!), `row ${at}`).toBe(true);
  });

  it('goes to the row that typing leaves, and fades out when none is highlighted', async () => {
    const page = await open();
    await openList(page);
    await page.hover('#kiwi');
    await settled(page, 'fill');
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type('ki');
    await page.keyboard.press('ArrowDown');
    await settled(page, 'fill');
    expect(await apart(page, 'fill', 'kiwi')).toBeLessThan(0.1);
    await page.keyboard.type('zz');
    expect(await style(page, 'fill', 'opacity')).toBe('0');
  });

  it('is behind the row after the list scrolled to it', async () => {
    const page = await open();
    // No mouse: one that rests on the list highlights the row that scrolls under it.
    await page.focus('#field input');
    await page.keyboard.press('ArrowDown');
    await settled(page, 'popup');
    for (let presses = 0; presses < 12; presses++) {
      if (await page.evaluate(() => probe.at('orange').hasAttribute('data-highlighted'))) break;
      await page.keyboard.press('ArrowDown');
    }
    await settled(page, 'fill');
    expect(await page.evaluate(() => probe.at('list').scrollTop)).toBeGreaterThan(20);
    expect(await apart(page, 'fill', 'orange')).toBeLessThan(0.1);
  });

  it.each(['reduced', 'none', 'system'] as const)('jumps from row to row: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    await openList(page);
    await page.hover('#apple');
    await settled(page, 'fill');
    const ends = await page.evaluate(() => [probe.box('apple').y, probe.box('cherry').y]);
    const tops = await watch(page, () => probe.box('fill').y, () => page.hover('#cherry'));
    expect(tops.every((top) => ends.some((end) => Math.abs(end - top) < 0.2))).toBe(true);
    expect(await apart(page, 'fill', 'cherry')).toBeLessThan(0.1);
  });

  // The docs page gives these two variables for another color.
  it('takes the accent color of its list, and the rows their text color, which fades', async () => {
    const page = await open({ speed: 4 });
    const [fill, ink] = await brand(page);
    await openList(page, 'brand-');
    await page.hover('#one');
    await settled(page, 'brand-fill');
    const inks = await watch(page, () => getComputedStyle(probe.at('two')).color, () => page.hover('#two'));
    expect(inks.length).toBeGreaterThan(4);
    expect(inks.at(-1)).toBe(ink);
    expect(await style(page, 'brand-fill', 'backgroundColor')).toBe(fill);
  });

  it('draws in the check of a row that is chosen, and not the one of a lazy list that opens', async () => {
    const page = await open({ speed: 6 });
    const opened = await watch(
      page,
      () => {
        const check = document.querySelector('#one [data-slot="combobox-item-indicator"]');
        return check && { hidden: Number(/ ([\d.]+)%/.exec(getComputedStyle(check).clipPath)?.[1] ?? 0), opacity: getComputedStyle(check).opacity };
      },
      () => page.click('#brand-field button'),
    );
    const looks = opened.filter((look) => look !== null);
    expect(looks.length).toBeGreaterThan(0);
    for (const look of looks) expect(look).toEqual({ hidden: 0, opacity: '1' });
    const hidden = await drawn(page, 'two');
    expect(hidden.filter((part) => part > 5 && part < 95).length).toBeGreaterThan(2);
    expect([...hidden].sort((a, b) => b - a)).toEqual(hidden);
    expect(hidden.at(-1)).toBe(0);
  });

  it('has the whole check at once in a list that takes one value', async () => {
    const page = await open({ speed: 6 });
    await openList(page);
    const hidden = await drawn(page, 'apple');
    expect(hidden.filter((part) => part > 0 && part < 100)).toEqual([]);
  });

  // The list has shrunk to the height of the text in that frame. A text that fades in leaves an empty box.
  it('shows the empty text with the frame the rows go', async () => {
    const page = await open({ speed: 6 });
    await openList(page);
    const read = () => (probe.at('empty').checkVisibility() ? Number(getComputedStyle(probe.at('empty')).opacity) : -1);
    expect(await watch(page, read, () => page.keyboard.type('zzz'))).toEqual([-1, 1]);
  });

  it('draws the chips a page opens with at once, and grows a new one in', async () => {
    const page = await open({ speed: 6 });
    expect(await page.evaluate(chips)).toMatchObject([{ text: 'Bug', opacity: 1, scale: 1 }, { text: 'Docs', opacity: 1, scale: 1 }]);
    await page.click('#chips input');
    await page.keyboard.type('Des');
    const added = (await watch(page, chips, () => page.keyboard.press('Enter'))).map((row) => row.find(({ text }) => text === 'Design'));
    const between = added.filter((chip) => chip && chip.opacity > 0.05 && chip.opacity < 0.95);
    expect(between.length).toBeGreaterThan(2);
    expect(between.some((chip) => chip!.scale < 1)).toBe(true);
    expect(added.at(-1)).toEqual({ text: 'Design', opacity: 1, scale: 1, leaving: false });
  });

  it.each(['button', 'Backspace'] as const)('shrinks a chip away in its place when it is taken out: %s', async (by) => {
    const page = await open({ speed: 6 });
    await page.click('#chips input');
    const gone = by === 'button' ? 'Bug' : 'Docs';
    const seen = await watch(page, chips, () => (by === 'button' ? page.click('#chips [data-slot="combobox-chip"] button') : page.keyboard.press('Backspace')));
    const leaving = seen.filter((row) => row.some(({ leaving }) => leaving));
    expect(leaving.length).toBeGreaterThan(2);
    for (const row of leaving) {
      expect(row.map(({ text }) => text)).toEqual(['Bug', 'Docs']);
      expect(row.find(({ leaving }) => leaving)!.text).toBe(gone);
    }
    expect(seen.at(-1)!.map(({ text }) => text)).toEqual([gone === 'Bug' ? 'Docs' : 'Bug']);
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('INPUT');
  });

  it('glides the chip and the field after one that left into its place', async () => {
    const page = await open({ speed: 6 });
    const read = () => [...document.querySelectorAll('#chips [data-slot="combobox-chip"]:last-of-type, #chips input[role="combobox"]')].map((element) => Math.round(element.getBoundingClientRect().x));
    const seen = await watch(page, read, () => page.click('#chips [data-slot="combobox-chip"] button'));
    for (const at of [0, 1]) {
      const [low, high] = [seen[0]![at]!, seen.at(-1)![at]!].sort((a, b) => a - b) as [number, number];
      expect(high - low).toBeGreaterThan(30);
      expect(seen.filter((places) => places[at]! > low + 5 && places[at]! < high - 5).length).toBeGreaterThan(2);
    }
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('INPUT');
  });
});
