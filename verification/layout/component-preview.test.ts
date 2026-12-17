// The property: on every /docs/components/<name> page, at a desktop and a phone width, every preview
// frame shows all of its example: on a page ExamplePage draws, the frame of the demo and the frame
// of the lab, and on a written docs page, each frame a `::preview` node draws. No content is cut off
// at the edge of the preview area, no box collapses to a sliver, and the code strip under a frame
// covers none of its controls.
// The harm: a demo taller than the frame loses its title above the frame and its buttons under the
// code strip, where a click lands on the fade over the code. jsdom lays nothing out, so only a
// browser sees it.
// Set T0_DOCS_DIST to the `browser` folder of a docs build to check that build instead of a new one.
// Set T0_PREVIEW_NAMES to a comma-separated list, such as gauge,timeline, to check only those pages.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type Page } from '@playwright/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { scaled } from '../../projects/registry/testing/timeouts';
import { docsBuild, type DocsBuild } from '../../scripts/docs-build';
import { serve, type Served } from '../../parity/lib/serve';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const content = join(repo, 'projects/docs/content/components');
const WIDTHS = [1440, 390] as const;
// A carousel slide narrower than this shows only the edge of its card.
const MIN_SLIDE_PX = 48;
// Pages visited at once at each width. A visit mostly waits, on the network going idle, the
// examples loading and 300ms of motion: on a 12-core Mac, 4 pages made a width 3.9 times faster
// and 8 pages 7.4 times. 4 is one per core of GitHub's runner, where layout and the checks need CPU.
const PAGES = 4;

/** `demo` and `lab` on a page ExamplePage draws, and `preview <n>` on a docs page, the label gen-docs gives its nth `::preview`. */
type Frame = 'demo' | 'lab' | `preview ${number}`;

/**
 * Frames that break for a cause inside the example or a ui part, not the frame, keyed
 * `<name> <frame> <width>`. Each needs its reason. The test fails when one of them passes again.
 */
const KNOWN: Readonly<Record<string, string>> = {};

interface Problem {
  frame: Frame;
  rule: 'cut off' | 'collapsed' | 'covered';
  detail: string;
}

const FRAME = '[data-slot="component-preview"]';

/** Runs in the page. Names the preview frames of the page in document order. */
function frames(selector: string): Frame[] {
  const all = [...document.querySelectorAll(selector)];
  if (!document.querySelector('docs-example-page')) return all.map((_, i) => `preview ${i + 1}` as const);
  return all.map((el) => (el.closest('[aria-labelledby="lab-heading"]') ? 'lab' : 'demo'));
}

/**
 * Runs in the page. Checks one preview area for the three rules, and says what breaks each.
 * - cut off: the box around every painted element, each clipped by the scroll containers of the
 *   example itself, reaches past the preview area by more than a pixel.
 * - collapsed: a carousel slide is under MIN_SLIDE_PX wide, or a layout child of the area (an
 *   element the example's root draws, past any `display: contents`) is narrower than it would be
 *   at its own max-content width, under its own max-width, capped at the area's content width.
 * - covered: the element at the centre of a control is outside the preview area, so the frame's
 *   code strip, its fade, or the page around the frame takes the click.
 */
function check({ selector, index, frame, minSlide }: { selector: string; index: number; frame: Frame; minSlide: number }): Problem[] {
  const root = document.querySelectorAll(selector)[index];
  const area = root?.querySelector<HTMLElement>('[data-slot="preview"] > div');
  if (!area) return [{ frame, rule: 'cut off', detail: 'HARNESS: no preview area' }];
  const problems: Problem[] = [];
  const say = (rule: Problem['rule'], detail: string) => problems.push({ frame, rule, detail });
  const label = (el: Element) =>
    `${el.tagName.toLowerCase()}${el.getAttribute('aria-label') ? `[aria-label="${el.getAttribute('aria-label')}"]` : ''} "${(el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 30)}"`;
  /** The ancestors of an element up to, and not including, `stop`. */
  function* ancestorsIn(el: Element, stop: Element) {
    for (let p = el.parentElement; p && p !== stop; p = p.parentElement) yield p;
  }
  const a = area.getBoundingClientRect();

  let top = Infinity, bottom = -Infinity, left = Infinity, right = -Infinity;
  for (const el of area.querySelectorAll<HTMLElement>('*')) {
    const style = getComputedStyle(el);
    if (style.display === 'contents' || style.visibility === 'hidden' || style.position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    // A fixed layer, such as a toaster, sits on the window, not in the frame.
    if ([...ancestorsIn(el, area)].some((p) => getComputedStyle(p).position === 'fixed')) continue;
    const box = { t: r.top, b: r.bottom, l: r.left, r: r.right };
    for (const p of ancestorsIn(el, area)) {
      const ps = getComputedStyle(p);
      if (ps.overflowX === 'visible' && ps.overflowY === 'visible') continue;
      const q = p.getBoundingClientRect();
      box.t = Math.max(box.t, q.top); box.b = Math.min(box.b, q.bottom); box.l = Math.max(box.l, q.left); box.r = Math.min(box.r, q.right);
    }
    if (box.b <= box.t || box.r <= box.l) continue;
    top = Math.min(top, box.t); bottom = Math.max(bottom, box.b); left = Math.min(left, box.l); right = Math.max(right, box.r);
  }
  // Past the end edge of an axis the area scrolls along, content is in reach. Past the start edge
  // no scroll reaches it.
  const areaStyle = getComputedStyle(area);
  const scrolls = (overflow: string) => (overflow === 'auto' || overflow === 'scroll' ? 0 : 1);
  const over = { top: a.top - top, bottom: (bottom - a.bottom) * scrolls(areaStyle.overflowY), left: a.left - left, right: (right - a.right) * scrolls(areaStyle.overflowX) };
  const cut = Object.entries(over).filter(([, px]) => px > 1).map(([edge, px]) => `${Math.round(px)}px past the ${edge}`);
  if (cut.length) say('cut off', `content ${Math.round(bottom - top)}px tall in an area ${Math.round(a.height)}px tall, ${cut.join(', ')}`);

  for (const slide of area.querySelectorAll('[t0CarouselItem]')) {
    const width = slide.getBoundingClientRect().width;
    if (width < minSlide) say('collapsed', `carousel slide ${label(slide)} is ${Math.round(width)}px wide`);
  }
  const room = area.clientWidth - parseFloat(areaStyle.paddingLeft) - parseFloat(areaStyle.paddingRight);
  const layoutChildren = (parent: Element): HTMLElement[] =>
    [...parent.children].flatMap((child) =>
      getComputedStyle(child).display === 'contents' ? layoutChildren(child) : child instanceof HTMLElement ? [child] : [],
    );
  for (const child of layoutChildren(area)) {
    const style = getComputedStyle(child);
    if (style.display === 'none' || style.position === 'absolute' || style.position === 'fixed') continue;
    const width = child.getBoundingClientRect().width;
    const saved = child.style.width;
    child.style.width = 'max-content';
    const natural = child.getBoundingClientRect().width;
    child.style.width = saved;
    const want = Math.min(natural, room);
    if (width + 1 < want) say('collapsed', `${label(child)} is ${Math.round(width)}px wide, ${Math.round(want)}px at its own width`);
  }

  const controls = area.querySelectorAll<HTMLElement>(
    'button, input:not([type="hidden"]), select, textarea, a[href], [role="button"], [role="checkbox"], [role="radio"], [role="switch"], [role="slider"], [role="tab"], [role="combobox"], [contenteditable="true"]',
  );
  for (const control of controls) {
    const r = control.getBoundingClientRect();
    const style = getComputedStyle(control);
    // A native input that a styled part stands in for is a pixel wide. A transparent control that
    // covers a row, as the options of the questionnaire do, still takes the click, so it counts.
    if (r.width < 4 || r.height < 4 || style.visibility === 'hidden' || control.closest('[aria-hidden="true"], [inert]')) continue;
    // As a reader would: scroll the control to the middle of the window and of any scroller it is in.
    control.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const now = control.getBoundingClientRect();
    const x = now.left + now.width / 2, y = now.top + now.height / 2;
    // The example hides a control past the edge of a box of its own, such as a closed sidebar.
    const hidden = [...ancestorsIn(control, area)].some((box) => {
      if (getComputedStyle(box).overflowX === 'visible' && getComputedStyle(box).overflowY === 'visible') return false;
      const q = box.getBoundingClientRect();
      return x < q.left || x > q.right || y < q.top || y > q.bottom;
    });
    if (hidden) continue;
    const hit = document.elementFromPoint(x, y);
    if (!hit || !area.contains(hit)) say('covered', `${label(control)} is under ${hit ? label(hit) : 'nothing'}`);
  }
  window.scrollTo(0, 0);
  return problems;
}

describe('the preview frames of /docs/components/<name> in Chromium', () => {
  let build: DocsBuild | undefined;
  let served: Served;
  let browser: Browser;
  let names: readonly string[];

  beforeAll(async () => {
    const run = (args: string[]) => {
      const result = spawnSync('pnpm', args, { cwd: repo, encoding: 'utf8' });
      if (result.status !== 0) throw new Error(`pnpm ${args.join(' ')} failed:\n${result.stdout}\n${result.stderr}`);
    };
    run(['gen']);
    let dist = process.env['T0_DOCS_DIST'];
    if (!dist) {
      build = docsBuild();
      dist = join(build.out, 'browser');
    }
    // ExamplePage draws every name with a demo that has no page file yet, and DocsPage every name with one.
    const { componentNames } = await import('../../projects/docs/src/app/examples/index');
    const written = readdirSync(content).filter((file) => file.endsWith('.md')).map((file) => file.slice(0, -3));
    const only = process.env['T0_PREVIEW_NAMES']?.split(',');
    names = [...new Set([...componentNames, ...written])].sort().filter((name) => !only || only.includes(name));
    if (only && names.length !== only.length) throw new Error(`T0_PREVIEW_NAMES: no page for ${only.filter((name) => !names.includes(name)).join(', ')}`);
    served = await serve(resolve(dist));
    browser = await chromium.launch();
  }, scaled(600_000));

  afterAll(async () => {
    await browser?.close();
    await served?.close();
    build?.done();
  });

  it.each(WIDTHS)('show every preview frame whole at %ipx wide', async (width) => {
    const failures = new Map<string, string[]>();
    const known = new Set<string>();
    const queue = [...names];
    const visit = async (page: Page, name: string): Promise<string[]> => {
      await page.goto(`${served.url}/docs/components/${name}`, { waitUntil: 'networkidle' });
      // A docs page draws one frame per `::preview` of its file, each once its example loads. ExamplePage draws a demo and a lab.
      const file = join(content, `${name}.md`);
      const want = existsSync(file) ? (readFileSync(file, 'utf8').match(/^::preview\b/gm) ?? []).length : 2;
      try {
        await page.waitForFunction(
          ({ selector, want }) => {
            const all = [...document.querySelectorAll(selector)];
            return all.length >= want && all.every((frame) => frame.querySelector('[data-slot="preview"] > div > * > *'));
          },
          { selector: FRAME, want },
          { timeout: scaled(15_000) },
        );
      } catch {
        return [`${name}: HARNESS: ${await page.locator(FRAME).count()} of ${want} frames drew their example`];
      }
      // Let entry motion settle before measuring.
      await page.waitForTimeout(300);
      const found: string[] = [];
      const named = await page.evaluate(frames, FRAME);
      for (const [index, frame] of named.entries()) {
        const problems = await page.evaluate(check, { selector: FRAME, index, frame, minSlide: MIN_SLIDE_PX });
        const key = `${name} ${frame} ${width}`;
        if (key in KNOWN) {
          if (problems.length) known.add(key);
          continue;
        }
        for (const problem of problems) found.push(`${name} ${problem.frame}: ${problem.rule}: ${problem.detail}`);
      }
      return found;
    };
    // Each page has a context of its own, so no page shares storage or a cache with another.
    await Promise.all(
      Array.from({ length: Math.min(PAGES, names.length) }, async () => {
        const context = await browser.newContext({ viewport: { width, height: 900 } });
        const page = await context.newPage();
        for (let name = queue.shift(); name !== undefined; name = queue.shift()) failures.set(name, await visit(page, name));
        await context.close();
      }),
    );
    const all = names.flatMap((name) => failures.get(name) ?? []);
    for (const key of Object.keys(KNOWN)) {
      if (key.endsWith(` ${width}`) && names.includes(key.split(' ')[0]!) && !known.has(key)) all.push(`${key}: shows whole now, so take it out of KNOWN`);
    }
    expect(all, all.join('\n')).toEqual([]);
  }, scaled(600_000));

  // A table is never narrower than its content, so `sr-only` on the table itself leaves a box as
  // wide as its caption on one line. That box reached 4px short of the frame's edge in the text
  // metrics of macOS and 3px past it in those of Linux. This holds in either.
  it('keeps the data table of every chart on /docs/components/chart inside its chart at 390px wide', async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
    await page.goto(`${served.url}/docs/components/chart`, { waitUntil: 'networkidle' });
    await page.waitForFunction((selector) => document.querySelectorAll(`${selector} [data-slot="chart"] table`).length >= 7, FRAME, { timeout: scaled(15_000) });
    const outside = await page.evaluate(tablesOutsideTheirChart, FRAME);
    await page.close();
    expect(outside, outside.join('\n')).toEqual([]);
  }, scaled(60_000));
});

/**
 * Runs in the page. Names each table whose box, clipped by the boxes between it and its chart that
 * clip, reaches more than a pixel outside the chart.
 */
function tablesOutsideTheirChart(selector: string): string[] {
  const outside: string[] = [];
  for (const [index, table] of [...document.querySelectorAll(`${selector} [data-slot="chart"] table`)].entries()) {
    const chart = table.closest('[data-slot="chart"]')!;
    const c = chart.getBoundingClientRect();
    const r = table.getBoundingClientRect();
    const box = { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
    for (let p = table.parentElement; p && p !== chart; p = p.parentElement) {
      const style = getComputedStyle(p);
      if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
      const q = p.getBoundingClientRect();
      box.top = Math.max(box.top, q.top); box.bottom = Math.min(box.bottom, q.bottom); box.left = Math.max(box.left, q.left); box.right = Math.min(box.right, q.right);
    }
    const over = { top: c.top - box.top, bottom: box.bottom - c.bottom, left: c.left - box.left, right: box.right - c.right };
    const past = Object.entries(over).filter(([, px]) => px > 1).map(([edge, px]) => `${Math.round(px)}px past the ${edge}`);
    if (past.length) outside.push(`table ${index + 1}, ${Math.round(r.width)}px wide in a chart ${Math.round(c.width)}px wide: ${past.join(', ')}`);
  }
  return outside;
}
