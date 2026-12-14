// The highlight of the dropdown menu against the focused row, in pixels, and the rows of a menu with a
// highlight against those of a menu without one. jsdom has no layout and no cascade layers, so the
// specs of the component see a box of 0px and no computed background.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { Page } from '@playwright/test';
import postcss from 'postcss';
import { expect, it } from 'vitest';

import { MENU_TRANSLUCENT_CLASS, compileTheme, themeToCss } from '../../packages/theme/src/theme/compile';
import { DEFAULT_PRESET } from '../../packages/theme/src/theme/preset';
import { STYLES, createStyleMap, styleCssPath } from '../../scripts/styles';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/dropdown-menu';

declare const app: App;

const ROOT = resolve(import.meta.dirname, '../..');
const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () => buildPage('dropdown-menu', [`${TREE}/dropdown-menu/dropdown-menu.ts`, `${TREE}/button/button.ts`]);

const CLEAR = 'rgba(0, 0, 0, 0)';
const MOVES = ['transform', 'width', 'height'];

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
  page.evaluate(async (id) => void (await probe.rest(() => [...Object.values(probe.box(id)), getComputedStyle(probe.at(id)).opacity, getComputedStyle(probe.at(id)).backgroundColor])), id);
const style = (page: Page, id: string, property: 'backgroundColor' | 'color' | 'opacity' | 'visibility') =>
  page.evaluate(async ([id, property]) => (await probe.rest(() => getComputedStyle(probe.at(id!))[property as 'color'])).at(-1)!, [id, property]);
/** Opens a menu with the mouse, and waits until it no longer grows. */
const openMenu = async (page: Page, prefix = '') => {
  await page.click(`#${prefix}trigger`);
  await settled(page, `${prefix}menu`);
};

// The highlight replaces the background of the row, so it has to be the same one.
it.each(STYLES)('gives the highlight the background its style gives a focused row: %s', (name) => {
  const rules = createStyleMap(readFileSync(join(ROOT, styleCssPath(name)), 'utf8'));
  const fills = (rule: string) =>
    rules
      .get(rule)!
      .filter((token) => /(^|:)focus:bg-/.test(token))
      .map((token) => token.replace('focus:', ''))
      .sort();
  expect([...rules.get('cn-dropdown-menu-highlight')!].sort()).toEqual(fills('cn-dropdown-menu-item'));
  for (const row of ['checkbox-item', 'radio-item', 'sub-trigger']) expect(fills(`cn-dropdown-menu-${row}`), row).toEqual(['bg-accent']);
});

/** What the theme of an app with a translucent menu says about a menu. */
function translucentRules(): string {
  const dir = mkdtempSync(join(tmpdir(), 't0-menu-'));
  try {
    writeFileSync(join(dir, 'theme.css'), themeToCss(compileTheme({ ...DEFAULT_PRESET, menuColor: 'default-translucent' })));
    writeFileSync(join(dir, 'input.css'), `@import "${join(ROOT, 'node_modules/tailwindcss/index.css')}" source(none);\n@import "./theme.css";`);
    execFileSync('pnpm', ['exec', 'tailwindcss', '-i', join(dir, 'input.css'), '-o', join(dir, 'output.css')], { cwd: ROOT, stdio: 'pipe' });
    const rules: string[] = [];
    postcss.parse(readFileSync(join(dir, 'output.css'), 'utf8')).walkRules((rule) => {
      if (rule.selector.includes(MENU_TRANSLUCENT_CLASS)) rules.push(rule.toString());
    });
    return rules.join('\n');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describeMotion('dropdown menu', source, ({ open }) => {
  it('is hidden until a row has focus, then is behind that row without a glide', async () => {
    const page = await open();
    await openMenu(page);
    expect(await style(page, 'fill', 'visibility')).toBe('hidden');
    await page.evaluate(() => probe.transitions('fill'));
    await page.keyboard.press('ArrowDown');
    await settled(page, 'fill');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('undo');
    expect(await apart(page, 'fill', 'undo')).toBeLessThan(0.1);
    expect((await page.evaluate(() => probe.transitions('fill'))).filter((property) => MOVES.includes(property))).toEqual([]);
  });

  it.each([
    ['Enter', 'undo'],
    ['ArrowUp', 'delete'],
  ])('is behind the row that has focus when %s opens the menu', async (key, row) => {
    const page = await open();
    await page.focus('#trigger');
    await page.keyboard.press(key);
    await settled(page, 'menu');
    await settled(page, 'fill');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe(row);
    expect(await apart(page, 'fill', row)).toBeLessThan(0.1);
  });

  it.each(['mouse', 'keys'] as const)('glides to the next row through the places in between: %s', async (by) => {
    const page = await open({ speed: 3 });
    await openMenu(page);
    await page.hover('#undo');
    await settled(page, 'fill');
    const seen = page.evaluate(
      () =>
        new Promise<{ tops: number[]; from: number; to: number }>((done) => {
          const [from, to] = [probe.box('undo').y, probe.box('delete').y];
          probe.at('delete').addEventListener('focus', () => void probe.rest(() => probe.box('fill').y).then((tops) => done({ tops, from, to })), { once: true });
        }),
    );
    if (by === 'mouse') await page.hover('#delete');
    else await page.keyboard.press('End');
    const { tops, from, to } = await seen;
    expect(tops.filter((top) => top > from + 2 && top < to - 2).length).toBeGreaterThan(2);
    expect(await apart(page, 'fill', 'delete')).toBeLessThan(0.1);
    expect(await page.evaluate(() => getComputedStyle(probe.at('fill')).borderRadius)).toBe(await page.evaluate(() => getComputedStyle(probe.at('delete')).borderRadius));
  });

  it.each(['light', 'dark'] as const)('looks like the focused row of a menu without a highlight: %s', async (scheme) => {
    const page = await open();
    await page.evaluate((dark) => document.documentElement.classList.toggle('dark', dark), scheme === 'dark');
    const looks: Record<string, Buffer[]> = { '': [], 'plain-': [] };
    for (const prefix of ['', 'plain-']) {
      await openMenu(page, prefix);
      for (const row of ['redo', 'wrap', 'spaces', 'delete']) {
        await page.hover(`#${prefix}${row}`);
        await settled(page, prefix ? `${prefix}${row}` : 'fill');
        await settled(page, `${prefix}${row}`);
        if (!prefix) {
          expect(await style(page, row, 'backgroundColor')).toBe(CLEAR);
          expect(await style(page, 'fill', 'backgroundColor')).not.toBe(CLEAR);
        }
        looks[prefix]!.push(await page.locator(`#${prefix}menu`).screenshot());
      }
      await page.keyboard.press('Escape');
      await page.waitForFunction((id) => !document.getElementById(id)?.checkVisibility(), `${prefix}menu`);
    }
    for (const [at, look] of looks['']!.entries()) expect(look.equals(looks['plain-']![at]!), `row ${at}`).toBe(true);
  });

  it('is as faint as a disabled row, and draws the tint of a destructive one', async () => {
    const page = await open();
    await openMenu(page, 'plain-');
    await page.hover('#plain-delete');
    const tint = await style(page, 'plain-delete', 'backgroundColor');
    await page.keyboard.press('Escape');
    await openMenu(page);
    await page.hover('#redo');
    await page.keyboard.press('ArrowDown');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('paste');
    expect([await style(page, 'fill', 'opacity'), await style(page, 'paste', 'opacity')]).toEqual(['0.5', '0.5']);
    await page.keyboard.press('End');
    expect(await style(page, 'fill', 'opacity')).toBe('1');
    expect(await style(page, 'fill', 'backgroundColor')).toBe(tint);
  });

  // A spring that passes its target would draw the highlight over the edge of the menu.
  it('stays inside the menu on the way to its last row at level expressive', async () => {
    const page = await open({ motion: 'expressive', speed: 3 });
    await openMenu(page);
    await page.hover('#undo');
    await settled(page, 'fill');
    const over = await page.evaluate(async () => {
      const menu = probe.at('menu').getBoundingClientRect();
      const edges = probe.rest(() => probe.at('fill').getBoundingClientRect().bottom - menu.bottom);
      probe.at('delete').focus();
      return edges;
    });
    expect(over.length).toBeGreaterThan(4);
    expect(Math.max(...over)).toBeLessThan(0);
  });

  it('fades out when the mouse leaves the menu', async () => {
    const page = await open();
    await openMenu(page);
    await page.hover('#redo');
    expect(await style(page, 'fill', 'opacity')).toBe('1');
    await page.mouse.move(850, 650);
    expect(await style(page, 'fill', 'opacity')).toBe('0');
  });

  it.each(['ltr', 'rtl'] as const)('stays behind the row of an open submenu, which has a highlight of its own: %s', async (dir) => {
    const page = await open({ dir });
    await openMenu(page);
    await page.hover('#undo');
    for (let presses = 0; presses < 6; presses++) await page.keyboard.press('ArrowDown');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('find');
    await page.keyboard.press(dir === 'ltr' ? 'ArrowRight' : 'ArrowLeft');
    await settled(page, 'sub');
    await settled(page, 'fill');
    await page.keyboard.press('ArrowDown');
    await settled(page, 'sub-fill');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('replace');
    expect(await apart(page, 'sub-fill', 'replace')).toBeLessThan(0.1);
    expect(await apart(page, 'fill', 'find')).toBeLessThan(0.1);
    expect([await style(page, 'find', 'backgroundColor'), await style(page, 'fill', 'opacity')]).toEqual([CLEAR, '1']);
    await page.keyboard.press('Escape');
    await page.keyboard.press('ArrowDown');
    await settled(page, 'fill');
    expect(await apart(page, 'fill', 'delete')).toBeLessThan(0.1);
  });

  it('is behind the focused row after the menu scrolled to it', async () => {
    const page = await open();
    await page.evaluate(async () => {
      app.short.set(true);
      await probe.drawn();
    });
    await openMenu(page);
    await page.hover('#undo');
    await page.keyboard.press('End');
    await settled(page, 'fill');
    expect(await page.evaluate(() => probe.at('menu').scrollTop)).toBeGreaterThan(20);
    expect(await apart(page, 'fill', 'delete')).toBeLessThan(0.1);
  });

  it.each(['reduced', 'none', 'system'] as const)('jumps from row to row: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    await openMenu(page);
    await page.hover('#undo');
    await settled(page, 'fill');
    const { tops, ends } = await page.evaluate(async () => {
      const ends = [probe.box('undo').y, probe.box('delete').y];
      const tops = probe.rest(() => probe.box('fill').y);
      probe.at('delete').focus();
      return { tops: await tops, ends };
    });
    expect(tops.every((top) => ends.some((end) => Math.abs(end - top) < 0.2))).toBe(true);
    expect(await apart(page, 'fill', 'delete')).toBeLessThan(0.1);
  });

  // The docs page gives these two variables for another color.
  it('takes the accent color of its menu, and the rows their text color', async () => {
    const page = await open();
    const [fill, ink] = await page.evaluate(() =>
      ['var(--primary)', 'var(--primary-foreground)'].map((color) => {
        const swatch = document.body.appendChild(document.createElement('i'));
        swatch.style.backgroundColor = color;
        return getComputedStyle(swatch).backgroundColor;
      }),
    );
    await openMenu(page, 'brand-');
    for (const row of ['one', 'two', 'sub']) {
      await page.hover(`#brand-${row}`);
      expect(await style(page, 'brand-fill', 'backgroundColor')).toBe(fill);
      expect(await style(page, `brand-${row}`, 'color'), row).toBe(ink);
      expect(await style(page, `brand-${row}`, 'backgroundColor')).toBe(CLEAR);
      const inner = await page.evaluate((id) => [...probe.at(id).querySelectorAll('*')].map((element) => getComputedStyle(element).color), `brand-${row}`);
      expect(inner.every((color) => color === ink), `${row}: ${inner.join(' ')}`).toBe(true);
    }
  });

  // With a bold menu accent the text of a focused row is the color of the popup, or close to it.
  it('keeps the text of a row readable until the highlight is there', async () => {
    const page = await open({ speed: 3 });
    await page.addStyleTag({ content: ':root { --accent: rgb(20 20 20); --accent-foreground: rgb(255 255 255); --popover: rgb(255 255 255); --popover-foreground: rgb(0 0 0) }' });
    await openMenu(page);
    await page.hover('#undo');
    await settled(page, 'fill');
    await settled(page, 'undo');
    const seen = await page.evaluate(async () => {
      const row = probe.box('redo');
      const inks = probe.rest(() => {
        const ink = Number(/\d+(\.\d+)?/.exec(getComputedStyle(probe.at('redo')).color)![0]);
        return { ink, covered: probe.box('fill').y + row.height / 2 > row.y };
      });
      probe.at('redo').focus();
      return inks;
    });
    const before = seen.filter(({ covered }) => !covered).map(({ ink }) => ink);
    expect(before.length).toBeGreaterThan(1);
    expect(Math.max(...before)).toBeLessThan(140);
    expect(seen.at(-1)).toEqual({ ink: 255, covered: true });
  });

  it('fades the icon and the shortcut of a row with its text', async () => {
    const page = await open({ speed: 4 });
    await openMenu(page, 'brand-');
    const watch = (to: string) =>
      page.evaluate(async (to) => {
        const color = (element: Element) => getComputedStyle(element).color;
        const [row, shortcut] = [probe.at('brand-one'), document.querySelector('#brand-one [data-slot="menu-shortcut"]')!];
        const [two, check] = [probe.at('brand-two'), document.querySelector('#brand-two svg')!];
        const frames = probe.rest(() => ({ row: color(row), shortcut: color(shortcut), two: color(two), check: color(check) }));
        probe.at(to).focus();
        return frames;
      }, to);
    for (const frames of [await watch('brand-one'), await watch('brand-two'), await watch('brand-one')]) {
      for (const { two, check } of frames) expect(check).toBe(two);
      const ends = [frames[0]!.shortcut, frames.at(-1)!.shortcut];
      if (ends[0] === ends[1]) continue;
      expect(frames.filter(({ shortcut }) => !ends.includes(shortcut)).length).toBeGreaterThan(3);
    }
  });

  it('gives a destructive row its tint when it gets there', async () => {
    const page = await open({ speed: 4 });
    await openMenu(page);
    await page.hover('#undo');
    await settled(page, 'fill');
    const frames = await page.evaluate(async () => {
      const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
      const [from, to] = [probe.box('undo').y, probe.box('delete').y];
      const seen = probe.rest(() => {
        canvas.clearRect(0, 0, 1, 1);
        canvas.fillStyle = getComputedStyle(probe.at('fill')).backgroundColor;
        canvas.fillRect(0, 0, 1, 1);
        return { way: (probe.box('fill').y - from) / (to - from), alpha: canvas.getImageData(0, 0, 1, 1).data[3]! / 255 };
      });
      probe.at('delete').focus();
      return seen;
    });
    // The accent is opaque and the tint is at 10%.
    const start = frames.filter(({ way }) => way < 0.4);
    expect(start.length).toBeGreaterThan(2);
    for (const { alpha } of start) expect(alpha).toBeGreaterThan(0.5);
    expect(frames.at(-1)!.alpha).toBeLessThan(0.2);
  });

  // The color of a row without a highlight changes at once, as its background does.
  it('changes nothing in a menu without a highlight that is inside another highlight', async () => {
    const page = await open();
    await page.evaluate(() => document.body.setAttribute('data-highlight', ''));
    const timing = (id: string) => page.evaluate((id) => getComputedStyle(probe.at(id)).transitionDuration, id);
    expect([await timing('plain-undo'), await timing('brand-four'), await timing('undo')]).toEqual(['0s', '0s', '0.2s']);
  });

  it('takes the color of a translucent menu, where each row drops the one the theme gives it', async () => {
    const page = await open();
    await page.addStyleTag({ content: translucentRules() });
    const fills: string[][] = [];
    for (const prefix of ['plain-', '']) {
      await openMenu(page, prefix);
      const seen: string[] = [];
      for (const row of ['redo', 'delete', 'find']) {
        await page.hover(`#${prefix}${row}`);
        if (row === 'find') await page.waitForFunction((id) => document.getElementById(id)?.checkVisibility(), `${prefix}sub`);
        if (!prefix) expect(await style(page, row, 'backgroundColor'), row).toBe(CLEAR);
        seen.push(await style(page, prefix ? `${prefix}${row}` : 'fill', 'backgroundColor'));
      }
      fills.push(seen);
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
    }
    expect(fills[0]).toEqual(fills[1]);
    expect(new Set(fills[0]).size).toBe(1);
    // The blur of the popup is at -1 and comes first in it, so the highlight is drawn over the blur.
    expect(await page.evaluate(() => [getComputedStyle(probe.at('menu'), '::before').zIndex, getComputedStyle(probe.at('fill')).zIndex])).toEqual(['-1', '-1']);
  });

  /** The properties that moved on the check of a row. ui-sdk first sets it to its start, which counts as a transition too. */
  const moved = (page: Page, row: string) =>
    page.evaluate(async (row) => {
      const check = probe.at(row).querySelector('svg')!;
      check.id = `${row}-check`;
      await probe.wait(50);
      await probe.rest(() => [getComputedStyle(check).clipPath, getComputedStyle(check).opacity]);
      return [...new Set(probe.transitions(check.id))];
    }, row);

  it.each([
    ['wrap', 'default', ['clip-path']],
    ['tabs', 'default', ['clip-path']],
    ['wrap', 'reduced', ['opacity']],
    ['wrap', 'none', []],
  ] as const)('draws in the check of %s when it is set, at level %s', async (row, motion, properties) => {
    const page = await open({ motion });
    await openMenu(page);
    await page.click(`#${row}`);
    expect(await page.locator(`#${row}`).getAttribute('aria-checked')).toBe('true');
    expect(await moved(page, row)).toEqual(properties);
    expect(await page.evaluate((row) => getComputedStyle(probe.at(`${row}-check`)).clipPath, row)).toMatch(/^inset\(0(px|%)?( 0(px|%)?)*\)$/);
  });

  it('starts a check that is set with none of it drawn', async () => {
    const page = await open({ speed: 3 });
    await openMenu(page);
    const hidden = await page.evaluate(async () => {
      const row = probe.at('wrap');
      const frames = probe.rest(() => {
        const check = row.querySelector('svg');
        return check ? Number(/ ([\d.]+)%/.exec(getComputedStyle(check).clipPath)?.[1] ?? 0) : 100;
      });
      row.click();
      return frames;
    });
    expect(hidden.filter((part) => part > 5 && part < 95).length).toBeGreaterThan(2);
    expect([...hidden].sort((a, b) => b - a)).toEqual(hidden);
    expect(hidden.at(-1)).toBe(0);
  });

  it('does not draw in a check that was set before the menu opened', async () => {
    const page = await open();
    await openMenu(page);
    expect(await moved(page, 'spaces')).toEqual([]);
  });

  // `*t0PopupLazy` makes the rows on the first open, so their checks are new to ui-sdk then. They were set before.
  it.each(['default', 'reduced'] as const)('does not draw in the check of a lazy menu either, and draws the one that is set next: %s', async (motion) => {
    const page = await open({ motion });
    const first = await page.evaluate(async () => {
      const frames = probe.rest(() => {
        const check = document.querySelector('#ruler svg');
        return check && `${getComputedStyle(check).clipPath} ${getComputedStyle(check).opacity}`;
      });
      probe.at('lazy-trigger').click();
      return (await frames).filter(Boolean);
    });
    expect(first.length).toBeGreaterThan(0);
    for (const frame of first) expect(frame).toMatch(/^(none|inset\(0(px|%)?( 0(px|%)?)*\)) 1$/);
    await page.click('#grid');
    expect(await moved(page, 'grid')).toEqual([motion === 'default' ? 'clip-path' : 'opacity']);
  });

  // The popup grows out of the corner at its trigger, and on its way out it moves half as far as on its way in.
  it('opens and closes as a menu without a highlight does', async () => {
    const page = await open();
    const looks = [];
    for (const prefix of ['', 'plain-']) {
      await openMenu(page, prefix);
      looks.push(
        await page.evaluate((id) => {
          const menu = probe.at(id);
          menu.style.transition = 'none';
          const at = (state: string) => {
            menu.setAttribute(state, '');
            const { translate, scale, transform } = getComputedStyle(menu);
            menu.removeAttribute(state);
            return { y: translate === 'none' ? new DOMMatrix(transform).f : Number(translate.split(' ')[1]?.replace('px', '') ?? 0), scale, transform };
          };
          const look = { origin: getComputedStyle(menu).transformOrigin, enter: at('data-starting-style'), leave: at('data-ending-style') };
          menu.style.transition = '';
          return look;
        }, `${prefix}menu`),
      );
      await page.keyboard.press('Escape');
      await page.waitForFunction((id) => !document.getElementById(id)?.checkVisibility(), `${prefix}menu`);
    }
    const [own, plain] = looks;
    expect(own).toEqual(plain);
    expect(Math.abs(own!.enter.y)).toBeGreaterThan(0);
    expect(own!.leave.y / own!.enter.y).toBeCloseTo(0.5, 2);
    expect(own!.origin).toMatch(/^0px /);
  });
});
