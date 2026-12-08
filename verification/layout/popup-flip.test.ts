// A menu and a select whose trigger sits near the bottom of the viewport, in Chromium, on the
// built docs app. ui-sdk measures a popup as the browser shows it and flips it above the trigger
// when it does not fit below. Content that renders after that is measured as an empty box, so the
// popup stays below, held to the room left by `max-h-(--available-height)`. jsdom lays nothing
// out, so K3 and K4 cannot see where a popup lands or how tall it is.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type Page } from '@playwright/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const VIEWPORT = { width: 390, height: 844 };
/** Room left under the trigger: less than any list here needs, more than ui-sdk's 8 px padding. */
const GAP = 20;
const TYPES: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

interface Seen {
  side: string | null;
  /** Whole pixels, relative to the viewport. */
  top: number;
  bottom: number;
  triggerTop: number;
  viewport: number;
  /** How much of the content the popup hides behind its own scrollbar. */
  hidden: number;
}

interface Case {
  route: string;
  trigger: string;
  role: 'menu' | 'listbox';
}

const MENU: Case = { route: '/view/dropdown-menu-example', trigger: 'Checkboxes', role: 'menu' };
const SELECT: Case = { route: '/view/select-example', trigger: 'Multiple selection', role: 'listbox' };
const LONG: Case = { route: '/view/select-example', trigger: 'Large list', role: 'listbox' };

describe('a popup whose trigger is near the bottom of the viewport', () => {
  let dir: string;
  let server: Server;
  let origin: string;
  let browser: Browser;

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 't0-popup-flip-'));
    for (const command of [['gen'], ['exec', 'ng', 'build', 'docs', '--output-path', dir]]) {
      const result = spawnSync('pnpm', command, { cwd: repo, encoding: 'utf8' });
      if (result.status !== 0) throw new Error(`HARNESS: pnpm ${command.join(' ')} failed:\n${result.stdout}\n${result.stderr}`);
    }
    const root = join(dir, 'browser');
    server = createServer((request, response) => {
      const path = normalize(join(root, decodeURIComponent(new URL(request.url!, 'http://localhost').pathname)));
      const file = path.startsWith(root) && extname(path) && existsSync(path) ? path : join(root, 'index.html');
      response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
      response.end(readFileSync(file));
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    browser = await chromium.launch();
  }, 300_000);

  afterAll(async () => {
    await browser?.close();
    server?.close();
    rmSync(dir, { recursive: true, force: true });
  });

  const trigger = (page: Page, { trigger }: Case) => page.getByRole('button', { name: trigger, exact: true }).or(page.getByRole('combobox', { name: trigger, exact: true }));

  /** The page with the trigger ending GAP pixels above the bottom of the viewport. */
  async function load(which: Case): Promise<Page> {
    const page = await browser.newPage({ viewport: VIEWPORT });
    await page.goto(origin + which.route, { waitUntil: 'networkidle' });
    const left = () => trigger(page, which).evaluate((el) => Math.round(innerHeight - el.getBoundingClientRect().bottom));
    await trigger(page, which).evaluate((el, gap) => scrollBy(0, el.getBoundingClientRect().bottom - innerHeight + gap), GAP);
    // A trigger on the first screen cannot scroll down to the edge, so the edge comes up to it.
    const spare = (await left()) - GAP;
    if (spare > 0) await page.setViewportSize({ width: VIEWPORT.width, height: VIEWPORT.height - spare });
    if ((await left()) !== GAP) throw new Error(`HARNESS: ${await left()} px are left under "${which.trigger}", not ${GAP}.`);
    return page;
  }

  /** Opens the popup and reads it once it has stopped moving. */
  async function open(page: Page, which: Case): Promise<Seen> {
    await trigger(page, which).click();
    const popup = page.locator(`[role=${which.role}]:popover-open`);
    await popup.waitFor();
    // The entrance animation starts a frame or two after the popup shows, and it moves and scales
    // the box, so the place comes from layout, which no transform changes.
    await popup.evaluate(async (el) => {
      await new Promise((frame) => requestAnimationFrame(() => requestAnimationFrame(frame)));
      await Promise.all(el.getAnimations().map((animation) => animation.finished));
    });
    const triggerTop = await trigger(page, which).evaluate((el) => Math.round(el.getBoundingClientRect().top));
    return popup.evaluate((el, triggerTop) => {
      const top = Math.round(parseFloat(getComputedStyle(el).top));
      return { side: el.getAttribute('data-side'), top, bottom: top + (el as HTMLElement).offsetHeight, triggerTop, viewport: innerHeight, hidden: el.scrollHeight - el.clientHeight };
    }, triggerTop);
  }

  async function close(page: Page, which: Case): Promise<void> {
    await page.keyboard.press('Escape');
    await page.locator(`[role=${which.role}]:popover-open`).waitFor({ state: 'detached' });
  }

  for (const which of [MENU, SELECT]) {
    it(`shows the ${which.role} of "${which.trigger}" whole above its trigger, on first open and on reopen`, async () => {
      const page = await load(which);
      try {
        for (const when of ['first open', 'reopen']) {
          const seen = await open(page, which);
          expect({ when, side: seen.side, hidden: seen.hidden }).toEqual({ when, side: 'top', hidden: 0 });
          expect(seen.top, when).toBeGreaterThanOrEqual(0);
          expect(seen.bottom, when).toBeLessThanOrEqual(seen.triggerTop);
          await close(page, which);
        }
      } finally {
        await page.close();
      }
    }, 30_000);
  }

  it('keeps a list longer than the viewport inside it and scrolling, on first open and on reopen', async () => {
    const page = await load(LONG);
    try {
      for (const when of ['first open', 'reopen']) {
        const seen = await open(page, LONG);
        expect(seen.hidden, when).toBeGreaterThan(0);
        expect(seen.top, when).toBeGreaterThanOrEqual(0);
        expect(seen.bottom, when).toBeLessThanOrEqual(seen.viewport);
        expect(seen.bottom - seen.top, when).toBeGreaterThan(seen.viewport / 2);
        await close(page, LONG);
      }
    } finally {
      await page.close();
    }
  }, 30_000);
});
