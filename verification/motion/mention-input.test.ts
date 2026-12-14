// The suggestions of a mention input in a real browser: ui-sdk opens them only for a key a person
// presses, and puts them at the caret, which jsdom has neither of. Then the highlight against the
// highlighted row, in pixels, and the rows of a list with a highlight against those of one without.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Page } from '@playwright/test';
import { describe, expect, it } from 'vitest';

import { STYLES, createStyleMap, styleCssPath } from '../../scripts/styles';
import { watch } from './hand';
import { buildPage, describeMotion } from './harness';

const ROOT = resolve(import.meta.dirname, '../..');
const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const DEMOS = 'projects/docs/src/app/examples/mention-input';
const source = () =>
  buildPage('mention-input', [
    ...['mention-input', 'textarea', 'input', 'field'].map((name) => `${TREE}/${name}/${name}.ts`),
    `${DEMOS}/commands-demo.ts`,
    `${DEMOS}/loading-demo.ts`,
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
const style = (page: Page, id: string, property: 'backgroundColor' | 'color' | 'opacity') =>
  page.evaluate(async ([id, property]) => (await probe.rest(() => getComputedStyle(probe.at(id!))[property as 'color'])).at(-1)!, [id, property]);
const shown = (page: Page, id: string) => page.waitForFunction((id) => document.getElementById(id)?.checkVisibility(), id);
const gone = (page: Page, id: string) => page.waitForFunction((id) => !document.getElementById(id)?.checkVisibility(), id);
/** Types a trigger into a field and waits until its list no longer grows. */
const openList = async (page: Page, prefix = '', text = '@') => {
  await page.focus(`#${prefix}field`);
  await page.keyboard.type(text);
  await shown(page, `${prefix}popup`);
  await settled(page, `${prefix}popup`);
};

/** The rows of a list, without its outer edge, where the shadow is over what else is on the page. */
const rowsOf = async (page: Page, id: string) => {
  const { x, y, width, height } = await page.evaluate((id) => probe.box(id), id);
  return page.screenshot({ clip: { x: x + 2, y: y + 2, width: width - 4, height: height - 4 } });
};

describe('the highlight of a style', () => {
  // The highlight replaces the background of the row, so it has to be the same one.
  it.each(STYLES)('has the background its style gives a highlighted row: %s', (name) => {
    const rules = createStyleMap(readFileSync(join(ROOT, styleCssPath(name)), 'utf8'));
    const fills = rules
      .get('cn-trigger-menu-item')!
      .filter((token) => token.startsWith('data-highlighted:bg-'))
      .map((token) => token.replace('data-highlighted:', ''));
    expect(fills).toHaveLength(1);
    expect(rules.get('cn-combobox-highlight')).toEqual(fills);
  });

  // The hint goes on from the text of the field.
  it.each(STYLES)('has a hint in the text size of its fields: %s', (name) => {
    const rules = createStyleMap(readFileSync(join(ROOT, styleCssPath(name)), 'utf8'));
    const sizes = (rule: string) => {
      const tokens = rules.get(rule)!.filter((token) => /^(?:md:)?text-(?:xs|sm|base)(?:\/\S+)?$/.test(token));
      const narrow = tokens.find((token) => !token.startsWith('md:'))!;
      return { narrow, wide: tokens.find((token) => token.startsWith('md:'))?.slice(3) ?? narrow };
    };
    expect(sizes('cn-trigger-menu-hint')).toEqual(sizes('cn-textarea'));
    expect(sizes('cn-trigger-menu-hint')).toEqual(sizes('cn-input'));
  });
});

describeMotion('mention-input', source, ({ open }) => {
  it('opens for a trigger after a space, writes the suggestion, and stays closed in an address', async () => {
    const page = await open();
    await openList(page, '', 'a @');
    await page.keyboard.type('ki');
    await page.waitForFunction(() => !probe.at('apple').checkVisibility() && probe.at('kiwi').hasAttribute('data-highlighted'));
    await page.keyboard.press('Enter');
    await gone(page, 'popup');
    expect(await page.inputValue('#field')).toBe('a @kiwi ');
    await page.keyboard.type('ada@example');
    await page.evaluate(() => probe.wait(200));
    expect(await page.evaluate(() => probe.at('popup').checkVisibility())).toBe(false);
  });

  it('is under the caret, stays where it opened while people type, and scrolls nothing', async () => {
    const page = await open();
    const at: { x: number; y: number }[] = [];
    for (const text of ['@', 'some words @', 'a second line\n@']) {
      await page.fill('#field', '');
      await openList(page, '', text);
      at.push(await page.evaluate(() => probe.box('popup')));
      await page.keyboard.type('a');
      await page.evaluate(() => probe.wait(100));
      expect((await page.evaluate(() => probe.box('popup'))).x).toBeCloseTo(at.at(-1)!.x, 0);
      await page.keyboard.press('Escape');
      await gone(page, 'popup');
    }
    const [start, along, below] = at as [(typeof at)[0], (typeof at)[0], (typeof at)[0]];
    expect(along.x).toBeGreaterThan(start.x + 40);
    expect(along.y).toBeCloseTo(start.y, 0);
    expect(below.x).toBeCloseTo(start.x, 0);
    expect(below.y).toBeGreaterThan(start.y + 12);
    expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 0]);
  });

  it('opens above a field at the bottom edge, inside the window', async () => {
    const page = await open();
    await openList(page, 'edge-', 'a few words here @');
    const [popup, field] = await page.evaluate(() => [probe.at('edge-popup').getBoundingClientRect().toJSON(), probe.at('edge-field').getBoundingClientRect().toJSON()] as [DOMRect, DOMRect]);
    expect(popup.bottom).toBeLessThanOrEqual(field.bottom);
    expect(popup.top).toBeGreaterThanOrEqual(0);
    expect(popup.right).toBeLessThanOrEqual(900);
    expect(popup.left).toBeGreaterThanOrEqual(0);
  });

  it('opens to the other side of the caret in right to left', async () => {
    const page = await open({ dir: 'rtl' });
    await openList(page);
    const [popup, field] = await page.evaluate(() => [probe.at('popup').getBoundingClientRect().toJSON(), probe.at('field').getBoundingClientRect().toJSON()] as [DOMRect, DOMRect]);
    expect(popup.right).toBeGreaterThan(field.right - 40);
    expect(popup.right).toBeLessThanOrEqual(field.right);
  });

  it.each(['mouse', 'keys'] as const)('glides the highlight to the next row while focus stays in the field: %s', async (by) => {
    const page = await open({ speed: 6 });
    await openList(page);
    await settled(page, 'fill');
    expect(await apart(page, 'fill', 'apple')).toBeLessThan(0.1);
    const [from, to] = await page.evaluate(() => [probe.box('apple').y, probe.box('banana').y] as const);
    const tops = await watch(page, () => probe.box('fill').y, () => (by === 'mouse' ? page.hover('#banana') : page.keyboard.press('ArrowDown')));
    expect(tops.filter((top) => top > from + 2 && top < to - 2).length).toBeGreaterThan(2);
    expect(await apart(page, 'fill', 'banana')).toBeLessThan(0.1);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('field');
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
      await gone(page, `${prefix}popup`);
    }
    for (const [at, look] of looks['']!.entries()) expect(look.equals(looks['plain-']![at]!), `row ${at}`).toBe(true);
  });

  it('goes to the row that typing leaves, and fades out when nothing matches', async () => {
    const page = await open();
    await openList(page);
    await page.keyboard.type('ki');
    await page.waitForFunction(() => probe.at('kiwi').hasAttribute('data-highlighted'));
    await settled(page, 'fill');
    expect(await apart(page, 'fill', 'kiwi')).toBeLessThan(0.1);
    await page.keyboard.type('zz');
    await shown(page, 'empty');
    expect(await style(page, 'fill', 'opacity')).toBe('0');
  });

  it('is behind the row after the list scrolled to it', async () => {
    const page = await open();
    await openList(page);
    await page.keyboard.press('ArrowUp');
    await page.waitForFunction(() => probe.at('plum').hasAttribute('data-highlighted'));
    await settled(page, 'fill');
    expect(await page.evaluate(() => probe.at('popup').scrollTop)).toBeGreaterThan(20);
    expect(await apart(page, 'fill', 'plum')).toBeLessThan(0.1);
  });

  it.each(['reduced', 'none', 'system'] as const)('jumps from row to row: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    await openList(page);
    await settled(page, 'fill');
    const ends = await page.evaluate(() => [probe.box('apple').y, probe.box('cherry').y]);
    const tops = await watch(page, () => probe.box('fill').y, () => page.hover('#cherry'));
    expect(tops.every((top) => ends.some((end) => Math.abs(end - top) < 0.2))).toBe(true);
    expect(await apart(page, 'fill', 'cherry')).toBeLessThan(0.1);
  });

  // The docs page gives these two variables for another color.
  it('takes the accent color of its list, and the rows their text color, which fades', async () => {
    const page = await open({ speed: 4 });
    const [fill, ink] = await page.evaluate(() =>
      ['var(--primary)', 'var(--primary-foreground)'].map((color) => {
        const swatch = document.body.appendChild(document.createElement('i'));
        swatch.style.backgroundColor = color;
        return getComputedStyle(swatch).backgroundColor;
      }),
    );
    await openList(page, 'brand-');
    await settled(page, 'brand-fill');
    const inks = await watch(page, () => getComputedStyle(probe.at('two')).color, () => page.keyboard.press('ArrowDown'));
    expect(inks.length).toBeGreaterThan(4);
    expect(inks.at(-1)).toBe(ink);
    expect(await style(page, 'brand-fill', 'backgroundColor')).toBe(fill);
  });

  it('writes the row that is pressed, keeps the focus, and closes on a press elsewhere', async () => {
    const page = await open();
    await openList(page);
    await page.click('#cherry');
    await gone(page, 'popup');
    expect(await page.inputValue('#field')).toBe('@cherry ');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('field');
    await openList(page);
    await page.click('#plain-field', { position: { x: 200, y: 140 } });
    await gone(page, 'popup');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('plain-field');
  });

  it('shows the missing arguments of a command in line with the text', async () => {
    const page = await open();
    await page.focus('#commands textarea');
    await page.keyboard.type('/');
    await page.waitForFunction(() => [...document.querySelectorAll('[role="option"][data-highlighted]')].some((row) => row.textContent!.trim() === 'status' && row.checkVisibility()));
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('#commands [data-slot="trigger-menu-hint"]')?.textContent?.includes('<status>'));
    const seen = await page.evaluate(() => {
      const [hint, field] = [document.querySelector<HTMLElement>('#commands [data-slot="trigger-menu-hint"]')!, document.querySelector<HTMLElement>('#commands textarea')!];
      const [a, b] = [hint.getBoundingClientRect(), field.getBoundingClientRect()];
      const [of, text] = [getComputedStyle(hint), getComputedStyle(field)];
      return { x: a.x - b.x, y: a.y - b.y - parseFloat(text.paddingTop) - parseFloat(text.borderTopWidth), size: [of.fontSize, text.fontSize], line: parseFloat(text.lineHeight), height: a.height };
    });
    expect(seen.size[0]).toBe(seen.size[1]);
    expect(seen.x).toBeGreaterThan(40);
    expect(Math.abs(seen.y + seen.height / 2 - seen.line / 2)).toBeLessThan(2);
  });

  // ui-sdk forgets what was typed as it closes, so every row matches again while the list fades out.
  it.each([
    ['', 'Enter', 'ki'],
    ['', 'Escape', 'ki'],
    ['', 'Escape', 'pea'],
    ['group-', 'Enter', 'ki'],
    ['group-', 'Escape', 'plu'],
    ['edge-', 'Escape', 'ki'],
  ])('keeps its rows and its height while it fades out: %s%s after %s', async (prefix, key, text) => {
    const page = await open({ speed: 6 });
    await openList(page, prefix);
    await page.keyboard.type(text);
    await page.waitForFunction(() => document.querySelectorAll('[role="option"]').length > 0);
    await settled(page, `${prefix}popup`);
    if (prefix !== 'edge-') await settled(page, `${prefix}fill`);
    const seen = await watch(
      page,
      (prefix) => {
        const popup = probe.at(`${prefix}popup`);
        if (!popup.checkVisibility()) return 'gone';
        const rows = [...popup.querySelectorAll<HTMLElement>('[data-slot="trigger-menu-item"], [data-slot="trigger-menu-group-label"]')].filter((row) => row.checkVisibility());
        const fill = document.getElementById(`${prefix}fill`);
        return JSON.stringify([popup.offsetHeight, fill?.offsetTop, rows.map((row) => row.textContent!.trim())]);
      },
      () => page.keyboard.press(key),
      prefix,
    );
    expect(seen.length).toBeGreaterThan(0);
    expect(new Set(seen.filter((look) => look !== 'gone')).size, seen.join('\n')).toBe(1);
    expect(seen.at(-1)).toBe('gone');
    // The next list starts with every row again.
    await page.fill(`#${prefix}field`, '');
    await openList(page, prefix);
    expect(await page.evaluate((prefix) => [...probe.at(`${prefix}popup`).querySelectorAll('[role="option"]')].filter((row) => row.checkVisibility()).length, prefix)).toBeGreaterThan(4);
  });

  describe.each(['textarea', 'input'])('a hint late on the line of a %s', (kind) => {
    /** The places of the hint, the caret's side of the field and the text in it, in pixels. */
    const places = (page: Page) =>
      page.evaluate((kind) => {
        const [hint, field] = [probe.at(`${kind}-hint`), probe.at(`${kind}-hinted`)];
        const [a, b] = [hint.getBoundingClientRect(), field.getBoundingClientRect()];
        const { visibility, direction } = getComputedStyle(hint);
        const before = direction === 'rtl' ? b.right - a.right : a.left - b.left;
        const after = direction === 'rtl' ? a.left - b.left : b.right - a.right;
        return { before, after, width: a.width, full: hint.scrollWidth, drawn: hint.checkVisibility() && visibility === 'visible' };
      }, kind);
    const write = async (page: Page, text: string) => {
      await page.focus(`#${kind}-hinted`);
      await page.keyboard.type(`${text}/rem`);
      await page.waitForFunction(() => [...document.querySelectorAll('[role="option"][data-highlighted]')].some((row) => row.checkVisibility()));
      await page.keyboard.press('Enter');
      await page.waitForFunction((kind) => probe.at(`${kind}-hint`).textContent!.includes('person'), kind);
      return page.evaluate((id) => probe.rest(() => Object.values(probe.box(id))), `${kind}-hint`);
    };

    it.each(['ltr', 'rtl'] as const)('ends at the edge of the field, after the text: %s', async (dir) => {
      const page = await open({ dir });
      await write(page, 'ok so ');
      const { before, after, width, full, drawn } = await places(page);
      expect(drawn).toBe(true);
      // After the text, and cut inside the field.
      expect(before).toBeGreaterThan(60);
      expect(after).toBeGreaterThanOrEqual(8);
      expect(width).toBeLessThan(full);
    });

    it('is not drawn over the text when there is no room', async () => {
      const page = await open();
      await write(page, 'well then, yes ');
      expect((await places(page)).drawn).toBe(false);
    });
  });

  it('marks and writes no row while the rows of the next text load', async () => {
    const page = await open();
    const row = () => [...document.querySelectorAll<HTMLElement>('#loading [role="option"], [role="option"]')].filter((row) => row.checkVisibility() && row.hasAttribute('data-highlighted')).map((row) => row.textContent!.trim()).join();
    await page.focus('#loading textarea');
    await page.keyboard.type('#');
    await page.waitForFunction(() => [...document.querySelectorAll('[role="option"][data-highlighted]')].some((row) => row.textContent?.includes('announcements') && row.checkVisibility()));
    await page.keyboard.type('sup');
    await page.keyboard.press('Enter');
    expect(await page.inputValue('#loading textarea')).toBe('#sup');
    expect(await page.evaluate(row)).toBe('');
    await page.waitForFunction(() => [...document.querySelectorAll('[role="option"][data-highlighted]')].some((row) => row.textContent?.includes('support') && row.checkVisibility()));
    await page.keyboard.press('Enter');
    expect(await page.inputValue('#loading textarea')).toBe('#support ');
  });

  it('shows a text while the first items load, and then the rows', async () => {
    const page = await open();
    await page.focus('#loading textarea');
    await page.keyboard.type('#');
    const texts = await page.evaluate(() =>
      probe.rest(() => [...document.querySelectorAll<HTMLElement>('[data-slot="trigger-menu-loading"], [data-slot="trigger-menu-empty"]')].filter((part) => part.checkVisibility()).map((part) => part.textContent)),
    );
    expect(texts.flat()).not.toContain('Nothing found');
    await page.waitForFunction(() => [...document.querySelectorAll('[role="option"]')].some((row) => row.textContent?.includes('announcements') && row.checkVisibility()));
    expect(await page.evaluate(() => document.querySelector('[data-slot="trigger-menu-loading"]')!.checkVisibility())).toBe(false);
    await page.keyboard.type('zz');
    await page.waitForFunction(() => document.querySelectorAll('[data-slot="trigger-menu-empty"]')[0] && [...document.querySelectorAll('[data-slot="trigger-menu-empty"]')].some((part) => part.textContent === 'Nothing found' && part.checkVisibility()));
  });
});
