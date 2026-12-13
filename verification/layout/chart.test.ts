// The property: a chart takes its size from its container and never gives it one, its marks sit
// where Recharts puts shadcn's, and its tooltip sits below and right of the pointer.
// The harm: a chart sized by an aspect ratio alone grows to the 300px Unovis draws by default, the
// outer half of the first bar shows no tooltip, the tallest mark touches the top, and the tooltip
// covers the marks above the pointer. jsdom lays nothing out, so it sees none of these.
//
// Unovis and the chart part run for real here. esbuild, which tsx brings, bundles them for the page.
import { UI_DIR } from '../ui-dir';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type Page } from '@playwright/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cn } from '../../projects/registry/src/lib/utils';
import { extractUnits } from '../class-tokens/extract';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const SOURCE = `${UI_DIR}/chart/chart.ts`;
const VALUES = [186, 305, 237, 73, 209, 214];
const TOP_TICK = 320;

/** The classes one class position of `ChartContainer` writes, read from the source as K2 reads them. */
function classesOf(where: string): string {
  const read = (path: string) => readFileSync(join(repo, path), 'utf8');
  const unit = extractUnits(SOURCE, read).find((candidate) => candidate.name === 'ChartContainer');
  const tokens = (unit?.segments[''] ?? []).filter((token) => token.where === where);
  if (tokens.length === 0) throw new Error(`${SOURCE} has no classes in ${where}.`);
  return tokens.map((token) => token.token).join(' ');
}

/**
 * The elements `ChartContainer` renders, with the class a consumer passes merged as the part merges it.
 * They sit in a flex column, as a chart sits in a card.
 */
function container(id: string, userClass: string, width: number): string {
  return `<div style="display: flex; flex-direction: column; width: ${width}px"><div id="${id}" class="${cn(classesOf('ChartContainer.classes'), userClass)}">
    <div class="${classesOf('ChartContainer.plotClasses')}"><div data-canvas class="${classesOf('the template of ChartContainer')}"></div></div>
  </div></div>`;
}

const ENTRY = `
import '@angular/compiler';
import { Area } from '@unovis/ts/components/area';
import { Axis } from '@unovis/ts/components/axis';
import { GroupedBar } from '@unovis/ts/components/grouped-bar';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { ChartCrosshair, chartBands, chartTicks } from './${SOURCE}';

const rows = ${JSON.stringify(VALUES)}.map((value, index) => ({ index, value }));
const ticks = chartTicks(0, Math.max(...rows.map((row) => row.value)));
const template = (row) => '<div data-tip style="width: 128px; height: 26px">' + row.value + '</div>';
const x = (row) => row.index;
const y = (row) => row.value;
const bands = chartBands(rows.length);

window.chartTicksOfTheData = ticks;
window.draw = {
  area: (element) =>
    new XYContainer(element, {
      duration: 0,
      yDomain: [0, ticks.at(-1)],
      components: [new Area({ x, y, color: 'rgb(255, 0, 0)' })],
      crosshair: new ChartCrosshair({ template }),
    }, rows),
  bars: (element) =>
    new XYContainer(element, {
      duration: 0,
      xDomain: bands.xDomain,
      yDomain: [0, ticks.at(-1)],
      components: [new GroupedBar({ x, y, color: 'rgb(255, 0, 0)', groupPadding: bands.groupPadding })],
      crosshair: new ChartCrosshair({ template, getCircles: () => [] }),
    }, rows),
};
`;

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

describe('a chart laid out by Chromium', () => {
  let dir: string;
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 't0-chart-'));
    const body = `<div style="padding: 40px; display: grid; gap: 40px">
      ${container('ratio', 'aspect-[1/0.35]', 380)}
      ${container('capped', 'max-h-[180px] w-full', 280)}
      ${container('bars', 'aspect-auto h-[200px] w-full', 380)}
    </div>`;
    writeFileSync(join(dir, 'probe.html'), body);
    writeFileSync(
      join(dir, 'input.css'),
      [`@import "${join(repo, 'node_modules/tailwindcss/index.css')}" source(none);`, `@source "${join(dir, 'probe.html')}";`].join('\n'),
    );
    execFileSync('pnpm', ['exec', 'tailwindcss', '-i', join(dir, 'input.css'), '-o', join(dir, 'out.css')], { cwd: repo, stdio: 'pipe' });

    const { build } = createRequire(createRequire(import.meta.url).resolve('tsx/package.json'))('esbuild') as typeof import('esbuild');
    const bundle = await build({
      stdin: { contents: ENTRY, resolveDir: repo, loader: 'ts' },
      bundle: true,
      write: false,
      format: 'iife',
      platform: 'browser',
      logLevel: 'silent',
      alias: { '@/lib/utils': join(repo, 'projects/registry/src/lib/utils.ts') },
      tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
    });

    browser = await chromium.launch();
    page = await browser.newPage({ viewport: { width: 800, height: 900 } });
    await page.setContent(`<!doctype html><style>${readFileSync(join(dir, 'out.css'), 'utf8')}</style>${body}`);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate(() => {
      const draw = (window as unknown as { draw: Record<string, (element: Element) => unknown> }).draw;
      const canvas = (id: string) => document.querySelector(`#${id} [data-canvas]`)!;
      draw['area'](canvas('ratio'));
      draw['area'](canvas('capped'));
      draw['bars'](canvas('bars'));
    });
    // Unovis draws on an animation frame and measures again when its element changes size.
    await page.waitForTimeout(500);
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    rmSync(dir, { recursive: true, force: true });
  });

  const box = (selector: string) =>
    page.evaluate((query) => {
      const { left, top, right, bottom, width, height } = document.querySelector(query)!.getBoundingClientRect();
      return { left, top, right, bottom, width, height };
    }, selector) as Promise<Box>;

  /** The box around every mark painted in the series color, inside the chart's own box. */
  const marks = (id: string) =>
    page.evaluate((chart) => {
      const plot = document.querySelector(`#${chart} [data-canvas]`)!.getBoundingClientRect();
      const boxes = [...document.querySelectorAll(`#${chart} svg path`)]
        .filter((path) => getComputedStyle(path).fill === 'rgb(255, 0, 0)')
        .map((path) => path.getBoundingClientRect())
        .filter((rect) => rect.width > 0 && rect.height > 0);
      return {
        count: boxes.length,
        left: Math.min(...boxes.map((rect) => rect.left)) - plot.left,
        right: plot.right - Math.max(...boxes.map((rect) => rect.right)),
        top: Math.min(...boxes.map((rect) => rect.top)) - plot.top,
        firstWidth: boxes.sort((a, b) => a.left - b.left)[0]?.width,
      };
    }, id);

  /** Moves the pointer to a place in the chart, given as fractions of its box, and reads the tooltip. */
  async function hover(id: string, fx: number, fy: number) {
    const plot = await box(`#${id} [data-canvas]`);
    const pointer = { x: plot.left + plot.width * fx, y: plot.top + plot.height * fy };
    await page.mouse.move(pointer.x - 5, pointer.y - 5);
    await page.mouse.move(pointer.x, pointer.y, { steps: 3 });
    await page.waitForTimeout(300);
    const tip = await page.evaluate((chart) => {
      const element = document.querySelector(`#${chart} [data-tip]`);
      if (!element?.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return null;
      const { left, top, right, bottom } = element.getBoundingClientRect();
      return { text: element.textContent, left, top, right, bottom };
    }, id);
    return { pointer, plot, tip };
  }

  it('takes its height from an aspect ratio alone, where Unovis would draw 300px', async () => {
    const chart = await box('#ratio');
    expect(chart.width).toBe(380);
    expect(chart.height).toBeCloseTo(133, 0);
    expect((await box('#ratio svg')).height).toBeCloseTo(133, 0);
  });

  it('shrinks below its max height in a narrow place, as the aspect ratio asks', async () => {
    const chart = await box('#capped');
    expect(chart.width).toBe(280);
    expect(chart.height).toBeCloseTo(157.5, 0);
  });

  it('runs an area from edge to edge under a crosshair, with the headroom of the top tick', async () => {
    expect(await page.evaluate(() => (window as unknown as { chartTicksOfTheData: number[] }).chartTicksOfTheData)).toEqual([0, 80, 160, 240, TOP_TICK]);
    const area = await marks('ratio');
    expect(area.count).toBeGreaterThan(0);
    expect(area.left).toBeCloseTo(0, 0);
    expect(area.right).toBeCloseTo(0, 0);
    const headroom = (1 - Math.max(...VALUES) / TOP_TICK) * 133;
    expect(Math.abs(area.top - headroom)).toBeLessThan(1.5);
  });

  it('gives every bar an equal band and fills 80% of it, so the first bar stands off the edge', async () => {
    const bars = await marks('bars');
    const band = 380 / VALUES.length;
    expect(bars.count).toBe(VALUES.length);
    expect(Math.abs(bars.firstWidth! - band * 0.8)).toBeLessThan(1.5);
    expect(Math.abs(bars.left - band * 0.1)).toBeLessThan(1.5);
    expect(Math.abs(bars.right - band * 0.1)).toBeLessThan(1.5);
    expect(Math.abs(bars.top - (1 - Math.max(...VALUES) / TOP_TICK) * 200)).toBeLessThan(1.5);
  });

  it('shows the tooltip of the first and of the last bar over their outer halves', async () => {
    expect((await hover('bars', 0.02, 0.3)).tip?.text).toBe(String(VALUES[0]));
    expect((await hover('bars', 0.98, 0.3)).tip?.text).toBe(String(VALUES.at(-1)));
  });

  it('puts the tooltip 10px below and right of the pointer', async () => {
    const { pointer, tip } = await hover('bars', 0.25, 0.2);
    expect(tip).not.toBeNull();
    expect(Math.abs(tip!.left - pointer.x - 10)).toBeLessThan(2);
    expect(Math.abs(tip!.top - pointer.y - 10)).toBeLessThan(2);
  });

  it('puts the tooltip above the pointer where the drawing has no room below it', async () => {
    const { pointer, tip } = await hover('bars', 0.25, 0.9);
    expect(tip).not.toBeNull();
    expect(Math.abs(pointer.y - tip!.bottom - 10)).toBeLessThan(2);
    expect(Math.abs(tip!.left - pointer.x - 10)).toBeLessThan(2);
  });

  it('puts the tooltip left of the pointer where the drawing has no room right of it', async () => {
    const { pointer, plot, tip } = await hover('bars', 0.9, 0.2);
    expect(tip).not.toBeNull();
    expect(Math.abs(pointer.x - tip!.right - 10)).toBeLessThan(2);
    expect(tip!.right).toBeLessThanOrEqual(plot.right);
  });
});
