// The indicator of the button group against the button under the mouse, in pixels, the corners and the
// borders of a joined group beside an indicator, and the press of a split button. jsdom has no layout.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { STYLES, createStyleMap, styleCssPath } from '../../scripts/styles';
import { watch } from './hand';
import { buildPage, describeMotion } from './harness';

/** How far the edges of two elements are apart, at most. */
const apart = (page: Page, one: string, other: string) =>
  page.evaluate(
    ([one, other]) => {
      const [a, b] = [probe.at(one!).getBoundingClientRect(), probe.at(other!).getBoundingClientRect()];
      return Math.max(...(['left', 'top', 'width', 'height'] as const).map((edge) => Math.abs(a[edge] - b[edge])));
    },
    [one, other],
  );
const last = (page: Page, id: string, property: 'backgroundColor' | 'opacity' | 'borderRadius' | 'rotate') =>
  page.evaluate(async ([id, property]) => (await probe.rest(() => getComputedStyle(probe.at(id!))[property as 'opacity'])).at(-1)!, [id, property]);
const settled = (page: Page, id = 'ghost-fill') => page.evaluate((id) => probe.rest(() => Object.values(probe.box(id))), id);

const CLEAR = 'rgba(0, 0, 0, 0)';
const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () =>
  buildPage('button-group', [`${TREE}/button-group/button-group.ts`, `${TREE}/button/button.ts`, `${TREE}/dropdown-menu/dropdown-menu.ts`]);

// The browser draws nova. The corners differ per style, so each style file is held to itself here.
it.each(STYLES)('gives the ghost buttons after an indicator the corners its style gives a button: %s', (style) => {
  const rules = createStyleMap(readFileSync(join(resolve(import.meta.dirname, '../..'), styleCssPath(style)), 'utf8'));
  const corner = rules.get('cn-button')!.filter((token) => /^rounded-/.test(token));
  expect(corner).toHaveLength(1);
  expect(rules.get('cn-button-group-indicator')!.filter((token) => token.includes('rounded-'))).toEqual([`[&~[data-variant=ghost]]:${corner[0]}!`]);
});

describeMotion('button group', source, ({ open }) => {
  it('appears on the button under the mouse, draws its background in its place, and takes its corners', async () => {
    const page = await open();
    expect(await last(page, 'ghost-fill', 'opacity')).toBe('0');
    await page.hover('#plain-ghost-b');
    const filled = await last(page, 'plain-ghost-b', 'backgroundColor');
    expect(filled).not.toBe(CLEAR);
    await page.hover('#ghost-b');
    await settled(page);
    expect(await last(page, 'ghost-fill', 'opacity')).toBe('1');
    expect(await apart(page, 'ghost-fill', 'ghost-b')).toBeLessThan(0.1);
    expect(await last(page, 'ghost-fill', 'backgroundColor')).toBe(filled);
    expect(await last(page, 'ghost-b', 'backgroundColor')).toBe(CLEAR);
    const corners = await last(page, 'ghost-fill', 'borderRadius');
    expect(corners).toMatch(/^[\d.]+px$/);
    expect(corners).not.toBe('0px');
    expect(await last(page, 'ghost-b', 'borderRadius')).toBe(corners);
    await page.mouse.move(0, 0);
    expect(await last(page, 'ghost-fill', 'opacity')).toBe('0');
  });

  it('glides through the places between two buttons', async () => {
    const page = await open({ speed: 6 });
    await page.hover('#ghost-a');
    await settled(page);
    const ends = await page.evaluate(() => [probe.box('ghost-a').x, probe.box('ghost-c').x]);
    const lefts = await watch(page, () => probe.box('ghost-fill').x, () => page.hover('#ghost-c'));
    expect(lefts.filter((left) => left > ends[0]! + 2 && left < ends[1]! - 2).length).toBeGreaterThan(2);
    expect(await apart(page, 'ghost-fill', 'ghost-c')).toBeLessThan(0.1);
  });

  it('keeps the button and the indicator the same size under a press', async () => {
    const page = await open();
    await page.hover('#ghost-b');
    await page.mouse.down();
    await page.evaluate(() => probe.wait(200));
    expect(await apart(page, 'ghost-fill', 'ghost-b')).toBeLessThan(0.1);
    expect(await apart(page, 'ghost-fill', 'plain-ghost-b')).toBeGreaterThan(1);
    expect(await page.evaluate(() => probe.box('ghost-b').width === probe.box('plain-ghost-b').width)).toBe(true);
    await page.mouse.up();
  });

  it('goes to no outline button, and leaves the corners and borders of that group as they are', async () => {
    const page = await open();
    await page.hover('#outline-b');
    expect(await last(page, 'outline-fill', 'opacity')).toBe('0');
    const looks = await page.evaluate(() =>
      ['', 'plain-'].map((prefix) =>
        ['a', 'b', 'c'].map((name) => {
          const { borderRadius, borderWidth } = getComputedStyle(probe.at(`${prefix}outline-${name}`));
          const { width, height } = probe.box(`${prefix}outline-${name}`);
          return { borderRadius, borderWidth, width, height };
        }),
      ),
    );
    expect(looks[0]).toEqual(looks[1]);
    expect(new Set(looks[1]!.map((look) => look.borderRadius)).size).toBe(3);
  });

  it.each(['reduced', 'none', 'system'] as const)('jumps to the next button: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    await page.hover('#ghost-a');
    await settled(page);
    const ends = await page.evaluate(() => [probe.box('ghost-a').x, probe.box('ghost-c').x]);
    const lefts = await watch(page, () => probe.box('ghost-fill').x, () => page.hover('#ghost-c'));
    expect(lefts.every((left) => ends.some((end) => Math.abs(end - left) < 0.2))).toBe(true);
    expect(await apart(page, 'ghost-fill', 'ghost-c')).toBeLessThan(0.1);
  });

  it('presses the whole split button from its main half, and nothing from the half with the menu', async () => {
    const page = await open();
    // The parts of the group as shares of it: they stay the same when the group shrinks as one.
    const sizes = () =>
      page.evaluate(async () => (await probe.rest(() => ['split', 'main', 'more'].map((id) => probe.at(id).getBoundingClientRect().width))).at(-1)!);
    const before = await sizes();
    await page.hover('#main');
    await page.mouse.down();
    const pressed = await sizes();
    expect(pressed[0]).toBeLessThan(before[0]! - 0.5);
    for (const part of [1, 2]) expect(pressed[part]! / pressed[0]!).toBeCloseTo(before[part]! / before[0]!, 3);
    await page.mouse.up();
    expect(await sizes()).toEqual(before);
    await page.hover('#more');
    await page.mouse.down();
    expect(await sizes()).toEqual(before);
    await page.mouse.up();
  });

  it('turns the chevron while the menu is open, through the angles between', async () => {
    const page = await open({ speed: 6 });
    expect(await last(page, 'chevron', 'rotate')).toBe('none');
    const angles = await watch(page, () => parseFloat(getComputedStyle(probe.at('chevron')).rotate) || 0, () => page.click('#more'));
    expect(angles.at(-1)).toBe(180);
    expect(angles.filter((angle) => angle > 5 && angle < 175).length).toBeGreaterThan(2);
    await page.keyboard.press('Escape');
    expect(Number.parseFloat(await last(page, 'chevron', 'rotate')) || 0).toBe(0);
  });

  it.each(['reduced', 'none'] as const)('turns the chevron at once, and presses nothing: %s', async (motion) => {
    const page = await open({ motion });
    const width = await page.evaluate(() => probe.at('split').getBoundingClientRect().width);
    await page.hover('#main');
    await page.mouse.down();
    await page.evaluate(() => probe.wait(150));
    expect(await page.evaluate(() => probe.at('split').getBoundingClientRect().width)).toBe(width);
    await page.mouse.up();
    const angles = await watch(page, () => parseFloat(getComputedStyle(probe.at('chevron')).rotate) || 0, () => page.click('#more'));
    expect(angles).toEqual([0, 180]);
  });
});
