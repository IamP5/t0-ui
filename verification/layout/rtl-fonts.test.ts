// The property: the right-to-left demos draw Arabic in Noto Sans Arabic and Hebrew in Noto Sans
// Hebrew, the files the docs build ships, as ui.shadcn.com does. A page with no Arabic or Hebrew
// text requests neither file, and a demo requests the Hebrew file only once it shows Hebrew.
// The harm: without the files, a demo draws in the local fallback, whose glyphs are not Noto's. A
// Noto face put where every page reaches it, or preloaded as upstream's next/font does, costs each
// reader up to 166 kB they never use. jsdom loads no font, so only a browser sees either.
// Set T0_DOCS_DIST to the `browser` folder of a docs build to check that build instead of a new one.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type Page } from '@playwright/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { serve, type Served } from '../../parity/lib/serve';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const NOTO = /noto-sans-(arabic|hebrew)-/;
const FAMILY = { ar: 'Noto Sans Arabic', he: 'Noto Sans Hebrew' } as const;
const OPTION = { ar: /Arabic/, he: /Hebrew/ } as const;
type Lang = keyof typeof FAMILY;

/** The Noto files a page requests from now on. */
function notoRequests(page: Page): string[] {
  const files: string[] = [];
  page.on('request', (request) => {
    const file = new URL(request.url()).pathname.split('/').pop()!;
    if (NOTO.test(file)) files.push(file);
  });
  return files;
}

/** The fonts Chromium drew the first button of the page's RTL preview with, and whether each is a web font. */
async function drawnWith(page: Page): Promise<string[]> {
  const button = page.locator('[data-slot="preview"][dir="rtl"] button').first();
  await button.evaluate((el) => el.setAttribute('data-font-probe', ''));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '[data-font-probe]' });
  const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
  await button.evaluate((el) => el.removeAttribute('data-font-probe'));
  await cdp.detach();
  return fonts.map((font) => `${font.familyName}${font.isCustomFont ? ' (web)' : ''}`);
}

describe('the fonts of the right-to-left demos in Chromium', () => {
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
      out = mkdtempSync(join(tmpdir(), 't0-rtl-fonts-'));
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

  it.each(['/docs/installation', '/docs/components'])('requests no Noto file on %s, which has no Arabic or Hebrew text', async (path) => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const requested = notoRequests(page);
    await page.goto(`${served.url}${path}`, { waitUntil: 'networkidle' });
    const text = await page.evaluate(() => document.body.innerText);
    await page.close();

    expect(text, 'the page draws Arabic or Hebrew, so it cannot show this').not.toMatch(/[֐-׿؀-ۿ]/);
    expect(requested).toEqual([]);
  }, 60_000);

  it('draws the button demo in Noto Sans Hebrew and Noto Sans Arabic once it switches to each', async () => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const requested = notoRequests(page);
    await page.goto(`${served.url}/docs/components/button`, { waitUntil: 'networkidle' });
    await page.locator('[data-slot="preview"][dir="rtl"] button').first().scrollIntoViewIfNeeded();
    expect(requested.filter((file) => file.includes('hebrew')), 'Hebrew before any Hebrew is drawn').toEqual([]);

    for (const lang of ['he', 'ar'] as const satisfies readonly Lang[]) {
      await page.locator('[data-name="language-selector"]').click();
      await page.getByRole('option', { name: OPTION[lang] }).click();
      await expect.poll(() => page.locator('[data-slot="preview"][dir="rtl"]').getAttribute('data-lang')).toBe(lang);
      const family = FAMILY[lang];
      await page.waitForFunction(
        (family) => [...document.fonts].some((face) => face.family.replace(/"/g, '') === family && face.status === 'loaded'),
        family,
        { timeout: 10_000 },
      );
      expect(requested.some((file) => file.startsWith(`noto-sans-${lang === 'ar' ? 'arabic-arabic' : 'hebrew-hebrew'}-`)), `${family} file`).toBe(true);
      expect(await drawnWith(page), `the fonts the ${lang} label is drawn with`).toContainEqual(expect.stringMatching(new RegExp(`^${family}.* \\(web\\)$`)));
    }
    await page.close();
  }, 60_000);
});
