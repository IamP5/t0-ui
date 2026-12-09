// The property: a tab that cannot load a lazy file reloads once, to the address the visitor was going
// to, and shows its content when the files are there. When they are still missing, it says so, with
// a button, and does not reload again.
// The harm: a redeploy renames the lazy files, so a tab opened before it gets a 404 for each one it
// has not loaded yet. The page then drew its title and no preview, or the link did nothing. Only a
// browser loads the chunks of a build, so jsdom cannot see it.
// Set T0_DOCS_DIST to the `browser` folder of a docs build to check that build instead of a new one.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type Page } from '@playwright/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { serve, type Served } from '../../parity/lib/serve';
import { scaled } from '../../projects/registry/testing/timeouts';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const FRAME = '[data-slot="component-preview"]';
const previewsOf = (name: string) =>
  (readFileSync(join(repo, `projects/docs/content/components/${name}.md`), 'utf8').match(/^::preview\b/gm) ?? []).length;

interface Visit {
  readonly page: Page;
  /** How often the tab loaded a document after the first time. */
  reloads(): number;
  /** Follows a link of the open page, as the router does for a click. */
  follow(path: string): Promise<void>;
}

describe('a tab that was open before a redeploy, in Chromium', () => {
  let out: string | undefined;
  let served: Served;
  let browser: Browser;

  beforeAll(async () => {
    const run = (args: string[]) => {
      const result = spawnSync('pnpm', args, { cwd: repo, encoding: 'utf8' });
      if (result.status !== 0) throw new Error(`pnpm ${args.join(' ')} failed:\n${result.stdout}\n${result.stderr}`);
    };
    let dist = process.env['T0_DOCS_DIST'];
    if (!dist) {
      run(['gen']);
      out = mkdtempSync(join(tmpdir(), 't0-stale-build-'));
      run(['exec', 'ng', 'build', 'docs', '--output-path', out]);
      dist = join(out, 'browser');
    }
    served = await serve(resolve(dist));
    browser = await chromium.launch();
  }, scaled(600_000));

  afterAll(async () => {
    await browser?.close();
    await served?.close();
    if (out) rmSync(out, { recursive: true, force: true });
  });

  /**
   * Opens `start`, then answers 404 for every script the tab has not loaded yet. With `back`, the
   * scripts are there again from the first reload on, as they are for a tab that reloads into the
   * new build.
   */
  async function open(start: string, back: boolean): Promise<Visit> {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const loaded = new Set<string>();
    let documents = 0;
    let missing = false;
    page.on('request', (request) => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) {
        documents += 1;
        if (back && documents > 1) missing = false;
      }
    });
    await page.route('**/*.js', (route) => {
      const url = route.request().url();
      if (missing && !loaded.has(url)) return route.fulfill({ status: 404, body: 'not found' });
      loaded.add(url);
      return route.continue();
    });
    await page.goto(`${served.url}${start}`, { waitUntil: 'networkidle' });
    missing = true;
    return {
      page,
      reloads: () => documents - 1,
      follow: (path) =>
        page.evaluate((to) => {
          history.pushState({}, '', to);
          dispatchEvent(new PopStateEvent('popstate', { state: {} }));
        }, path),
    };
  }

  const drawn = (page: Page, want: number) =>
    page.waitForFunction(
      ({ selector, want }) => {
        const all = [...document.querySelectorAll(selector)];
        return all.length === want && all.every((frame) => frame.querySelector('[data-slot="preview"] > div > * > *'));
      },
      { selector: FRAME, want },
      { timeout: scaled(15_000) },
    );

  it('reloads once and draws every preview of the page the visitor went to', async () => {
    const visit = await open('/docs/components/button', true);
    await visit.follow('/docs/components/accordion');
    await drawn(visit.page, previewsOf('accordion'));
    expect(new URL(visit.page.url()).pathname).toBe('/docs/components/accordion');
    expect(visit.reloads()).toBe(1);
    await visit.page.close();
  }, scaled(60_000));

  it('says that the page did not load, with a button, when the files are still missing, and reloads once only', async () => {
    const visit = await open('/docs/components/button', false);
    await visit.follow('/docs/components/accordion');
    const error = visit.page.getByRole('alert').first();
    await error.waitFor({ state: 'visible', timeout: scaled(15_000) });
    await expect.poll(() => error.getByRole('button', { name: /reload/i }).isVisible()).toBe(true);
    // Long enough for a second reload to start, if one were coming.
    await visit.page.waitForTimeout(scaled(1_500));
    expect(visit.reloads()).toBe(1);
    expect(await visit.page.getByRole('alert').first().isVisible()).toBe(true);
    await visit.page.close();
  }, scaled(60_000));

  it('reloads once into a route whose chunk the tab could not load', async () => {
    const visit = await open('/docs/installation', true);
    await visit.follow('/colors');
    await visit.page.waitForFunction(() => location.pathname === '/colors' && !!document.querySelector('docs-colors-page'), undefined, {
      timeout: scaled(15_000),
    });
    expect(visit.reloads()).toBe(1);
    await visit.page.close();
  }, scaled(60_000));
});
