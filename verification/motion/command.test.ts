// The highlight of the command against the highlighted command, in pixels, the rows of a list with a
// highlight against those of a list without one, its empty text, and the palette of the docs, whose
// height follows the results. Focus stays in the field, so the highlight follows `data-highlighted`.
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
  buildPage('command', [
    `${TREE}/command/command.ts`,
    `${TREE}/dialog/dialog.ts`,
    `${TREE}/input-group/input-group.ts`,
    `${TREE}/button/button.ts`,
    `${DEMOS}/command/palette-demo.ts`,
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
const focusField = (page: Page, prefix = '') => page.locator(`#${prefix}field input`).focus();
const openPalette = async (page: Page) => {
  await page.click('#palette [data-slot="button"]');
  await page.waitForFunction(() => document.querySelector('#palette [t0AutoSize]')?.checkVisibility());
  await page.evaluate(async () => void (await probe.rest(() => document.querySelector('#palette [t0AutoSize]')!.getBoundingClientRect().height)));
};
/** The height of the results of the palette in each frame from before `act` until it rests. */
const heights = (page: Page, act: () => Promise<unknown>) => watch(page, () => document.querySelector('#palette [t0AutoSize]')!.getBoundingClientRect().height, act);

// The highlight replaces the background of the row, so it has to be the same one.
it.each(STYLES)('gives the highlight the background its style gives a highlighted row: %s', (name) => {
  const rules = createStyleMap(readFileSync(join(ROOT, styleCssPath(name)), 'utf8'));
  const fills = rules
    .get('cn-command-item-ui-sdk')!
    .filter((token) => token.startsWith('data-highlighted:bg-'))
    .map((token) => token.replace('data-highlighted:', ''));
  expect(fills).toHaveLength(1);
  expect(rules.get('cn-command-highlight')).toEqual(fills);
});

describeMotion('command', source, ({ open }) => {
  it('is behind the command that is highlighted from the start, without a glide', async () => {
    const page = await open();
    await settled(page, 'fill');
    expect(await apart(page, 'fill', 'new')).toBeLessThan(0.1);
    expect(await style(page, 'fill', 'opacity')).toBe('1');
  });

  it.each(['mouse', 'keys'] as const)('glides over a disabled command while focus stays in the field: %s', async (by) => {
    const page = await open({ speed: 6 });
    await focusField(page);
    await page.keyboard.press('ArrowDown');
    await settled(page, 'fill');
    const [from, to] = await page.evaluate(() => [probe.box('open').y, probe.box('rename').y] as const);
    const tops = await watch(page, () => probe.box('fill').y, () => (by === 'mouse' ? page.hover('#rename') : page.keyboard.press('ArrowDown')));
    expect(tops.filter((top) => top > from + 2 && top < to - 2).length).toBeGreaterThan(2);
    expect(await apart(page, 'fill', 'rename')).toBeLessThan(0.1);
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('INPUT');
  });

  it.each(['light', 'dark'] as const)('looks like the highlighted command of a list without a highlight: %s', async (scheme) => {
    const page = await open();
    await page.evaluate((dark) => document.documentElement.classList.toggle('dark', dark), scheme === 'dark');
    const looks: Record<string, Buffer[]> = { '': [], 'plain-': [] };
    for (const prefix of ['', 'plain-']) {
      for (const row of ['open', 'rename', 'print']) {
        await page.hover(`#${prefix}${row}`);
        await settled(page, prefix ? `${prefix}${row}` : 'fill');
        if (!prefix) expect(await style(page, row, 'backgroundColor')).toBe(CLEAR);
        looks[prefix]!.push(await page.locator(`#${prefix}list`).screenshot());
      }
    }
    for (const [at, look] of looks['']!.entries()) expect(look.equals(looks['plain-']![at]!), `row ${at}`).toBe(true);
  });

  it('goes to the first result as you type, and fades out when there is none', async () => {
    const page = await open();
    await focusField(page);
    await page.keyboard.type('mov');
    await settled(page, 'fill');
    expect(await apart(page, 'fill', 'move')).toBeLessThan(0.1);
    await page.keyboard.type('zz');
    expect(await style(page, 'fill', 'opacity')).toBe('0');
  });

  it('is behind the command after the list scrolled to it', async () => {
    const page = await open();
    await focusField(page);
    await page.keyboard.press('ArrowUp');
    await settled(page, 'fill');
    expect(await page.evaluate(() => probe.at('list').scrollTop)).toBeGreaterThan(20);
    expect(await apart(page, 'fill', 'print')).toBeLessThan(0.1);
  });

  it.each(['reduced', 'none', 'system'] as const)('jumps from command to command: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    await settled(page, 'fill');
    const ends = await page.evaluate(() => [probe.box('new').y, probe.box('rename').y]);
    const tops = await watch(page, () => probe.box('fill').y, () => page.hover('#rename'));
    expect(tops.every((top) => ends.some((end) => Math.abs(end - top) < 0.2))).toBe(true);
    expect(await apart(page, 'fill', 'rename')).toBeLessThan(0.1);
  });

  it.each([
    ['default', true],
    ['reduced', true],
    ['none', false],
  ] as const)('fades in the empty text of the palette at level %s: %s', async (motion, fades) => {
    // The speed of a test takes the place of the 0 of level `none`.
    const page = await open(fades ? { motion, speed: 6 } : { motion });
    await openPalette(page);
    const read = () => {
      const empty = document.querySelector('#palette [data-slot="command-empty"]')!;
      return empty.textContent!.trim() ? Number(getComputedStyle(empty).opacity) : -1;
    };
    const seen = await watch(page, read, () => page.keyboard.type('zzz'));
    expect(seen.some((opacity) => opacity > 0.05 && opacity < 0.95)).toBe(fades);
    expect(seen.at(-1)).toBe(1);
  });

  // The list has shrunk to the height of the text in that frame. A text that fades in leaves an empty box.
  it('shows the empty text with the frame the commands go, in a box that does not move its height', async () => {
    const page = await open({ speed: 6 });
    await focusField(page);
    const read = () => (probe.at('empty').textContent!.trim() ? Number(getComputedStyle(probe.at('empty')).opacity) : -1);
    expect(await watch(page, read, () => page.keyboard.type('zzz'))).toEqual([-1, 1]);
  });

  it('moves the height of the palette with its results', async () => {
    const page = await open({ speed: 6 });
    await openPalette(page);
    const less = await heights(page, () => page.keyboard.type('zoom'));
    expect(less.at(-1)).toBeLessThan(less[0]! - 100);
    expect(less.filter((height) => height < less[0]! - 10 && height > less.at(-1)! + 10).length).toBeGreaterThan(2);
    const more = await heights(page, () => page.keyboard.press('ControlOrMeta+a').then(() => page.keyboard.press('Backspace')));
    expect(more.at(-1)).toBe(less[0]);
  });

  it.each(['reduced', 'none'] as const)('changes the height of the palette at once at level %s', async (motion) => {
    const page = await open({ motion });
    await openPalette(page);
    const ends = [await heights(page, async () => {}), []].flat();
    const seen = await heights(page, () => page.keyboard.press('z'));
    expect(seen.filter((height) => height !== ends[0] && height !== seen.at(-1))).toEqual([]);
    expect(seen.at(-1)).toBeLessThan(ends[0]!);
  });
});
