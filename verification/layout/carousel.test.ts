// The property: on every page, the slide lines up with the box the carousel takes up, and no slide paints outside that box.
// The harm: a slide rests one gap off, so its far edge is cut, which jsdom cannot see because it lays nothing out.
import { UI_DIR } from '../ui-dir';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type Page } from '@playwright/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { extractUnits } from '../class-tokens/extract';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const SOURCE = `${UI_DIR}/carousel/carousel.ts`;
const SLIDES = 5;

/** The classes one member of one part writes, read from the source as K2 reads them. */
function classesOf(part: string, member: string): string {
  const read = (path: string) => readFileSync(join(repo, path), 'utf8');
  const unit = extractUnits(SOURCE, read).find((candidate) => candidate.name === part);
  const tokens = (unit?.segments[''] ?? []).filter((token) => token.where === `${part}.${member}`);
  if (tokens.length === 0) throw new Error(`${SOURCE} has no classes in ${part}.${member}.`);
  return tokens.map((token) => token.token).join(' ');
}

// ui-sdk's carousel rests a page with its slide's box on the start edge of the viewport, where CSS
// scroll snap puts it. It writes these styles inline, and makes the viewport a tab stop with this
// `data-slot`. `scrollIntoView` asks Chromium for that resting place.
const axes = {
  horizontal: { viewport: 'overflow: auto hidden; scroll-snap-type: x mandatory', content: '' },
  vertical: { viewport: 'overflow: hidden auto; scroll-snap-type: y mandatory', content: 'h-[200px]' },
} as const;
type Orientation = keyof typeof axes;

function carousel(orientation: Orientation): string {
  const slide = `<div data-slide class="${classesOf('CarouselItem', 'classes')}" style="flex-shrink: 0; scroll-snap-align: start; scroll-snap-stop: always"><div data-shown class="size-full min-h-10"></div></div>`;
  return `<div id="${orientation}" data-orientation="${orientation}" class="${classesOf('Carousel', 'classes')} w-80">
    <div data-slot="carousel-viewport" tabindex="0" class="${classesOf('CarouselViewport', 'classes')}" style="position: relative; ${axes[orientation].viewport}">
      <div class="${classesOf('CarouselViewport', 'contentClasses')} ${axes[orientation].content}">${slide.repeat(SLIDES)}</div>
    </div>
  </div>`;
}

describe('the carousel laid out by Chromium', () => {
  let dir: string;
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 't0-carousel-'));
    const body = `<div style="padding: 100px">${carousel('horizontal')}<div style="height: 100px"></div>${carousel('vertical')}</div>`;
    writeFileSync(join(dir, 'probe.html'), body);
    writeFileSync(
      join(dir, 'input.css'),
      [`@import "${join(repo, 'node_modules/tailwindcss/index.css')}" source(none);`, `@source "${join(dir, 'probe.html')}";`].join('\n'),
    );
    execFileSync('pnpm', ['exec', 'tailwindcss', '-i', join(dir, 'input.css'), '-o', join(dir, 'out.css')], { cwd: repo, stdio: 'pipe' });
    browser = await chromium.launch();
    page = await browser.newPage({ viewport: { width: 800, height: 900 } });
    await page.setContent(`<!doctype html><style>${readFileSync(join(dir, 'out.css'), 'utf8')}</style>${body}`);
  }, 60_000);

  afterAll(async () => {
    await browser?.close();
    rmSync(dir, { recursive: true, force: true });
  });

  /** Rests on each slide in turn, and says how far what the slide shows is from the carousel's box. */
  const offsets = (orientation: Orientation) =>
    page.evaluate((id) => {
      const root = document.getElementById(id)!;
      const [start, end] = id === 'vertical' ? (['top', 'bottom'] as const) : (['left', 'right'] as const);
      return [...root.querySelectorAll('[data-slide]')].map((slide, index) => {
        slide.scrollIntoView({ behavior: 'instant', block: 'start', inline: 'start' });
        const box = root.getBoundingClientRect();
        const shown = slide.firstElementChild!.getBoundingClientRect();
        return { page: index + 1, start: Math.round(shown[start] - box[start]), end: Math.round(shown[end] - box[end]) };
      });
    }, orientation);

  /** Whether a slide scrolled half way out paints in the two pixels before the carousel's box. */
  const paintsBefore = (orientation: Orientation) =>
    page.evaluate(async (id) => {
      const root = document.getElementById(id)!;
      const viewport = root.querySelector<HTMLElement>('[data-slot=carousel-viewport]')!;
      const vertical = id === 'vertical';
      viewport.style.scrollSnapType = 'none';
      viewport.scrollTo({ [vertical ? 'top' : 'left']: 100, behavior: 'instant' });
      await new Promise((done) => requestAnimationFrame(done));
      const box = root.getBoundingClientRect();
      const hit = vertical ? document.elementFromPoint(box.left + 40, box.top - 2) : document.elementFromPoint(box.left - 2, box.top + 20);
      return hit !== null && root.contains(hit);
    }, orientation);

  it.each(['horizontal', 'vertical'] as const)('rests every %s slide on the box of the carousel', async (orientation) => {
    expect(await offsets(orientation)).toEqual(Array.from({ length: SLIDES }, (_, index) => ({ page: index + 1, start: 0, end: 0 })));
  });

  it('rings the carousel while the keyboard has focus on its viewport, and not before', async () => {
    const ring = () => page.evaluate(() => getComputedStyle(document.getElementById('horizontal')!).boxShadow);
    expect(await ring()).toBe('none');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.getAttribute('data-slot'))).toBe('carousel-viewport');
    expect(await ring()).toContain('0px 0px 0px 3px');
  });

  it.each(['horizontal', 'vertical'] as const)('paints no %s slide before the box of the carousel', async (orientation) => {
    expect(await paintsBefore(orientation)).toBe(false);
  });
});
