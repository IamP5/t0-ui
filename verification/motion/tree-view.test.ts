// The groups and the highlight of the tree, in pixels. jsdom has no layout and no transition, so the
// specs of the component see the attributes and the last state alone.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/tree-view';

declare const app: App;

const source = () => buildPage('tree-view', ['projects/registry/styles/ui-sdk-nova/ui/tree-view/tree-view.ts']);

/** How far the edges of the highlight and of a row are apart, at most. */
const apart = (page: Page, row: string) =>
  page.evaluate((row) => {
    const [a, b] = [probe.at('pill').getBoundingClientRect(), probe.at(row).getBoundingClientRect()];
    return Math.max(...(['left', 'top', 'width', 'height'] as const).map((edge) => Math.abs(a[edge] - b[edge])));
  }, row);
const focused = (page: Page) => page.evaluate(() => document.activeElement?.id);

describeMotion('tree view', source, ({ open }) => {
  it('opens and closes a group with the rows below it', async () => {
    const page = await open({ speed: 6 });
    const read = () => [probe.box('docs-group').height, probe.box('src-row').y - probe.box('docs-row').y];
    const opened = await page.evaluate((read) => (app.expanded.set(['docs']), probe.rest(new Function(`return (${read})()`) as () => number[])), String(read));
    // Two rows of 32 px in the group. nova has no gap between rows.
    expect(opened.at(-1)).toEqual([64, 96]);
    const between = opened.filter(([height]) => height! > 2 && height! < 62);
    expect(between.length).toBeGreaterThan(2);
    for (const [height, below] of between) expect(Math.abs(below! - 32 - height!)).toBeLessThan(0.3);
    const closed = await page.evaluate((read) => (app.expanded.set([]), probe.rest(new Function(`return (${read})()`) as () => number[])), String(read));
    expect(closed.filter(([height]) => height! > 2 && height! < 62).length).toBeGreaterThan(2);
    expect(closed.at(-1)).toEqual([0, 32]);
  });

  it('gives the gap above the first row to the group, so nothing snaps', async () => {
    const page = await open({ speed: 6 });
    const places = await page.evaluate(() => {
      probe.at('tree').style.setProperty('--tree-gap', '10px');
      app.expanded.set(['docs']);
      return probe.rest(() => probe.box('src-row').y - probe.box('docs-row').y);
    });
    expect(places.at(-1)).toBe(32 + 3 * 10 + 64);
    expect(Math.min(...places)).toBe(42);
    const steps = places.map((place, index) => place - (places[index - 1] ?? place));
    // A gap outside the group would be there in the first frame.
    expect(places.find((place) => place > 42)).toBeLessThan(52 + Math.max(...steps));
    expect(places[1]! - places[0]!).toBeLessThan(10);
  });

  it('turns the chevron with its group', async () => {
    const page = await open({ speed: 6 });
    const turns = await page.evaluate(() => {
      app.expanded.set(['src', 'docs']);
      return probe.rest(() => parseFloat(getComputedStyle(probe.at('docs-arrow')).rotate) || 0);
    });
    expect([turns[0], turns.at(-1)]).toEqual([0, 90]);
    expect(turns.filter((turn) => turn > 5 && turn < 85).length).toBeGreaterThan(2);
  });

  it('opens a group of `t0TreeItems` to the height of rows that were not in the page before', async () => {
    const page = await open({ speed: 6 });
    const heights = await page.evaluate(() => {
      const tree = probe.at('data');
      tree.querySelector<HTMLElement>('[data-slot="tree-label"]')!.click();
      return probe.rest(() => Math.round(tree.offsetHeight));
    });
    expect([heights[0], heights.at(-1)]).toEqual([64, 128]);
    expect(heights.filter((height) => height > 66 && height < 126).length).toBeGreaterThan(2);
    expect(Math.max(...heights)).toBe(128);
  });

  it('ends in the last state when a key opens and closes a branch twice', async () => {
    const page = await open({ speed: 3 });
    await page.evaluate(() => probe.at('docs').focus());
    for (const key of ['ArrowRight', 'ArrowLeft', 'ArrowRight', 'ArrowLeft']) {
      await page.keyboard.press(key);
      await page.evaluate(() => probe.wait(100));
    }
    expect((await page.evaluate(() => probe.rest(() => probe.box('docs-group').height))).at(-1)).toBe(0);
    await page.keyboard.press('ArrowRight');
    expect((await page.evaluate(() => probe.rest(() => probe.box('docs-group').height))).at(-1)).toBe(64);
    expect(await focused(page)).toBe('docs');
    // In a branch that is open, the same key goes to the first child, and back.
    await page.keyboard.press('ArrowRight');
    expect(await focused(page)).toBe('docs-a');
    await page.keyboard.press('ArrowLeft');
    expect(await focused(page)).toBe('docs');
  });

  it('has the highlight behind the selected row at load, and it did not glide there', async () => {
    const page = await open();
    await page.evaluate(() => probe.wait(300));
    expect(await apart(page, 'app-row')).toBeLessThan(0.1);
    expect(await page.evaluate(() => [getComputedStyle(probe.at('pill')).visibility, probe.transitions('pill')])).toEqual(['visible', []]);
  });

  it('glides the highlight to the row that Enter selects', async () => {
    const page = await open({ speed: 6 });
    await page.evaluate(() => probe.at('app').focus());
    await page.keyboard.press('End');
    const ends = await page.evaluate(() => [probe.box('app-row').y, probe.box('readme-row').y]);
    const tops = await watch(page, () => probe.box('pill').y, () => page.keyboard.press('Enter'));
    expect([tops[0], tops.at(-1)]).toEqual(ends);
    expect(tops.filter((top) => top > ends[0]! + 2 && top < ends[1]! - 2).length).toBeGreaterThan(2);
    expect(await page.evaluate(() => app.value())).toBe('readme');
    expect(await apart(page, 'readme-row')).toBeLessThan(0.1);
  });

  it.each([1, 6])('keeps the highlight on its row while a branch above opens and closes, at speed %s', async (speed) => {
    const page = await open({ speed });
    for (const [expanded, top] of [[['src', 'docs'], 64], [['src'], 0]] as const) {
      const start = await page.evaluate(() => probe.box('app-row').y);
      const seen = await page.evaluate((expanded) => {
        app.expanded.set([...expanded]);
        return probe.rest(() => [probe.box('app-row').y, Math.abs(probe.box('pill').y - probe.box('app-row').y)]);
      }, expanded);
      expect(seen.at(-1)![0]! - start).toBe(top || -64);
      expect(seen.length).toBeGreaterThan(3);
      expect(Math.max(...seen.map(([, off]) => off!))).toBeLessThan(0.2);
      expect(seen.at(-1)![1]).toBeLessThan(0.1);
    }
  });

  // The highlight is a child of the tree, which no group clips. Over a group that closes it would stay
  // behind and cover the rows that move up.
  it.each(['default', 'reduced', 'none'] as const)('leaves the fill to the row while the group of the row opens or closes: %s', async (motion) => {
    const page = await open(motion === 'default' ? { motion, speed: 6 } : { motion });
    const read = () => {
      const pill = getComputedStyle(probe.at('pill'));
      const group = probe.at('src-group');
      return {
        pill: pill.visibility === 'visible' && Number(pill.opacity) > 0,
        fill: getComputedStyle(probe.at('app-row')).backgroundColor !== 'rgba(0, 0, 0, 0)',
        rest: /--tree-group-height: auto/.test(group.getAttribute('style') ?? '') && !group.hidden,
        hidden: group.hidden,
      };
    };
    for (const expanded of [[], ['src']]) {
      const seen = await page.evaluate(
        ([expanded, read]) => (app.expanded.set(expanded as string[]), probe.rest(new Function(`return (${read})()`) as () => Record<string, boolean>)),
        [expanded, String(read)] as const,
      );
      // Never both, and never an empty row: the one that draws the fill changes in a single frame.
      for (const state of seen.slice(1)) expect(state['pill'], JSON.stringify(state)).toBe(!state['fill']);
      for (const state of seen.slice(1)) if (!state['rest']) expect(state['pill'], JSON.stringify(state)).toBe(false);
      expect(seen.at(-1)).toMatchObject(expanded.length ? { pill: true, fill: false } : { pill: false, hidden: true });
    }
    expect(await apart(page, 'app-row')).toBeLessThan(0.1);
  });

  it('shows a row that `reveal` found inside two closed branches, with the highlight on it at the end', async () => {
    const page = await open({ speed: 3 });
    await page.evaluate(async () => {
      app.expanded.set([]);
      await probe.rest(() => probe.box('src-group').height);
      app.controller.setValue('src/app/main');
      app.controller.reveal('src/app/main');
      await probe.rest(() => probe.box('readme-row').y);
    });
    await page.waitForFunction(() => probe.at('main-row').hasAttribute('data-highlight-target'));
    expect(await apart(page, 'main-row')).toBeLessThan(0.1);
    expect([await focused(page), await page.evaluate(() => app.expanded())]).toEqual(['main', ['src', 'src/app']]);
  });

  it('draws the dash of a branch out while its check is drawn in, with the check of the child', async () => {
    const page = await open({ speed: 6 });
    const hidden = () =>
      ['all', 'part-b'].map((id) =>
        [...probe.at(id).querySelectorAll('[data-slot="tree-checkbox"] svg')].slice(0, 2).map((mark) => Number(/ ([\d.]+)%/.exec(getComputedStyle(mark).clipPath)?.[1] ?? 0)),
      );
    const seen = await watch(page, hidden, () => page.click('#part-b [data-slot="tree-checkbox"]'));
    expect([seen[0], seen.at(-1)]).toEqual([
      [[0, 100], [100, 100]],
      [[100, 0], [100, 0]],
    ]);
    const between = (part: number) => part > 5 && part < 95;
    expect(seen.filter(([all]) => between(all![0]!)).length).toBeGreaterThan(2);
    expect(seen.filter(([all]) => between(all![1]!)).length).toBeGreaterThan(2);
    // Both checks start in the same frame and take the same time.
    for (const [all, child] of seen) expect(Math.abs(all![1]! - child![1]!)).toBeLessThan(1);
  });

  it('draws a row under the mouse lighter than the selected one', async () => {
    const page = await open();
    const fill = (id: string) => page.evaluate((id) => getComputedStyle(probe.at(id)).backgroundColor, id);
    await page.hover('#readme-row');
    const [hovered, selected] = [await fill('readme-row'), await fill('pill')];
    expect(hovered).not.toBe('rgba(0, 0, 0, 0)');
    expect(hovered).not.toBe(selected);
  });

  it.each(['reduced', 'none', 'system'] as const)('opens a group and moves the highlight at once: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    const seen = await page.evaluate(async () => {
      app.expanded.set(['src', 'docs']);
      const heights = await probe.rest(() => probe.box('docs-group').height);
      const ends = [probe.box('app-row').y, probe.box('readme-row').y];
      app.value.set('readme');
      return { heights, ends, tops: await probe.rest(() => probe.box('pill').y) };
    });
    expect(seen.heights.every((height) => height === 0 || height === 64)).toBe(true);
    expect(seen.tops.every((top) => seen.ends.includes(top))).toBe(true);
    expect(await apart(page, 'readme-row')).toBeLessThan(0.1);
  });

  it('draws the ring of the focused item inside its own row, and not on the rows of its children', async () => {
    const page = await open();
    await page.focus('#before');
    await page.evaluate(() => probe.at('src').focus());
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowDown');
    const shadows = await page.evaluate(() => ['src-row', 'app-row', 'docs-row'].map((id) => /\b2px inset/.test(getComputedStyle(probe.at(id)).boxShadow)));
    expect([await focused(page), shadows]).toEqual(['src', [true, false, false]]);
  });

  it.each(['ltr', 'rtl'] as const)('indents each level from the start edge: %s', async (dir) => {
    const page = await open({ dir });
    const starts = await page.evaluate(async (dir) => {
      app.expanded.set(['src', 'src/app']);
      await probe.rest(() => probe.box('readme-row').y);
      return ['src', 'app', 'main'].map((id) => {
        const [row, arrow] = [probe.at(`${id}-row`).getBoundingClientRect(), probe.at(`${id}-row`).firstElementChild!.getBoundingClientRect()];
        return Math.round(dir === 'ltr' ? arrow.left - row.left : row.right - arrow.right);
      });
    }, dir);
    expect(starts).toEqual([8, 24, 40]);
    // The chevron of an open branch points down in both directions.
    expect(await page.evaluate(() => ['src-arrow', 'docs-arrow'].map((id) => getComputedStyle(probe.at(id)).rotate))).toEqual(['90deg', dir === 'ltr' ? 'none' : '180deg']);
  });
});
