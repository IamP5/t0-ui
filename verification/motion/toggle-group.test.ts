// The indicator of the toggle group against the pressed toggle, in pixels, and the toggles of a group
// with an indicator against those of a group without one. jsdom has no layout, so the specs of the
// component see a box of 0px and no computed corner.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { STYLES, createStyleMap, styleCssPath } from '../../scripts/styles';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/toggle-group';

declare const app: App;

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
  page.evaluate((id) => probe.rest(() => [...Object.values(probe.box(id)), getComputedStyle(probe.at(id)).borderRadius]), id);
const background = (page: Page, id: string) =>
  page.evaluate(async (id) => (await probe.rest(() => getComputedStyle(probe.at(id)).backgroundColor)).at(-1)!, id);

const CLEAR = 'rgba(0, 0, 0, 0)';
const MOVES = ['transform', 'width', 'height'];
const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () => buildPage('toggle-group', [`${TREE}/toggle-group/toggle-group.ts`, `${TREE}/toggle/toggle.ts`]);

// The browser draws nova. The corners differ per style, so each style file is held to itself here.
it.each(STYLES)('gives the first toggle beside an indicator the corners its style gives a first toggle: %s', (style) => {
  const rules = createStyleMap(readFileSync(join(resolve(import.meta.dirname, '../..'), styleCssPath(style)), 'utf8'));
  const corners = (name: string, variant: RegExp) =>
    rules
      .get(name)!
      .filter((token) => variant.test(token) && !token.endsWith(':rounded-none'))
      .map((token) => `${/orientation=(\w+)/.exec(token)![1]} ${token.slice(token.lastIndexOf(':') + 1)}`)
      .sort();
  const first = corners('cn-toggle-group-item', /:first:rounded-/);
  expect(first).toHaveLength(style === 'lyra' || style === 'sera' ? 0 : 2);
  expect(corners('cn-toggle-group-indicator', /:first-child\+/)).toEqual(first);
});

describeMotion('toggle group', source, ({ open }) => {
  it('is behind the pressed toggle at load, did not glide there, and draws its background', async () => {
    const page = await open();
    await page.evaluate(() => probe.wait(300));
    expect(await apart(page, 'fill', 'day')).toBeLessThan(0.1);
    const moved = (await page.evaluate(() => probe.transitions('fill'))).filter((property) => MOVES.includes(property));
    expect(moved).toEqual([]);
    expect(await background(page, 'day')).toBe(CLEAR);
    expect(await background(page, 'fill')).not.toBe(CLEAR);
    expect(await background(page, 'fill')).toBe(await background(page, 'plain-row-a'));
  });

  it.each(['ltr', 'rtl'] as const)('glides to the toggle that Space presses, and takes its width: %s', async (dir) => {
    const page = await open({ dir, speed: 3 });
    await page.focus('#before');
    await page.keyboard.press('Tab');
    await page.keyboard.press(dir === 'ltr' ? 'ArrowRight' : 'ArrowLeft');
    // The arrow moves the focus and presses nothing.
    expect(await page.evaluate(() => [app.range()[0], document.activeElement?.id])).toEqual(['day', 'week']);
    expect(await apart(page, 'fill', 'day')).toBeLessThan(0.1);
    const { from, to } = await page.evaluate(() => ({ from: probe.box('fill').x, to: probe.box('week').x }));
    await page.keyboard.press('Space');
    await settled(page, 'fill');
    expect(await page.evaluate(() => app.range())).toEqual(['week']);
    expect(Math.sign(to - from)).toBe(dir === 'ltr' ? 1 : -1);
    expect(await apart(page, 'fill', 'week')).toBeLessThan(0.1);
    expect(await page.evaluate(() => probe.transitions('fill'))).toEqual(expect.arrayContaining(['transform', 'width']));
  });

  it('passes through the places between two toggles', async () => {
    const page = await open({ speed: 3 });
    const { lefts, from, to } = await page.evaluate(async () => {
      const left = () => probe.box('fill').x;
      const [from, to] = [left(), probe.box('month').x];
      probe.at('month').click();
      return { lefts: await probe.rest(left), from, to };
    });
    expect(lefts.filter((left) => left > from + 2 && left < to - 2).length).toBeGreaterThan(2);
  });

  // `motion-press` would scale the toggle as the mouse is released, which is when it is measured.
  it('is on the whole toggle after a press of the mouse', async () => {
    const page = await open();
    const width = await page.evaluate(() => probe.box('week').width);
    await page.hover('#week');
    await page.mouse.down();
    await page.evaluate(() => probe.wait(150));
    expect(await page.evaluate(() => probe.box('week').width)).toBe(width);
    await page.mouse.up();
    await settled(page, 'fill');
    expect(await apart(page, 'fill', 'week')).toBeLessThan(0.1);
  });

  // The toggle has its fill under the mouse before the press. Cleared at the press, it would be empty
  // until the indicator arrives.
  it.each(['light', 'dark'] as const)('keeps the fill of the toggle under the mouse through a press, and drops it when the mouse leaves: %s', async (scheme) => {
    const page = await open({ speed: 3 });
    await page.evaluate((dark) => document.documentElement.classList.toggle('dark', dark), scheme === 'dark');
    await page.hover('#month');
    const filled = await background(page, 'month');
    const seen = page.evaluate(() => {
      const fill = () => getComputedStyle(probe.at('month')).backgroundColor;
      return new Promise<string[]>((done) => probe.at('month').addEventListener('click', () => void probe.rest(() => [probe.box('fill').x, fill()] as const).then((all) => done(all.map(([, color]) => color))), { once: true }));
    });
    await page.click('#month');
    const colors = await seen;
    expect(colors.length).toBeGreaterThan(3);
    expect(filled).not.toBe(CLEAR);
    expect(new Set(colors)).toEqual(new Set([filled]));
    expect(await background(page, 'fill')).toBe(filled);
    await page.mouse.move(0, 0);
    expect(await background(page, 'month')).toBe(CLEAR);
  });

  it('takes another color as the docs page says: the fill on the indicator, the text on the toggle', async () => {
    const page = await open();
    const look = () =>
      page.evaluate(async () => {
        const read = () => [getComputedStyle(probe.at('ink-b')).backgroundColor, getComputedStyle(probe.at('ink-b')).color, getComputedStyle(probe.at('ink')).backgroundColor];
        const { backgroundColor, color } = getComputedStyle(probe.at('primary'));
        return { is: (await probe.rest(read)).at(-1)!, wanted: ['rgba(0, 0, 0, 0)', color, backgroundColor] };
      });
    await page.click('#ink-b');
    const hovered = await look();
    expect(hovered.is).toEqual(hovered.wanted);
    await page.mouse.move(0, 0);
    expect((await look()).is).toEqual(hovered.wanted);
  });

  // A spring that passes its target would draw the fill outside the border of the last toggle.
  it.each(['default', 'expressive'] as const)('stays inside a joined group on the way to its last toggle: %s', async (motion) => {
    const page = await open({ motion, speed: 3 });
    const seen = await page.evaluate(async () => {
      const group = probe.at('row').parentElement!.getBoundingClientRect();
      const edges = probe.rest(() => probe.at('row').getBoundingClientRect().right - group.right);
      probe.at('row-c').click();
      return edges;
    });
    expect(seen.length).toBeGreaterThan(4);
    expect(Math.max(...seen)).toBeLessThan(0.1);
  });

  it('changes its corners with the effects timing, and at once at level none', async () => {
    const moved = async (page: Page) => {
      await page.evaluate(() => probe.transitions('row'));
      await page.click('#row-c');
      await settled(page, 'row');
      return (await page.evaluate(() => probe.transitions('row'))).filter((property) => property.endsWith('-radius'));
    };
    expect((await moved(await open())).length).toBeGreaterThan(0);
    expect(await moved(await open({ motion: 'none' }))).toEqual([]);
  });

  it('fades out when the pressed toggle is pressed again, and in at the next one without a glide', async () => {
    const page = await open();
    const opacity = () => page.evaluate(async () => Number((await probe.rest(() => getComputedStyle(probe.at('fill')).opacity)).at(-1)));
    await page.click('#day');
    expect(await page.evaluate(() => app.range())).toEqual([]);
    expect(await opacity()).toBe(0);
    const lefts = await page.evaluate(async () => {
      probe.at('month').click();
      await Promise.resolve();
      return probe.rest(() => probe.box('fill').x);
    });
    expect(await opacity()).toBe(1);
    expect(lefts.slice(1).every((left) => left === lefts.at(-1))).toBe(true);
    expect(await apart(page, 'fill', 'month')).toBeLessThan(0.1);
  });

  it('is gone with `multiple`, where each pressed toggle draws its own background', async () => {
    const page = await open();
    await page.evaluate(async () => {
      app.multiple.set(true);
      app.range.set(['day', 'month']);
      await probe.drawn();
    });
    expect(await page.evaluate(() => getComputedStyle(probe.at('fill')).visibility)).toBe('hidden');
    const pressed = await background(page, 'plain-row-a');
    expect([await background(page, 'day'), await background(page, 'week'), await background(page, 'month')]).toEqual([pressed, CLEAR, pressed]);
  });

  it.each(['row', 'bare-row', 'column'])('leaves the corners and the borders of a joined group as they are: %s', async (id) => {
    const page = await open();
    const looks = await page.evaluate(
      (id) =>
        ['', 'plain-'].map((prefix) =>
          ['a', 'b', 'c'].map((value) => {
            const { borderRadius, borderWidth } = getComputedStyle(probe.at(`${prefix}${id}-${value}`));
            const { width, height } = probe.box(`${prefix}${id}-${value}`);
            return { borderRadius, borderWidth, width, height };
          }),
        ),
      id,
    );
    expect(looks[0]).toEqual(looks[1]);
    expect(new Set(looks[1]!.map((look) => look.borderRadius)).size).toBe(3);
  });

  it.each(['row', 'column'])('takes the corners of the toggle it is on in a joined group: %s', async (id) => {
    const page = await open();
    for (const value of ['a', 'c', 'b']) {
      if (value !== 'a') await page.click(`#${id}-${value}`);
      await settled(page, id);
      expect(await apart(page, id, `${id}-${value}`)).toBeLessThan(0.1);
      const corners = await page.evaluate(([one, other]) => [one!, other!].map((each) => getComputedStyle(probe.at(each)).borderRadius), [id, `${id}-${value}`]);
      expect(corners[0]).toBe(corners[1]);
    }
  });

  it('is as faint as the toggle it is on when the group is disabled', async () => {
    const page = await open();
    const opacity = (id: string) => page.evaluate(async (id) => (await probe.rest(() => getComputedStyle(probe.at(id)).opacity)).at(-1), id);
    expect([await opacity('off'), await opacity('off-a')]).toEqual(['0.5', '0.5']);
  });

  it.each(['reduced', 'none', 'system'] as const)('jumps to the toggle pressed next: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const ends = [probe.box('day').x, probe.box('month').x];
      probe.at('month').click();
      return { lefts: await probe.rest(() => probe.box('fill').x), ends };
    });
    expect(seen.lefts.every((left) => seen.ends.some((end) => Math.abs(end - left) < 0.2))).toBe(true);
    expect(await apart(page, 'fill', 'month')).toBeLessThan(0.1);
  });

  it('follows a new size of the pressed toggle at once, also after a glide', async () => {
    const page = await open();
    await page.click('#week');
    await settled(page, 'fill');
    const moved = await page.evaluate(async () => {
      probe.transitions('fill');
      app.pad.set(40);
      await probe.drawn();
      return probe.transitions('fill');
    });
    expect(moved.filter((property) => MOVES.includes(property))).toEqual([]);
    expect(await apart(page, 'fill', 'week')).toBeLessThan(0.1);
  });
});
