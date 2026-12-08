// The property: on a fresh load of a docs page, a preview frame whose `previewClass` names a
// `theme-<name>` class draws in that theme: inside it `--primary` is the color theme-classes.css
// gives `.theme-<name>`, in light and in dark, and not the primary of the page around it.
// The harm: theme-classes.css is not in the site's stylesheet, so a frame that loads no rule for
// its class draws the bubbles of /docs/components/bubble in the site's primary, where
// ui.shadcn.com draws them blue, until the reader has opened /examples. jsdom resolves no
// cascade and loads no lazy chunk, so only a browser sees it.
// Set T0_DOCS_DIST to the `browser` folder of a docs build to check that build instead of a new one.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser } from '@playwright/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { serve, type Served } from '../../parity/lib/serve';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const content = join(repo, 'projects/docs/content/components');
const THEME_CLASSES = 'projects/docs/src/theme-classes.css';
const SCHEMES = ['light', 'dark'] as const;
type Scheme = (typeof SCHEMES)[number];

/** The component pages with a themed preview, and the themes each names. */
function themedPages(): { page: string; themes: string[] }[] {
  return readdirSync(content)
    .filter((file) => file.endsWith('.md'))
    .map((file) => {
      const previews = readFileSync(join(content, file), 'utf8').matchAll(/^::preview .*previewClass="([^"]*)"/gm);
      const themes = [...previews].flatMap(([, classes]) => classes.split(/\s+/).filter((name) => name.startsWith('theme-')));
      return { page: file.replace(/\.md$/, ''), themes: [...new Set(themes)] };
    })
    .filter(({ themes }) => themes.length);
}

/** The `--primary` theme-classes.css declares for a theme class: the dark rule in dark, when it has one. */
function declaredPrimary(theme: string, scheme: Scheme): string {
  const css = readFileSync(join(repo, THEME_CLASSES), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const primary = (selector: string) =>
    [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, head]) => head.trim() === selector)
      .map(([, , body]) => /--primary:\s*([^;]+);/.exec(body)?.[1].trim())
      .find(Boolean);
  const value = (scheme === 'dark' ? primary(`.dark .${theme}`) : undefined) ?? primary(`.${theme}`);
  if (!value) throw new Error(`${THEME_CLASSES} has no --primary for .${theme}`);
  return value;
}

/** Runs in the page. The color each themed preview area resolves `--primary` to, and the page's own. */
function drawn(expected: Record<string, string>) {
  const resolve = (parent: Element, color: string) => {
    const probe = parent.appendChild(document.createElement('div'));
    probe.style.backgroundColor = color;
    const computed = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return computed;
  };
  const areas = [...document.querySelectorAll<HTMLElement>('[data-slot="preview"] > div')];
  return {
    page: resolve(document.body, 'var(--primary)'),
    frames: areas.flatMap((area) =>
      [...area.classList]
        .filter((name) => name in expected)
        .map((theme) => ({ theme, primary: resolve(area, 'var(--primary)'), want: resolve(area, expected[theme]) })),
    ),
  };
}

describe('a preview frame with a theme class in Chromium', () => {
  let out: string | undefined;
  let served: Served;
  let browser: Browser;
  const pages = themedPages();

  beforeAll(async () => {
    const run = (args: string[]) => {
      const result = spawnSync('pnpm', args, { cwd: repo, encoding: 'utf8' });
      if (result.status !== 0) throw new Error(`pnpm ${args.join(' ')} failed:\n${result.stdout}\n${result.stderr}`);
    };
    let dist = process.env['T0_DOCS_DIST'];
    if (!dist) {
      run(['gen']);
      out = mkdtempSync(join(tmpdir(), 't0-preview-theme-'));
      run(['exec', 'ng', 'build', 'docs', '--output-path', out]);
      dist = join(out, 'browser');
    }
    served = await serve(resolve(dist));
    browser = await chromium.launch();
  }, 600_000);

  afterAll(async () => {
    await browser?.close();
    await served?.close();
    if (out) rmSync(out, { recursive: true, force: true });
  });

  it('finds the pages that theme a preview', () => {
    expect(pages.map(({ page }) => page)).toEqual(expect.arrayContaining(['attachment', 'bubble']));
  });

  describe.each(pages)('/docs/components/$page', ({ page: name, themes }) => {
    it.each(SCHEMES)('draws each themed frame in its theme on a fresh load, in %s', async (scheme) => {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: scheme });
      await context.addInitScript((scheme) => {
        localStorage.setItem('theme', scheme);
        localStorage.setItem('t0-color-scheme', scheme);
      }, scheme);
      const page = await context.newPage();
      await page.goto(`${served.url}/docs/components/${name}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-slot="preview"] > div');
      expect(await page.evaluate(() => document.documentElement.classList.contains('dark')), 'the page is in dark').toBe(scheme === 'dark');

      const expected = Object.fromEntries(themes.map((theme) => [theme, declaredPrimary(theme, scheme)]));
      const { page: sitePrimary, frames } = await page.evaluate(drawn, expected);
      await context.close();

      expect(frames.length, 'themed frames on the page').toBeGreaterThan(0);
      for (const frame of frames) {
        expect(frame.want, `${frame.theme} differs from the site's primary, so the frame can show it`).not.toBe(sitePrimary);
        expect(frame.primary, `--primary inside a ${frame.theme} frame`).toBe(frame.want);
      }
    }, 60_000);
  });
});
