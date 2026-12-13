// The property: the preview of the create page draws every icon in the library that is chosen, from
// the data of that library's package and as the library's own component draws it, at the size the
// component's classes give a Lucide icon. The data of a library loads when it is first chosen, and
// that of no other library with it.
// The harm: the picker changes its label and the preview keeps Lucide, or draws an icon of another
// size, or the page ships four libraries to a visitor who looks at one. jsdom lays nothing out and
// loads no chunk of a build, so only a browser sees the size and what was fetched.
// Set T0_DOCS_DIST to the `browser` folder of a docs build to check that build instead of a new one.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type Page } from '@playwright/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { ICON_LIBRARY_DEFINITIONS, STYLE_PRESETS } from '../../packages/theme/src/theme/preset';
import { serve, type Served } from '../../parity/lib/serve';
import { scaled } from '../../projects/registry/testing/timeouts';
import { docsBuild, type DocsBuild } from '../../scripts/docs-build';
import { DATA_LIBRARIES, iconSource, readIconData, type DataLibrary } from '../../scripts/icon-libraries';
import type { IconMap } from '../../scripts/icon-transform';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const map = JSON.parse(readFileSync(join(repo, 'projects/registry/icon-map.json'), 'utf8')) as IconMap;
/** The icon of the select's trigger, which the card the page opens on draws: its name in each library. */
const CHEVRON = map.uses['ui/select/select.ts']!.icons['LucideChevronDown']!;
const TRIGGER_ICON = 'docs-view [data-slot="select-trigger"] svg';

/** The `d` of each path the package draws the icon with. Tabler's first path is the box, which its component leaves out. */
function pathsOf(library: DataLibrary): string[] {
  const data = readIconData(iconSource(repo, library, CHEVRON[library])!);
  if (typeof data !== 'string') return data.map(([, node]) => String(node['d']));
  return [...data.matchAll(/<path\b[^>]*?\sd="([^"]+)"/g)].map((match) => match[1]!).filter((d) => d !== 'M0 0h24v24H0z');
}

/** What the component of each library gives its <svg>, on top of the classes of the select. */
const XMLNS = 'http://www.w3.org/2000/svg';
const ROOT: Readonly<Record<DataLibrary, Readonly<Record<string, string>>>> = {
  tabler: { xmlns: XMLNS, width: '24', height: '24', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
  hugeicons: { xmlns: XMLNS, width: '24', height: '24', viewBox: '0 0 24 24', fill: 'none', color: 'currentColor', stroke: 'currentColor', 'stroke-width': '2' },
  phosphor: { xmlns: XMLNS, width: '1em', height: '1em', viewBox: '0 0 256 256', fill: 'currentColor' },
  remixicon: { xmlns: XMLNS, width: '24', height: '24', viewBox: '0 0 24 24', fill: 'currentColor' },
};
const CLASSES: Readonly<Record<DataLibrary, readonly string[]>> = { tabler: ['tabler-icon', 'tabler-icon-selector'], hugeicons: [], phosphor: [], remixicon: ['remixicon'] };

interface Drawn {
  readonly attributes: Record<string, string>;
  readonly classes: string[];
  readonly paths: (string | null)[];
  readonly strokes: (string | null)[];
  readonly box: [number, number];
  /** Every icon of the previewed item: how many there are, and how many of them Lucide drew. */
  readonly icons: number;
  readonly lucide: number;
  readonly empty: number;
}

const read = (page: Page): Promise<Drawn> =>
  page.evaluate((selector) => {
    const icon = document.querySelector(selector)!;
    const box = icon.getBoundingClientRect();
    // A chart is an <svg> too, and no icon.
    const all = [...document.querySelectorAll('docs-view svg[aria-hidden]')].filter((svg) => !svg.closest('[data-slot="chart"]'));
    return {
      attributes: Object.fromEntries(icon.getAttributeNames().map((name) => [name, icon.getAttribute(name)!])),
      classes: [...icon.classList],
      paths: [...icon.children].map((child) => child.getAttribute('d')),
      strokes: [...icon.children].map((child) => child.getAttribute('stroke-width')),
      box: [box.width, box.height] as [number, number],
      icons: all.length,
      lucide: all.filter((svg) => svg.classList.contains('lucide')).length,
      empty: all.filter((svg) => svg.children.length === 0).length,
    };
  }, TRIGGER_ICON);

describe('the icon library of the create page, in Chromium', () => {
  let build: DocsBuild | undefined;
  let served: Served;
  let browser: Browser;

  beforeAll(async () => {
    let dist = process.env['T0_DOCS_DIST'];
    if (!dist) {
      build = docsBuild();
      dist = join(build.out, 'browser');
    }
    served = await serve(resolve(dist));
    browser = await chromium.launch();
  }, scaled(600_000));

  afterAll(async () => {
    await browser?.close();
    await served?.close();
    build?.done();
  });

  /** Opens the create page and keeps the text of every script the tab loads, in order. */
  async function open(query = ''): Promise<{ page: Page; scripts: string[] }> {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const scripts: string[] = [];
    page.on('response', (response) => {
      if (response.url().endsWith('.js')) void response.text().then((text) => scripts.push(text), () => undefined);
    });
    await page.goto(`${served.url}/create${query}`, { waitUntil: 'networkidle' });
    await page.waitForSelector(TRIGGER_ICON, { timeout: scaled(15_000) });
    return { page, scripts };
  }

  /** The libraries whose data a script holds: each by the first path of its icon of the select. */
  const held = (scripts: readonly string[]) => DATA_LIBRARIES.filter((library) => scripts.some((text) => text.includes(pathsOf(library)[0]!)));

  const drawsLibrary = (page: Page, library: DataLibrary) =>
    page.waitForFunction(({ selector, d }) => document.querySelector(selector)?.firstElementChild?.getAttribute('d') === d, { selector: TRIGGER_ICON, d: pathsOf(library)[0]! }, { timeout: scaled(15_000) });

  it('draws Lucide as every other page does, and loads the data of no other library', async () => {
    const { page, scripts } = await open();
    const drawn = await read(page);
    expect(drawn.classes).toEqual(expect.arrayContaining(['lucide', 'lucide-chevron-down', 'cn-select-trigger-icon']));
    expect(drawn.paths).toEqual(['m6 9 6 6 6-6']);
    expect(drawn.box).toEqual([16, 16]);
    expect(drawn.icons).toBeGreaterThan(50);
    expect(drawn.lucide).toBe(drawn.icons);
    expect(held(scripts)).toEqual([]);
    await page.close();
  });

  it.each(DATA_LIBRARIES)(
    'draws %s in every icon of the preview once it is picked, from the data of its package, and loads that data only then',
    async (library) => {
      const { page, scripts } = await open();
      const lucide = await read(page);
      const before = scripts.length;

      await page.getByRole('button', { name: /^Icon Library/ }).click();
      await page.getByRole('menuitemradio', { name: ICON_LIBRARY_DEFINITIONS[library].title }).click();
      await drawsLibrary(page, library);
      await page.waitForLoadState('networkidle');

      const drawn = await read(page);
      expect(drawn.paths).toEqual(pathsOf(library));
      expect(drawn.attributes).toMatchObject(ROOT[library]);
      expect(drawn.classes).toEqual(expect.arrayContaining(['cn-select-trigger-icon', ...CLASSES[library]]));
      // shadcn writes `strokeWidth={2}` on a Hugeicons icon, which every node takes over the 1.5 of the package.
      if (library === 'hugeicons') expect(drawn.strokes).toEqual(drawn.paths.map(() => '2'));
      // The classes of the select size it as they size the Lucide icon, whatever size the library's component states.
      expect(drawn.box).toEqual(lucide.box);
      // Every icon the item drew in Lucide is drawn, and none is Lucide's or empty.
      expect({ icons: drawn.icons, lucide: drawn.lucide, empty: drawn.empty }).toEqual({ icons: lucide.icons, lucide: 0, empty: 0 });

      expect(held(scripts.slice(0, before))).toEqual([]);
      expect(held(scripts)).toEqual([library]);
      expect(await page.getByRole('button', { name: /^Icon Library/ }).textContent()).toContain(ICON_LIBRARY_DEFINITIONS[library].title);
      // icon-library-picker.tsx: the mark of the library, 16px wide whatever size its file states.
      const logo = await page.evaluate(() => {
        const mark = document.querySelector('[data-library] svg')!;
        return { library: mark.parentElement!.getAttribute('data-library'), width: mark.getBoundingClientRect().width, drawn: mark.children.length > 0 };
      });
      expect(logo).toEqual({ library, width: 16, drawn: true });
      await page.close();
    },
    scaled(60_000),
  );

  // Upstream's picker.tsx draws the check of a list through IconPlaceholder. Here the menu item
  // draws Lucide's, and the picker hides that one and draws the library's in the same place.
  it("draws the check of a row's list in the library of the preset, where Lucide's check is", async () => {
    const check = async (query: string) => {
      const { page } = await open(query);
      if (query) await drawsLibrary(page, 'phosphor');
      await page.getByRole('button', { name: /^Style\b/ }).click();
      const item = page.getByRole('menuitemradio', { checked: true });
      await item.waitFor({ timeout: scaled(15_000) });
      // The list scales in, and an icon measured meanwhile is smaller than it is drawn.
      await page.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
            .map((animation) => animation.finished.catch(() => undefined)),
        ),
      );
      const seen = await item.evaluate((element) =>
        [...element.querySelectorAll('svg')]
          .filter((icon) => icon.getClientRects().length > 0)
          .map((icon) => {
            const box = icon.getBoundingClientRect();
            const row = element.getBoundingClientRect();
            return { viewBox: icon.getAttribute('viewBox'), lucide: icon.classList.contains('lucide'), fromRight: Math.round(row.right - box.right), top: Math.round(box.top - row.top), size: [box.width, box.height] };
          }),
      );
      await page.close();
      return seen;
    };
    const lucide = await check('');
    expect(lucide).toHaveLength(1);
    expect(lucide[0]).toMatchObject({ viewBox: '0 0 24 24', lucide: true, size: [16, 16] });
    const phosphor = await check(`?preset=${'buFznsW'}`);
    expect(phosphor).toEqual([{ ...lucide[0], viewBox: '0 0 256 256', lucide: false }]);
  }, scaled(60_000));

  it("opens shadcn's code of its lyra preset in Phosphor, and of its maia preset in Hugeicons", async () => {
    for (const [code, library] of [
      ['buFznsW', STYLE_PRESETS.lyra.iconLibrary],
      ['bbVKFP6', STYLE_PRESETS.maia.iconLibrary],
    ] as const) {
      if (library === 'lucide') throw new Error('The preset draws another library upstream.');
      const { page, scripts } = await open(`?preset=${code}`);
      await drawsLibrary(page, library);
      const drawn = await read(page);
      expect(drawn.paths).toEqual(pathsOf(library));
      expect(drawn.lucide).toBe(0);
      expect(held(scripts)).toEqual([library]);
      await page.close();
    }
  }, scaled(60_000));
});
