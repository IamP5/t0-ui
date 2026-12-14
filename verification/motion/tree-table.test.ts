// The tree table in a real browser: the rows inside a row unfold and fold away with what is below
// them following, a row that closes while it opens turns around, and the chevron turns. The touch,
// the double press and the selected text are here because jsdom has no layout and no real pointer.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/tree-table';

declare const app: App;

const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const SOURCES = ['tree-table/tree-table.ts', 'table/table.ts'].map((file) => `${TREE}/${file}`);
// 20px of text with 8px above and below it.
const ROW = 36;

const rows = (tab: Page) => tab.evaluate(() => [...document.querySelectorAll('tr')].map((row) => (row.inert ? `(${row.id})` : row.id)).join(' '));

/** Sets the open rows, and reads every frame until nothing moves. */
const change = (tab: Page, expanded: string[], row: string) =>
  tab.evaluate(
    async ([expanded, row]) => {
      app.expanded.set(expanded);
      await probe.drawn();
      return probe.rest(() => {
        const element = document.getElementById(row);
        return {
          height: element?.getBoundingClientRect().height ?? 0,
          opacity: element ? Number(getComputedStyle(element).opacity) : 0,
          below: probe.box('below').y,
        };
      });
    },
    [expanded, row] as const,
  );
/** The angle of a chevron, in degrees. */
const angle = (tab: Page, row: string) =>
  tab.evaluate((row) => {
    const { rotate } = getComputedStyle(probe.at(`toggle-${row}`));
    return rotate === 'none' ? 0 : parseFloat(rotate);
  }, row);
const sorted = (numbers: readonly number[]) => [...numbers].sort((a, b) => a - b);

describeMotion('tree-table', () => buildPage('tree-table', SOURCES), ({ open }) => {
  it('opens with its rows in place', async () => {
    const tab = await open({ speed: 6 });
    expect(await rows(tab)).toBe('src docs guide');
    expect(await tab.evaluate(() => [probe.box('guide').height, getComputedStyle(probe.at('guide')).opacity, document.getAnimations().length])).toEqual([ROW, '1', 0]);
  });

  it('unfolds the rows inside a row, and pushes down what is below them without a jump', async () => {
    const tab = await open({ speed: 4 });
    const below = await tab.evaluate(() => probe.box('below').y);
    const frames = await change(tab, ['docs', 'src'], 'app');
    expect(frames[0]!.height).toBeLessThan(ROW / 2);
    expect(frames[0]!.opacity).toBeLessThan(0.5);
    expect(frames.at(-1)).toEqual({ height: ROW, opacity: 1, below: below + 2 * ROW });
    const heights = frames.map((frame) => frame.height);
    expect(heights).toEqual(sorted(heights));
    expect(heights.filter((height) => height > 0 && height < ROW).length).toBeGreaterThan(3);
    // What is below goes along with the two rows in every frame.
    for (const frame of frames) expect(Math.abs(frame.below - below - 2 * frame.height)).toBeLessThan(1.5);
  });

  it('folds them away to nothing, and takes them off the page after that', async () => {
    const tab = await open({ speed: 4 });
    const closed = await tab.evaluate(() => probe.box('below').y);
    await change(tab, ['docs', 'src'], 'app');
    const frames = await change(tab, ['docs'], 'app');
    expect(frames.filter((frame) => frame.height > 0 && frame.height < ROW).length).toBeGreaterThan(3);
    expect(await rows(tab)).toBe('src docs guide');
    const below = frames.map((frame) => frame.below);
    expect(below).toEqual(sorted(below).reverse());
    expect(below.at(-1)).toBe(closed);
    // The rows were as good as closed when they went: nothing jumped.
    const steps = below.slice(1).map((y, index) => below[index]! - y);
    expect(steps.at(-1)).toBeLessThan(8);
  });

  it('keeps the text of a row in the middle of it on the way, so no row is an empty strip', async () => {
    const tab = await open({ speed: 4 });
    const middles = await tab.evaluate(async () => {
      const middle = (id: string) => probe.box(id).y + probe.box(id).height / 2;
      const read = () => (document.getElementById('app') ? middle('text-app') - middle('app') : 0);
      app.expanded.set(['docs', 'src']);
      await probe.drawn();
      const opened = await probe.rest(() => [probe.box('app').height, read()]);
      app.expanded.set(['docs']);
      await probe.drawn();
      return [...opened, ...(await probe.rest(() => [document.getElementById('app')?.offsetHeight ?? 0, read()]))];
    });
    expect(middles.filter(([height]) => height! > 4 && height! < ROW - 4).length).toBeGreaterThan(4);
    for (const [height, off] of middles) expect(Math.abs(off!), `at ${height}px`).toBeLessThan(3);
  });

  it('turns around from where it is when the row closes while it opens', async () => {
    const tab = await open({ speed: 8 });
    const heights = await tab.evaluate(async (full) => {
      const height = () => document.getElementById('app')?.getBoundingClientRect().height ?? 0;
      app.expanded.set(['docs', 'src']);
      while (height() < full / 3) await probe.drawn();
      const before = height();
      app.expanded.set(['docs']);
      await probe.drawn();
      return [before, ...(await probe.rest(height))];
    }, ROW);
    expect(heights[0]).toBeLessThan(ROW);
    expect(Math.max(...heights.slice(1))).toBeLessThan(heights[0]! + 6);
    expect(heights.at(-1)).toBe(0);
    expect(await rows(tab)).toBe('src docs guide');
  });

  it('ends where the last key says when a row is opened and closed again and again', async () => {
    const tab = await open({ speed: 2 });
    await tab.evaluate(() => probe.at('src').focus());
    for (const key of ['ArrowRight', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight']) {
      await tab.keyboard.press(key);
      await tab.evaluate(() => probe.wait(100));
    }
    await tab.evaluate(() => probe.rest(() => probe.box('below').y));
    expect(await rows(tab)).toBe('src app lib docs guide');
    expect(await tab.evaluate(() => ['app', 'lib'].map((row) => [probe.box(row).height, getComputedStyle(probe.at(row)).opacity]))).toEqual([[ROW, '1'], [ROW, '1']]);
  });

  it('turns the chevron with the row, and the other way around in right-to-left text', async () => {
    for (const [dir, closed, opened] of [['ltr', 0, 90], ['rtl', 180, 90]] as const) {
      const tab = await open({ speed: 4, dir });
      expect(await angle(tab, 'src')).toBe(closed);
      await tab.click('#toggle-src');
      await tab.waitForFunction(
        ([low, high]) => {
          const now = parseFloat(getComputedStyle(probe.at('toggle-src')).rotate);
          return now > low && now < high;
        },
        [Math.min(closed, opened), Math.max(closed, opened)] as const,
        { polling: 'raf' },
      );
      await tab.evaluate(() => probe.rest(() => 0));
      expect(await angle(tab, 'src')).toBe(opened);
      const [parent, child] = await tab.evaluate(() => [probe.box('text-src'), probe.box('text-app')]);
      if (dir === 'ltr') expect(child!.x - parent!.x).toBeCloseTo(20);
      else expect(parent!.x + parent!.width - child!.x - child!.width).toBeCloseTo(20);
    }
  });

  it('moves with the keys, and gives the focus of a row that closes to the row around it', async () => {
    const tab = await open({ speed: 4 });
    await tab.evaluate(() => probe.at('src').focus());
    await tab.keyboard.press('ArrowRight');
    await tab.keyboard.press('ArrowRight');
    expect(await tab.evaluate(() => document.activeElement?.id)).toBe('app');
    // A row that has barely opened is gone again in a frame or two.
    await tab.evaluate(async () => {
      await probe.rest(() => 0);
      app.expanded.set([]);
    });
    await tab.waitForFunction(() => document.activeElement?.id === 'src');
    expect(await rows(tab)).toBe('src (app) (lib) docs (guide)');
    await tab.waitForFunction(() => !document.getElementById('app'));
    expect(await tab.evaluate(() => document.activeElement?.id)).toBe('src');
  });

  it('draws the ring inside the row, and keeps every cell in its column', async () => {
    const tab = await open({ motion: 'none' });
    const places = () => tab.evaluate(() => [...document.querySelectorAll('td')].map((cell) => [cell.getBoundingClientRect().x, cell.getBoundingClientRect().right]));
    const before = await places();
    const picture = () => tab.locator('#docs').screenshot();
    const plain = await picture();
    await tab.evaluate(() => probe.at('src').focus());
    await tab.keyboard.press('ArrowDown');
    const ring = await tab.evaluate(() => {
      const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(probe.at('docs'));
      return [document.activeElement?.id, outlineStyle, outlineWidth, outlineOffset];
    });
    expect(ring).toEqual(['docs', 'solid', '2px', '-2px']);
    // An engine that draws no outline on a row of a table would show nothing here.
    expect(plain.equals(await picture())).toBe(false);
    expect(await places()).toEqual(before);
    // The cells fill the row: what draws the line and the ring is no cell of its own.
    expect(before[0]![0]).toBe(await tab.evaluate(() => probe.box('src').x));
    expect(before[1]![1]).toBeCloseTo(await tab.evaluate(() => probe.box('src').x + probe.box('src').width), 1);
  });

  it('gives no room to a column of its own when the columns have a fixed width', async () => {
    const tab = await open({ motion: 'none' });
    await tab.evaluate(() => {
      document.querySelector('table')!.style.tableLayout = 'fixed';
    });
    expect(await tab.evaluate(() => [...probe.at('src').children].map((cell) => cell.getBoundingClientRect().width))).toEqual([152, 152]);
  });

  it('leaves a press on a button, and a press that selects text, to them', async () => {
    const tab = await open({ motion: 'none' });
    await tab.click('#more-src');
    expect(await tab.evaluate(() => [app.value(), app.expanded()])).toEqual([[], ['docs']]);
    const text = await tab.evaluate(() => probe.box('text-src'));
    await tab.mouse.move(text.x + 1, text.y + text.height / 2);
    await tab.mouse.down();
    await tab.mouse.move(text.x + text.width + 10, text.y + text.height / 2, { steps: 4 });
    await tab.mouse.up();
    expect(await tab.evaluate(() => getSelection()!.toString())).not.toBe('');
    expect(await tab.evaluate(() => [app.value(), app.expanded()])).toEqual([[], ['docs']]);
  });

  it('selects the text of a field in a cell with Shift and a press', async () => {
    const tab = await open({ motion: 'none' });
    const field = await tab.evaluate(() => {
      const input = Object.assign(document.createElement('input'), { value: 'a name to change', id: 'field' });
      probe.at('more-src').replaceWith(input);
      return input.getBoundingClientRect().toJSON() as DOMRect;
    });
    await tab.mouse.click(field.x + 4, field.y + field.height / 2);
    await tab.keyboard.down('Shift');
    await tab.mouse.click(field.x + 70, field.y + field.height / 2);
    await tab.keyboard.up('Shift');
    const [selected, value] = await tab.evaluate(() => {
      const input = probe.at('field') as HTMLInputElement;
      return [input.selectionEnd! - input.selectionStart!, app.value()] as const;
    });
    expect(selected).toBeGreaterThan(3);
    expect(value).toEqual([]);
  });

  it('gives the toggle 28px to press, and a press there does not select the row', async () => {
    const tab = await open({ motion: 'none' });
    const toggle = await tab.evaluate(() => probe.box('toggle-src'));
    await tab.mouse.click(toggle.x - 5, toggle.y + toggle.height / 2);
    expect(await tab.evaluate(() => [app.value(), app.expanded()])).toEqual([[], ['docs', 'src']]);
  });

  it('takes the space at once under reduced motion, and fades', async () => {
    const tab = await open({ motion: 'reduced', speed: 6 });
    const frames = await change(tab, ['docs', 'src'], 'app');
    // The first frame is the start of the enter, before the row unfolds.
    expect(new Set(frames.slice(1).map((frame) => frame.height))).toEqual(new Set([ROW]));
    expect(frames.some((frame) => frame.opacity > 0 && frame.opacity < 1)).toBe(true);
    expect(await angle(tab, 'src')).toBe(90);
  });

  it('opens and closes at once at level none', async () => {
    const tab = await open({ motion: 'none' });
    expect((await change(tab, ['docs', 'src'], 'app')).at(-1)).toMatchObject({ height: ROW, opacity: 1 });
    await change(tab, [], 'app');
    expect(await rows(tab)).toBe('src docs');
  });
});
