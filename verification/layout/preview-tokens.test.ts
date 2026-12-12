// The property: a bare route (/preview/:name, /view/:name) draws in the stock preset, every token
// of the registry theme at the value the theme gives it, in light and dark, for the page and for
// an overlay in the top layer. A site route keeps the docs site's own values.
// The harm: site-tokens.css loads on every route. Let in on a bare route, it turns the charts of
// a block blue, its text and primary buttons pure black, and its dark accent lighter, where
// shadcn's preview pages draw the preset. jsdom resolves no cascade, so it sees none of this.
//
// The docs app's real stylesheet is compiled here, and Chromium resolves it. The page spec in
// projects/docs/src/app/pages/preview proves that a bare route sets the attribute and removes it.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser } from '@playwright/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { STOCK_PRESET_ATTRIBUTE } from '../../projects/docs/src/app/pages/preview/stock-preset';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const DOCS_STYLES = 'projects/docs/src/content.css';
const THEME = 'projects/registry/src/styles/theme.css';

/** The tokens the registry theme sets on `:root`, read from the generated file. */
function themeTokens(): string[] {
  const css = readFileSync(join(repo, THEME), 'utf8');
  const block = /:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
  const names = [...block.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((match) => match[1]);
  if (names.length < 30) throw new Error(`${THEME} sets ${names.length} tokens on :root, and the stock preset has over 30.`);
  return names;
}

type Scheme = 'light' | 'dark';
type Tokens = Record<string, string>;

describe('the tokens a route of the docs app draws with', () => {
  const names = themeTokens();
  let dir: string;
  let browser: Browser;
  let docsCss: string;
  let stockCss: string;

  function compile(input: string, output: string): string {
    execFileSync('pnpm', ['exec', 'tailwindcss', '-i', input, '-o', join(dir, output)], { cwd: repo, stdio: 'pipe' });
    return readFileSync(join(dir, output), 'utf8');
  }

  /** The value of each token on `<html>` and on an open popover, which sits in the top layer. */
  async function read(css: string, scheme: Scheme, bare: boolean, extra: string[] = []): Promise<{ root: Tokens; overlay: Tokens }> {
    const page = await browser.newPage();
    const attributes = [scheme === 'dark' ? 'class="dark"' : '', bare ? STOCK_PRESET_ATTRIBUTE : ''].join(' ');
    await page.setContent(`<!doctype html><html ${attributes}><head><style>${css}</style></head><body><div popover id="overlay">menu</div></body></html>`);
    const result = await page.evaluate((tokens) => {
      const overlay = document.getElementById('overlay')!;
      overlay.showPopover();
      const values = (element: Element) => {
        const style = getComputedStyle(element);
        return Object.fromEntries(tokens.map((token) => [token, style.getPropertyValue(token).trim()]));
      };
      return { root: values(document.documentElement), overlay: values(overlay) };
    }, [...names, ...extra]);
    await page.close();
    return result;
  }

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 't0-preview-tokens-'));
    docsCss = compile(join(repo, DOCS_STYLES), 'docs.css');
    writeFileSync(
      join(dir, 'stock.css'),
      [`@import "${join(repo, 'node_modules/tailwindcss/index.css')}" source(none);`, `@import "${join(repo, THEME)}";`].join('\n'),
    );
    stockCss = compile(join(dir, 'stock.css'), 'stock-out.css');
    browser = await chromium.launch();
  }, 120_000);

  afterAll(async () => {
    await browser?.close();
    rmSync(dir, { recursive: true, force: true });
  });

  it.each<Scheme>(['light', 'dark'])('gives a bare route every token of the stock preset in %s', async (scheme) => {
    const stock = await read(stockCss, scheme, false);
    const bare = await read(docsCss, scheme, true);

    expect(Object.values(stock.root).every((value) => value !== '')).toBe(true);
    expect(bare.root).toEqual(stock.root);
    expect(bare.overlay).toEqual(stock.root);
  });

  it('gives a bare route the greys, the near-black text and the dark accent of the stock preset', async () => {
    const light = (await read(docsCss, 'light', true)).root;
    const dark = (await read(docsCss, 'dark', true)).root;

    expect(light['--chart-1']).toBe('oklch(0.87 0 0)');
    expect(light['--foreground']).toBe('oklch(0.145 0 0)');
    expect(light['--primary']).toBe('oklch(0.205 0 0)');
    expect(light['--accent']).toBe('oklch(0.97 0 0)');
    expect(dark['--chart-1']).toBe('oklch(0.87 0 0)');
    expect(dark['--foreground']).toBe('oklch(0.985 0 0)');
    expect(dark['--primary']).toBe('oklch(0.922 0 0)');
    expect(dark['--accent']).toBe('oklch(0.269 0 0)');
  });

  it('keeps the tokens that only the site defines on a bare route', async () => {
    const extra = ['--selection', '--surface', '--code', '--destructive-foreground'];
    for (const scheme of ['light', 'dark'] as const) {
      const bare = (await read(docsCss, scheme, true, extra)).root;
      const site = (await read(docsCss, scheme, false, extra)).root;
      for (const token of extra) {
        expect(bare[token], `${token} in ${scheme}`).not.toBe('');
        expect(bare[token], `${token} in ${scheme}`).toBe(site[token]);
      }
    }
  });

  it("keeps the docs site's own values on a site route", async () => {
    const light = await read(docsCss, 'light', false, ['--color-blue-300']);
    const dark = await read(docsCss, 'dark', false, ['--color-blue-300']);

    expect(light.root['--chart-1']).toBe(light.root['--color-blue-300']);
    expect(light.root['--chart-1']).not.toBe('');
    expect(light.root['--foreground']).toBe('oklch(0% 0 0)');
    expect(light.root['--primary']).toBe('oklch(0% 0 0)');
    expect(light.root['--accent']).toBe('oklch(0.97 0 0)');
    expect(dark.root['--chart-1']).toBe(dark.root['--color-blue-300']);
    expect(dark.root['--foreground']).toBe('oklch(0.985 0 0)');
    expect(dark.root['--primary']).toBe('oklch(0.922 0 0)');
    expect(dark.root['--accent']).toBe('oklch(0.371 0 0)');
    expect(dark.overlay['--accent']).toBe('oklch(0.371 0 0)');
  });
});
