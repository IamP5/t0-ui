// One deterministic capture of one page, the same way for the upstream site and the local one.
import { chromium, type Browser, type Page } from '@playwright/test';

import type { Capture, Config, DomCapture, Rect, RegionCapture, Shot } from './model';

/** A plain desktop Chrome user agent for the Chromium that is running, without the Headless marker. */
export const userAgent = (browser: Browser) =>
  `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${browser.version()} Safari/537.36`;

export const launch = () => chromium.launch();

const FREEZE_CSS = `
*, *::before, *::after {
  animation: none !important;
  transition: none !important;
  caret-color: transparent !important;
  scroll-behavior: auto !important;
}
html { scrollbar-width: none !important; }
::-webkit-scrollbar { display: none !important; }
`;

const STYLE_PROPERTIES = [
  'display', 'position', 'box-sizing', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'border-top-width', 'border-right-width',
  'border-bottom-width', 'border-left-width', 'border-top-color', 'border-top-left-radius', 'background-color',
  'color', 'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'column-gap', 'row-gap',
  'z-index', 'box-shadow', 'opacity', 'overflow-x', 'overflow-y',
];

interface PageFacts {
  readonly page: DomCapture['page'];
  readonly regions: Record<string, RegionCapture>;
  readonly masks: Record<string, Rect[]>;
  readonly tokens: Record<string, string | null>;
}

interface CollectInput {
  readonly regions: Record<string, string>;
  readonly masks: Record<string, string>;
  readonly colors: readonly string[];
  readonly lengths: readonly string[];
  readonly properties: readonly string[];
}

/** Runs in the page. Everything it needs comes in through `input`. */
function collect(input: CollectInput): PageFacts {
  const round = (value: number) => Math.round(value * 100) / 100;
  const rectOf = (element: Element): Rect => {
    const box = element.getBoundingClientRect();
    return { x: round(box.x + window.scrollX), y: round(box.y + window.scrollY), width: round(box.width), height: round(box.height) };
  };
  const shown = (element: Element) => {
    const box = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
  };

  const regions: Record<string, RegionCapture> = {};
  for (const [name, selector] of Object.entries(input.regions)) {
    const matches = document.querySelectorAll(selector);
    const element = matches[0];
    if (!element) {
      regions[name] = { count: 0, visible: false, rect: null, styles: {} };
      continue;
    }
    const computed = getComputedStyle(element);
    const styles: Record<string, string> = {};
    for (const property of input.properties) styles[property] = computed.getPropertyValue(property);
    regions[name] = { count: matches.length, visible: shown(element), rect: rectOf(element), styles };
  }

  // The part of an element that a scrolling or clipping ancestor lets through. A sidebar row
  // scrolled out of its list has a box, and that box must not mask what is drawn over it.
  const clipped = (element: Element): Rect | null => {
    let { left, top, right, bottom } = element.getBoundingClientRect();
    for (let parent = element.parentElement; parent && parent !== document.documentElement; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
      const box = parent.getBoundingClientRect();
      left = Math.max(left, box.left);
      top = Math.max(top, box.top);
      right = Math.min(right, box.right);
      bottom = Math.min(bottom, box.bottom);
    }
    if (right <= left || bottom <= top) return null;
    return { x: round(left + window.scrollX), y: round(top + window.scrollY), width: round(right - left), height: round(bottom - top) };
  };
  const masks: Record<string, Rect[]> = {};
  for (const [name, selector] of Object.entries(input.masks)) {
    masks[name] = [...document.querySelectorAll(selector)]
      .filter(shown)
      .map(clipped)
      .filter((rect): rect is Rect => rect !== null);
  }

  // A color is resolved by painting it, so `oklch(1 0 0)` and `#fff` come out as the same value.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;height:0';
  document.body.appendChild(probe);
  const painted = (color: string) => {
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
    return `rgba(${r}, ${g}, ${b}, ${round((a ?? 0) / 255)})`;
  };
  const root = getComputedStyle(document.documentElement);
  const tokens: Record<string, string | null> = {};
  for (const name of input.colors) {
    if (root.getPropertyValue(name).trim() === '') {
      tokens[name] = null;
      continue;
    }
    probe.style.backgroundColor = `var(${name})`;
    tokens[name] = painted(getComputedStyle(probe).backgroundColor);
  }
  for (const name of input.lengths) {
    if (root.getPropertyValue(name).trim() === '') {
      tokens[name] = null;
      continue;
    }
    probe.style.width = `calc(${`var(${name})`})`;
    tokens[name] = `${round(probe.getBoundingClientRect().width)}px`;
  }
  const body = getComputedStyle(document.body);
  tokens['body background-color'] = painted(body.backgroundColor);
  tokens['body color'] = painted(body.color);
  tokens['body font-size'] = body.fontSize;
  tokens['body line-height'] = body.lineHeight;
  probe.remove();

  const doc = document.documentElement;
  return { page: { width: doc.scrollWidth, height: doc.scrollHeight }, regions, masks, tokens };
}

/** Scrolls the whole page once so lazy images and observers fire, waits for the images, and returns to the top. */
async function settle(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
    await document.fonts.ready;
    // A lazy image or iframe below the fold would load at a moment the capture does not control.
    for (const lazy of document.querySelectorAll<HTMLImageElement | HTMLIFrameElement>('img[loading=lazy], iframe[loading=lazy]')) lazy.loading = 'eager';
    const step = window.innerHeight;
    for (let y = 0, steps = 0; y < document.documentElement.scrollHeight && steps < 80; y += step, steps++) {
      window.scrollTo(0, y);
      await pause(60);
    }
    const images = [...document.images].filter((image) => image.getAttribute('src') || image.getAttribute('srcset'));
    await Promise.race([
      Promise.all(images.map((image) => (image.complete ? undefined : new Promise((done) => (image.onload = image.onerror = done))))),
      pause(8000),
    ]);
    const loaded = (frame: HTMLIFrameElement) => {
      try {
        const doc = frame.contentDocument;
        return !doc || (doc.readyState === 'complete' && (doc.location.href !== 'about:blank' || !frame.getAttribute('src')));
      } catch {
        return true;
      }
    };
    for (let waited = 0; waited < 30_000 && ![...document.querySelectorAll('iframe')].every(loaded); waited += 100) await pause(100);
    // A page that reveals an iframe in its load handler misses the event when the frame loads
    // before the handler is attached, and then shows nothing. Every loaded frame says so again.
    for (const frame of document.querySelectorAll('iframe')) frame.dispatchEvent(new Event('load'));
    window.scrollTo(0, 0);
    await document.fonts.ready;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
}

export interface CaptureOptions {
  readonly config: Config;
  readonly url: string;
  readonly path: string;
  /** The route id, which decides the masks that apply. */
  readonly route: string;
  readonly shot: Shot;
  /** The regions to record. */
  readonly regions: readonly string[];
  /**
   * Also cut the image of a region that has a box and whose pixels no route claims today. A baseline
   * records what upstream drew, and the claim decides later what is judged.
   */
  readonly everyCrop?: boolean;
  /** Run before the page is measured, for the self-test. */
  readonly beforeMeasure?: (page: Page) => Promise<void>;
}

export type CaptureResult =
  | { readonly kind: 'captured'; readonly capture: Capture }
  /** The server answered with an error status, or sent the browser to another path. */
  | { readonly kind: 'absent'; readonly reason: string };

const samePath = (a: string, b: string) => (a.replace(/\/+$/, '') || '/') === (b.replace(/\/+$/, '') || '/');

export async function capture(browser: Browser, options: CaptureOptions): Promise<CaptureResult> {
  const { config, shot } = options;
  const viewport = config.viewports[String(shot.viewport)]!;
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: config.deviceScaleFactor,
    colorScheme: shot.scheme,
    reducedMotion: 'reduce',
    userAgent: userAgent(browser),
    locale: 'en-US',
    timezoneId: 'UTC',
  });
  try {
    // tsx names the functions it compiles with a helper that the page does not have.
    await context.addInitScript('globalThis.__name = globalThis.__name || ((value) => value);');
    // The upstream site reads `theme`, the local site `t0-color-scheme`. No `config` key, so the
    // package manager and install tabs show their defaults.
    await context.addInitScript((scheme) => {
      try {
        localStorage.removeItem('config');
        localStorage.setItem('theme', scheme);
        localStorage.setItem('t0-color-scheme', scheme);
        // The upstream create page opens a welcome dialog on a first visit, over a blurred page.
        localStorage.setItem('shadcn-create-welcome-dialog', 'true');
      } catch {
        // A page without storage keeps its default scheme, which colorScheme already sets.
      }
    }, shot.scheme);
    const page = await context.newPage();
    // Time starts at the same instant on every capture and then runs, so a page that prints today
    // prints the same day, and an animation driven by the clock still reaches its end.
    await page.clock.install({ time: new Date(config.clock) });
    const response = await page.goto(options.url, { waitUntil: 'load', timeout: 60_000 });
    if (response && response.status() >= 400) return { kind: 'absent', reason: `HTTP ${response.status()}` };
    await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => undefined);
    const landed = new URL(page.url()).pathname;
    if (!samePath(landed, options.path)) return { kind: 'absent', reason: `the browser ended on ${landed}` };

    await page.addStyleTag({ content: FREEZE_CSS });
    await settle(page);
    // The scroll starts the lazy iframes (chart and block previews). Wait for each to load.
    await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined);
    for (const frame of page.frames()) {
      if (frame === page.mainFrame()) continue;
      await frame.waitForLoadState('load', { timeout: 30_000 }).catch(() => undefined);
      await frame.addStyleTag({ content: FREEZE_CSS }).catch(() => undefined);
    }
    await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined);
    if (page.frames().length > 1) await page.waitForTimeout(1000);
    await options.beforeMeasure?.(page);

    // Three screenshots in a row that are the same bytes mean the page has stopped changing.
    let same = 0;
    let previous = await page.screenshot({ animations: 'disabled', caret: 'hide' });
    for (let attempt = 0; attempt < 12 && same < 2; attempt++) {
      await page.waitForTimeout(400);
      const next = await page.screenshot({ animations: 'disabled', caret: 'hide' });
      same = next.equals(previous) ? same + 1 : 0;
      previous = next;
    }
    const stable = same >= 2;

    const facts = await page.evaluate(collect, {
      regions: Object.fromEntries(options.regions.map((name) => [name, config.regions[name]!.selector])),
      masks: Object.fromEntries(
        Object.entries(config.masks)
          .filter(([, mask]) => !mask.routes || mask.routes.includes(options.route))
          .map(([name, mask]) => [name, mask.selector]),
      ),
      colors: config.tokens.colors,
      lengths: config.tokens.lengths,
      properties: STYLE_PROPERTIES,
    });

    const crops: Record<string, Buffer> = {};
    for (const name of options.regions) {
      const region = facts.regions[name]!;
      const defined = config.regions[name]!;
      const wanted = defined.pixels || (options.everyCrop === true && defined.rect.length > 0);
      if (!wanted || !region.visible || !region.rect) continue;
      const clip = cropBox(region.rect, facts.page, config.thresholds.regionCropMaxHeight);
      if (clip) crops[name] = await page.screenshot({ fullPage: true, clip, animations: 'disabled', caret: 'hide' });
    }
    const dom: DomCapture = {
      url: options.url,
      path: options.path,
      capturedAt: new Date().toISOString(),
      viewport,
      scheme: shot.scheme,
      stable,
      ...facts,
    };
    return { kind: 'captured', capture: { dom, shot: previous, crops } };
  } finally {
    await context.close();
  }
}

/** The whole-pixel box a region is cut out with: inside the page, and no taller than the cap. */
export function cropBox(rect: Rect, page: DomCapture['page'], maxHeight: number): Rect | null {
  const x = Math.max(0, Math.floor(rect.x));
  const y = Math.max(0, Math.floor(rect.y));
  const right = Math.min(page.width, Math.ceil(rect.x + rect.width));
  const bottom = Math.min(page.height, Math.ceil(rect.y + rect.height), y + maxHeight);
  return right > x && bottom > y ? { x, y, width: right - x, height: bottom - y } : null;
}

/**
 * The part of `cropBox` that the element's own box paints. Chromium paints a box from the nearest
 * whole pixel of each edge, and `cropBox` cuts from the floor to the ceiling, so at a fractional
 * edge the crop holds one row or column that belongs to the neighbor.
 */
export function paintedBox(rect: Rect, page: DomCapture['page'], maxHeight: number): Rect | null {
  const crop = cropBox(rect, page, maxHeight);
  if (!crop) return null;
  const x = Math.max(crop.x, Math.round(rect.x));
  const y = Math.max(crop.y, Math.round(rect.y));
  const right = Math.min(crop.x + crop.width, Math.round(rect.x + rect.width));
  const bottom = Math.min(crop.y + crop.height, Math.round(rect.y + rect.height));
  // A box thinner than half a pixel paints no whole row, and the crop is all there is of it.
  return right > x && bottom > y ? { x, y, width: right - x, height: bottom - y } : crop;
}
