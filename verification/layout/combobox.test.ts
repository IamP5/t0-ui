// A combobox opened by a button, in Chromium, on the built docs app. Its search input is inside
// the list, so it can take focus only once the browser shows the popover. The browser focuses an
// `autofocus` element at that moment and scrolls it into view, before ui-sdk has placed the list.
// jsdom shows no popover, moves no focus on `autofocus` and lays nothing out, so K3 and K4 cannot
// see where focus goes or whether the page moves.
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
const ROUTE = '/docs/components/combobox';
const TYPES: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

interface Seen {
  scrollY: number;
  focused: string | null;
  query: string | undefined;
  options: string[];
}

describe('combobox opened by a button', () => {
  let dir: string;
  let server: Server;
  let origin: string;
  let browser: Browser;

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 't0-combobox-'));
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

  /** The lab's combobox, with the page scrolled so that a jump to the top would show. */
  async function open(): Promise<{ page: Page; start: number }> {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.goto(origin + ROUTE, { waitUntil: 'networkidle' });
    const trigger = page.getByRole('button', { name: 'Country', exact: true });
    await trigger.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const start = await page.evaluate(() => Math.round(scrollY));
    if (start < 200) throw new Error(`HARNESS: the page is scrolled to ${start}, too near the top to show a jump.`);
    return { page, start };
  }

  const see = (page: Page): Promise<Seen> =>
    page.evaluate(() => ({
      scrollY: Math.round(scrollY),
      focused: document.activeElement?.getAttribute('aria-label') ?? null,
      query: document.querySelector<HTMLInputElement>('input[aria-label="Search countries"]')?.value,
      options: [...document.querySelectorAll<HTMLElement>('[role=option]')].filter((option) => option.checkVisibility()).map((option) => option.textContent!.trim()),
    }));

  for (const [how, press] of [
    ['a click', (page: Page) => page.getByRole('button', { name: 'Country', exact: true }).click()],
    ['Enter', async (page: Page) => (await page.getByRole('button', { name: 'Country', exact: true }).focus(), await page.keyboard.press('Enter'))],
  ] as const) {
    it(`takes what is typed after ${how}, keeps the page where it is, and gives focus back on Escape`, async () => {
      const { page, start } = await open();
      try {
        await press(page);
        await page.keyboard.type('ja');
        expect(await see(page)).toEqual({ scrollY: start, focused: 'Search countries', query: 'ja', options: ['Japan'] });
        await page.keyboard.press('Escape');
        await expect.poll(async () => (await see(page)).focused).toBe('Country');
        expect((await see(page)).scrollY).toBe(start);
      } finally {
        await page.close();
      }
    }, 30_000);
  }

  // A key that follows the press in the next task must land in the input, so focus cannot wait
  // for a timer or a frame.
  it('has focus in the search input by the end of the click', async () => {
    const { page, start } = await open();
    try {
      const focused = await page.getByRole('button', { name: 'Country', exact: true }).evaluate((el) => {
        (el as HTMLElement).click();
        return document.activeElement?.getAttribute('aria-label');
      });
      expect(focused).toBe('Search countries');
      expect((await see(page)).scrollY).toBe(start);
    } finally {
      await page.close();
    }
  }, 30_000);
});
