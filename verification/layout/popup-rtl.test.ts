// Where a popup lands beside its trigger in right-to-left text, in Chromium, on the built docs
// app. ui-sdk reads the direction from the page, so `align="start"` is the trigger's right edge
// under `dir="rtl"`. Upstream's demos swap start and end by hand because Base UI does not, and a
// demo that copies the swap lands on the wrong edge. jsdom lays nothing out, so K4 cannot see it.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type Locator, type Page } from '@playwright/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const TYPES: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

interface Box {
  left: number;
  right: number;
}

interface Aligned {
  route: string;
  /** The accessible name of the trigger in the page's RTL demo, in Arabic, the language it starts in. */
  trigger: string;
  popup: string;
  /** The edge of the trigger the popup lines up with: start is the right edge in RTL. */
  edge: 'start' | 'end';
}

const ALIGNED: readonly Aligned[] = [
  { route: '/docs/components/breadcrumb', trigger: 'المكونات', popup: '[role=menu]', edge: 'start' },
  { route: '/docs/components/button-group', trigger: 'More Options', popup: '[role=menu]', edge: 'end' },
  { route: '/docs/components/navigation-menu', trigger: 'المكونات', popup: '[data-slot=navigation-menu-viewport]', edge: 'start' },
];

/** A side popup wider than the room on either side of its trigger at 390 px. */
const NARROW = [
  { route: '/docs/components/hover-card', trigger: 'نهاية السطر', popup: '[data-slot=hover-card-content]', how: 'hover' },
  { route: '/docs/components/popover', trigger: 'نهاية السطر', popup: '[data-slot=popover-content]', how: 'click' },
] as const;

describe('a popup in right-to-left text', () => {
  let dir: string;
  let server: Server;
  let origin: string;
  let browser: Browser;

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 't0-popup-rtl-'));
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

  const box = (target: Locator): Promise<Box> =>
    target.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return { left: Math.round(rect.left), right: Math.round(rect.right) };
    });

  /** Opens the popup and reads both boxes once its entrance animation has ended. */
  async function open(page: Page, which: { trigger: string; popup: string; how?: 'click' | 'hover' }): Promise<{ trigger: Box; popup: Box }> {
    const demo = page.locator('[data-slot=preview]').filter({ has: page.locator('[dir=rtl]') });
    const trigger = demo.getByRole('button', { name: which.trigger, exact: true }).or(demo.getByRole('link', { name: which.trigger, exact: true }));
    await (which.how === 'hover' ? trigger.hover() : trigger.click());
    const popup = page.locator(`${which.popup}:visible`);
    await popup.waitFor();
    await popup.evaluate(async (el) => {
      await new Promise((frame) => requestAnimationFrame(() => requestAnimationFrame(frame)));
      await Promise.all(el.getAnimations().map((animation) => animation.finished));
    });
    return { trigger: await box(trigger), popup: await box(popup) };
  }

  for (const which of ALIGNED) {
    it(`lines the RTL demo of ${which.route} up with the ${which.edge} edge of its trigger`, async () => {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      try {
        await page.goto(origin + which.route, { waitUntil: 'networkidle' });
        const seen = await open(page, which);
        const width = seen.popup.right - seen.popup.left;
        if (seen.trigger.right - width < 8 || seen.trigger.left + width > 1432) throw new Error(`HARNESS: the popup of ${which.route} has no room to line up with either edge.`);
        if (which.edge === 'start') expect(Math.abs(seen.popup.right - seen.trigger.right)).toBeLessThanOrEqual(1);
        else expect(Math.abs(seen.popup.left - seen.trigger.left)).toBeLessThanOrEqual(1);
      } finally {
        await page.close();
      }
    }, 30_000);
  }

  for (const which of NARROW) {
    const seen = async () => {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      try {
        await page.goto(origin + which.route, { waitUntil: 'networkidle' });
        return await open(page, which);
      } finally {
        await page.close();
      }
    };

    it(`has no room for the popup of ${which.route} on either side of its trigger at 390 px`, async () => {
      const { trigger, popup } = await seen();
      const width = popup.right - popup.left;
      expect(trigger.left).toBeLessThan(width);
      expect(390 - trigger.right).toBeLessThan(width);
    }, 30_000);

    // ui-sdk 0.1.0-beta.24 tries only the opposite side, so the popup leaves the window. Base UI moves it below.
    it.fails(`keeps the popup of ${which.route} inside a 390 px window`, async () => {
      const { popup } = await seen();
      expect(popup.left).toBeGreaterThanOrEqual(0);
      expect(popup.right).toBeLessThanOrEqual(390);
    }, 30_000);
  }
});
