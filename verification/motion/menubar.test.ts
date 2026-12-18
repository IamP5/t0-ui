// The two highlights of the menubar, in pixels: the one of the bar against the trigger of the open menu or
// the one that was reached, and the one of a menu against the focused row. Each is also compared with a
// menubar without highlights. jsdom has no layout and no cascade layers, so the specs of the component
// see a box of 0px and no computed background.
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
import { watch } from './hand';
import { buildPage, describeMotion, rowsOf } from './harness';
import type { App } from './pages/menubar';

declare const app: App;

const ROOT = resolve(import.meta.dirname, '../..');
const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () => buildPage('menubar', [`${TREE}/menubar/menubar.ts`]);

const CLEAR = 'rgba(0, 0, 0, 0)';
const BAR = ['file', 'selection', 'view'] as const;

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
/** Waits until the highlight of the bar rests behind this trigger. */
const behind = async (page: Page, trigger: string) => {
  await settled(page, 'fill');
  expect(await apart(page, 'fill', trigger), trigger).toBeLessThan(0.1);
  expect(await style(page, 'fill', 'opacity'), trigger).toBe('1');
};
const isOpen = (page: Page, id: string) => page.waitForFunction((id) => document.getElementById(id)?.getAttribute('aria-expanded') === 'true', id);
const isClosed = (page: Page) => page.waitForFunction(() => !document.querySelector('button[aria-expanded="true"]'));
const openFile = async (page: Page, prefix = '') => {
  await page.click(`#${prefix}file`);
  await settled(page, `${prefix}file-menu`);
};
const away = (page: Page) => page.mouse.move(850, 350);

// A highlight replaces the background of the part it is behind, so it has to be the same one.
it.each(STYLES)('gives the highlights the backgrounds its style gives a trigger and a focused row: %s', (name) => {
  const rules = createStyleMap(readFileSync(join(ROOT, styleCssPath(name)), 'utf8'));
  const fills = (rule: string, state: string) =>
    rules
      .get(rule)!
      .filter((token) => token.includes(`${state}:bg-`))
      .map((token) => token.replace(`${state}:`, ''))
      .sort();
  expect(fills('cn-menubar-trigger', 'hover')).toEqual([...rules.get('cn-menubar-highlight')!]);
  expect(fills('cn-menubar-trigger', 'aria-expanded')).toEqual([...rules.get('cn-menubar-highlight')!]);
  expect([...rules.get('cn-dropdown-menu-highlight')!].sort()).toEqual(fills('cn-menubar-item', 'focus'));
  for (const row of ['checkbox-item', 'radio-item', 'sub-trigger']) expect(fills(`cn-menubar-${row}`, 'focus'), row).toEqual(['bg-accent']);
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

describeMotion('menubar', source, ({ open }) => {
  it('fades in behind the first trigger the mouse reaches, glides to the next, and fades out when the mouse leaves', async () => {
    const page = await open({ speed: 6 });
    expect(await style(page, 'fill', 'visibility')).toBe('hidden');
    const first = await watch(page, () => probe.box('fill').x, () => page.hover('#file'));
    await behind(page, 'file');
    const box = await page.evaluate(() => probe.box('file'));
    expect(first.slice(1).every((x) => Math.abs(x - box.x) < 0.2)).toBe(true);

    const to = await page.evaluate(() => probe.box('view').x);
    const way = await watch(page, () => ({ x: probe.box('fill').x, opacity: getComputedStyle(probe.at('fill')).opacity }), () => page.hover('#view'));
    expect(way.filter(({ x }) => x > box.x + 2 && x < to - 2).length).toBeGreaterThan(2);
    expect(way.every(({ opacity }) => opacity === '1')).toBe(true);
    await behind(page, 'view');
    expect(await page.evaluate(() => getComputedStyle(probe.at('fill')).borderRadius)).toBe(await page.evaluate(() => getComputedStyle(probe.at('view')).borderRadius));

    await away(page);
    expect(await style(page, 'fill', 'opacity')).toBe('0');
  });

  it.each(['ltr', 'rtl'] as const)('follows the open menu, with the mouse and with the keys: %s', async (dir) => {
    const page = await open({ dir });
    const [next, back] = dir === 'ltr' ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
    await openFile(page);
    await behind(page, 'file');
    // On its way to a row the mouse leaves the bar.
    await page.hover('#redo');
    await behind(page, 'file');
    await page.hover('#selection');
    await isOpen(page, 'selection');
    await behind(page, 'selection');
    await page.keyboard.press(next!);
    await isOpen(page, 'view');
    await behind(page, 'view');
    await away(page);
    await page.keyboard.press(back!);
    await isOpen(page, 'selection');
    await behind(page, 'selection');
    await page.keyboard.press('Escape');
    await isClosed(page);
    await behind(page, 'selection');
  });

  it('glides from the trigger of one open menu to the next, and twice in a row', async () => {
    const page = await open({ speed: 6 });
    await openFile(page);
    await behind(page, 'file');
    await away(page);
    const [from, to] = await page.evaluate(() => [probe.box('file').x, probe.box('view').x] as const);
    const places = await watch(
      page,
      () => probe.box('fill').x,
      async () => {
        await page.keyboard.press('ArrowRight');
        // 150 ms at the speed of a user. A key that comes sooner than a third of the glide is held, and the fill jumps.
        await page.evaluate(() => probe.wait(900));
        await page.keyboard.press('ArrowRight');
      },
    );
    expect(places.filter((x) => x > from + 2 && x < to - 2).length).toBeGreaterThan(3);
    // It turns from the second trigger to the third on the way, and never goes back.
    // WebKit rounds a frame by a tenth of a pixel, which is no step back.
    expect(places.filter((x, at) => at > 0 && x < places[at - 1]! - 0.25)).toEqual([]);
    await behind(page, 'view');
  });

  it('is behind a trigger with keyboard focus, and not behind one that a mouse gave the focus back to', async () => {
    const page = await open();
    await page.focus('#file');
    await page.keyboard.press('ArrowRight');
    await behind(page, 'selection');
    await page.keyboard.press('Enter');
    await behind(page, 'selection');
    await page.keyboard.press('Escape');
    await behind(page, 'selection');
    // The mouse takes it along, and gives it back when it leaves the bar.
    await page.hover('#file');
    await behind(page, 'file');
    await away(page);
    await behind(page, 'selection');
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    expect(await style(page, 'fill', 'opacity')).toBe('0');

    await openFile(page);
    await page.click('#redo');
    await isClosed(page);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('file');
    expect(await style(page, 'fill', 'opacity')).toBe('0');
    await openFile(page);
    await page.mouse.click(850, 350);
    await isClosed(page);
    expect(await style(page, 'fill', 'opacity')).toBe('0');
    // Focus that the mouse moves elsewhere does not take the highlight from the trigger under the mouse.
    await page.hover('#view');
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await behind(page, 'view');
  });

  it('draws the one background of the bar, which looks like a bar without it', async () => {
    const page = await open();
    const bars: Buffer[][] = [[], []];
    for (const [at, prefix] of ['', 'plain-'].entries()) {
      for (const trigger of [...BAR, 'plugins']) {
        await page.hover(`#${prefix}${trigger}`);
        await settled(page, prefix ? `${prefix}${trigger}` : 'fill');
        if (!prefix) for (const id of BAR) expect(await style(page, id, 'backgroundColor')).toBe(CLEAR);
        bars[at]!.push(await page.locator(`#${prefix}bar`).screenshot());
      }
      await page.click(`#${prefix}view`);
      await settled(page, `${prefix}view-menu`);
      await away(page);
      await settled(page, prefix ? 'plain-view' : 'fill');
      bars[at]!.push(await page.locator(`#${prefix}bar`).screenshot());
      await page.keyboard.press('Escape');
      await isClosed(page);
      await away(page);
    }
    for (const [at, bar] of bars[0]!.entries()) expect(bar.equals(bars[1]![at]!), `picture ${at}`).toBe(true);
  });

  it('gives each trigger its own background back when the highlight goes', async () => {
    const page = await open();
    await page.evaluate(async () => {
      app.shown.set(false);
      await probe.drawn();
    });
    await page.hover('#file');
    const own = await style(page, 'file', 'backgroundColor');
    expect(own).not.toBe(CLEAR);
    await page.hover('#plain-file');
    expect(await style(page, 'plain-file', 'backgroundColor')).toBe(own);
    expect(await page.evaluate(() => document.querySelector('#bar [data-reached], #bar > [data-highlight-target], #bar[data-highlight]'))).toBe(null);
  });

  it.each(['reduced', 'none', 'system'] as const)('jumps from trigger to trigger: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    await openFile(page);
    await behind(page, 'file');
    const ends = await page.evaluate(() => [probe.box('file').x, probe.box('selection').x]);
    const places = await watch(page, () => probe.box('fill').x, () => page.keyboard.press('ArrowRight'));
    expect(places.every((x) => ends.some((end) => Math.abs(end - x) < 0.2))).toBe(true);
    await behind(page, 'selection');
  });

  // A spring that passes its target would draw the highlight over the edge of the bar.
  it('stays inside the bar at level expressive', async () => {
    const page = await open({ motion: 'expressive', speed: 6 });
    await page.hover('#view');
    await behind(page, 'view');
    const bar = await page.evaluate(() => probe.box('bar').x);
    const places = await watch(page, () => probe.box('fill').x, () => page.hover('#file'));
    expect(places.length).toBeGreaterThan(4);
    expect(Math.min(...places)).toBeGreaterThan(bar);
  });

  it('puts a highlight in a submenu behind its focused row, and keeps the ones of the menu and the bar', async () => {
    const page = await open();
    await openFile(page);
    await page.hover('#find');
    await page.keyboard.press('ArrowRight');
    await settled(page, 'sub');
    await page.keyboard.press('ArrowDown');
    await settled(page, 'sub-fill');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('replace');
    expect(await apart(page, 'sub-fill', 'replace')).toBeLessThan(0.1);
    expect(await apart(page, 'file-fill', 'find')).toBeLessThan(0.1);
    expect([await style(page, 'find', 'backgroundColor'), await style(page, 'file-fill', 'opacity')]).toEqual([CLEAR, '1']);
    await behind(page, 'file');
  });

  it('is as faint as a disabled row', async () => {
    const page = await open();
    await openFile(page);
    await page.hover('#redo');
    await page.keyboard.press('ArrowDown');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('paste');
    expect([await style(page, 'file-fill', 'opacity'), await style(page, 'paste', 'opacity')]).toEqual(['0.5', '0.5']);
  });

  // The rows of the second menu have no highlight, and the bar around them has one.
  it('fades the text of a row only in a menu with a highlight', async () => {
    const page = await open();
    const timing = (selector: string) => page.evaluate((selector) => getComputedStyle(document.querySelector(selector)!).transitionDuration, selector);
    expect([await timing('#all'), await timing('#all > span'), await timing('#plain-undo'), await timing('#plain-undo > span')]).toEqual(['0s', '0s', '0s', '0s']);
    expect([await timing('#undo'), await timing('#undo > span'), await timing('#file')]).toEqual(['0.15s', '0.15s', '0s']);
  });

  it.each(['mouse', 'keys'] as const)('glides to the next row through the places in between: %s', async (by) => {
    const page = await open({ speed: 6 });
    await openFile(page);
    await page.hover('#undo');
    await settled(page, 'file-fill');
    const [from, to] = await page.evaluate(() => [probe.box('undo').y, probe.box('delete').y] as const);
    const tops = await watch(page, () => probe.box('file-fill').y, () => (by === 'mouse' ? page.hover('#delete') : page.keyboard.press('End')));
    expect(tops.filter((top) => top > from + 2 && top < to - 2).length).toBeGreaterThan(2);
    expect(await apart(page, 'file-fill', 'delete')).toBeLessThan(0.1);
    expect(await page.evaluate(() => getComputedStyle(probe.at('file-fill')).borderRadius)).toBe(await page.evaluate(() => getComputedStyle(probe.at('delete')).borderRadius));
  });

  it.each(['light', 'dark'] as const)('looks like the focused row of a menu without a highlight: %s', async (scheme) => {
    const page = await open();
    await page.evaluate((dark) => document.documentElement.classList.toggle('dark', dark), scheme === 'dark');
    const looks: Record<string, Buffer[]> = { '': [], 'plain-': [] };
    for (const prefix of ['', 'plain-']) {
      await openFile(page, prefix);
      for (const row of ['redo', 'wrap', 'spaces', 'delete']) {
        await page.hover(`#${prefix}${row}`);
        await settled(page, prefix ? `${prefix}${row}` : 'file-fill');
        await settled(page, `${prefix}${row}`);
        if (!prefix) {
          expect(await style(page, row, 'backgroundColor')).toBe(CLEAR);
          expect(await style(page, 'file-fill', 'backgroundColor')).not.toBe(CLEAR);
        }
        looks[prefix]!.push(await rowsOf(page, `${prefix}file-menu`));
      }
      await page.keyboard.press('Escape');
      await page.waitForFunction((id) => !document.getElementById(id)?.checkVisibility(), `${prefix}file-menu`);
    }
    for (const [at, look] of looks['']!.entries()) expect(look.equals(looks['plain-']![at]!), `row ${at}`).toBe(true);
  });

  // A spring that passes its target would draw the highlight over the edge of the menu.
  it('stays inside the menu on the way to its last row at level expressive', async () => {
    const page = await open({ motion: 'expressive', speed: 6 });
    await openFile(page);
    await page.hover('#undo');
    await settled(page, 'file-fill');
    const over = await page.evaluate(async () => {
      const menu = probe.at('file-menu').getBoundingClientRect();
      const edges = probe.rest(() => probe.at('file-fill').getBoundingClientRect().bottom - menu.bottom);
      probe.at('delete').focus();
      return edges;
    });
    expect(over.length).toBeGreaterThan(4);
    expect(Math.max(...over)).toBeLessThan(0);
  });

  it.each(['reduced', 'none', 'system'] as const)('jumps from row to row: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    await openFile(page);
    await page.hover('#undo');
    await settled(page, 'file-fill');
    const { tops, ends } = await page.evaluate(async () => {
      const ends = [probe.box('undo').y, probe.box('delete').y];
      const tops = probe.rest(() => probe.box('file-fill').y);
      probe.at('delete').focus();
      return { tops: await tops, ends };
    });
    expect(tops.every((top) => ends.some((end) => Math.abs(end - top) < 0.2))).toBe(true);
    expect(await apart(page, 'file-fill', 'delete')).toBeLessThan(0.1);
  });

  // With a bold menu accent the text of a focused row is the color of the popup, or close to it.
  it('keeps the text of a row readable until the highlight is there', async () => {
    const page = await open({ speed: 6 });
    await page.addStyleTag({ content: ':root { --accent: rgb(20 20 20); --accent-foreground: rgb(255 255 255); --popover: rgb(255 255 255); --popover-foreground: rgb(0 0 0) }' });
    await openFile(page);
    await page.hover('#undo');
    await settled(page, 'file-fill');
    await settled(page, 'undo');
    const seen = await page.evaluate(async () => {
      const row = probe.box('redo');
      const inks = probe.rest(() => {
        const ink = Number(/\d+(\.\d+)?/.exec(getComputedStyle(probe.at('redo')).color)![0]);
        return { ink, covered: probe.box('file-fill').y + row.height / 2 > row.y };
      });
      probe.at('redo').focus();
      return inks;
    });
    const before = seen.filter(({ covered }) => !covered).map(({ ink }) => ink);
    expect(before.length).toBeGreaterThan(1);
    expect(Math.max(...before)).toBeLessThan(140);
    expect(seen.at(-1)).toEqual({ ink: 255, covered: true });
  });

  it('gives a destructive row its tint when it gets there', async () => {
    const page = await open({ speed: 4 });
    await openFile(page);
    await page.hover('#undo');
    await settled(page, 'file-fill');
    const frames = await page.evaluate(async () => {
      const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
      const [from, to] = [probe.box('undo').y, probe.box('delete').y];
      const seen = probe.rest(() => {
        canvas.clearRect(0, 0, 1, 1);
        canvas.fillStyle = getComputedStyle(probe.at('file-fill')).backgroundColor;
        canvas.fillRect(0, 0, 1, 1);
        return { way: (probe.box('file-fill').y - from) / (to - from), alpha: canvas.getImageData(0, 0, 1, 1).data[3]! / 255 };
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

  it('takes the color of a translucent menu, where each row drops the one the theme gives it', async () => {
    const page = await open();
    await page.addStyleTag({ content: translucentRules() });
    const fills: string[][] = [];
    for (const prefix of ['plain-', '']) {
      await openFile(page, prefix);
      const seen: string[] = [];
      for (const row of ['redo', 'delete', 'find']) {
        await page.hover(`#${prefix}${row}`);
        if (row === 'find') await page.waitForFunction((id) => document.getElementById(id)?.checkVisibility(), `${prefix}sub`);
        if (!prefix) expect(await style(page, row, 'backgroundColor'), row).toBe(CLEAR);
        seen.push(await style(page, prefix ? `${prefix}${row}` : 'file-fill', 'backgroundColor'));
      }
      fills.push(seen);
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
    }
    expect(fills[0]).toEqual(fills[1]);
    expect(new Set(fills[0]).size).toBe(1);
    // The blur of the popup is at -1 and comes first in it, so the highlight is drawn over the blur.
    expect(await page.evaluate(() => [getComputedStyle(probe.at('file-menu'), '::before').zIndex, getComputedStyle(probe.at('file-fill')).zIndex])).toEqual(['-1', '-1']);
  });
});
