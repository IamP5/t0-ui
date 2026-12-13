// The navigation menu's geometry in Chromium, under the classes its parts write. ui-sdk measures
// the open content and writes its size to the viewport as --viewport-width and --viewport-height,
// and writes the box of the open trigger to the indicator as --active-item-*. jsdom has no layout,
// so K3 and K4 cannot see a content that takes its size back from the viewport.
import { UI_DIR } from '../ui-dir';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser } from '@playwright/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { extractUnits } from '../class-tokens/extract';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const SOURCE = `${UI_DIR}/navigation-menu/navigation-menu.ts`;
const STYLES = 'projects/registry/src/styles';

const units = extractUnits(SOURCE, (path) => {
  try {
    return readFileSync(join(repo, path), 'utf8');
  } catch {
    return undefined;
  }
});
/** The classes a part binds to its host. */
function hostClasses(part: string): string {
  const tokens = units.find((unit) => unit.name === part)?.segments['']?.filter((token) => token.where === `${part}.classes`);
  if (!tokens?.length) throw new Error(`HARNESS: ${SOURCE} has no ${part}.classes.`);
  return tokens.map((token) => token.token).join(' ');
}
const root = hostClasses('NavigationMenu');
const viewport = hostClasses('NavigationMenuViewport');
const content = hostClasses('NavigationMenuContent');
const indicator = hostClasses('NavigationMenuIndicator');

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

describe('navigation menu layout', () => {
  let dir: string;
  let css: string;
  let browser: Browser;

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 't0-navigation-menu-'));
    writeFileSync(join(dir, 'probe.html'), `<div class="${[root, viewport, content, indicator].join(' ')}"></div>`);
    writeFileSync(
      join(dir, 'input.css'),
      [
        `@import "${join(repo, 'node_modules/tailwindcss/index.css')}" source(none);`,
        `@source "${join(dir, 'probe.html')}";`,
        ...['theme.css', 'motion.css', 'typeset.css'].map((file) => `@import "${join(repo, STYLES, file)}";`),
      ].join('\n'),
    );
    execFileSync('pnpm', ['exec', 'tailwindcss', '-i', join(dir, 'input.css'), '-o', join(dir, 'out.css')], { cwd: repo, stdio: 'pipe' });
    css = readFileSync(join(dir, 'out.css'), 'utf8');
    browser = await chromium.launch();
  }, 60_000);

  afterAll(async () => {
    await browser?.close();
    rmSync(dir, { recursive: true, force: true });
  });

  /** The boxes of every element with an id, relative to the navigation. */
  async function boxes(body: string): Promise<Record<string, Box>> {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    try {
      await page.setContent(`<style>${css}</style><nav id="nav" class="${root}" data-slot="navigation-menu">${body}</nav>`);
      return await page.evaluate(() => {
        const nav = document.getElementById('nav')!.getBoundingClientRect();
        const result: Record<string, Box> = {};
        for (const el of document.querySelectorAll<HTMLElement>('[id]')) {
          const rect = el.getBoundingClientRect();
          result[el.id] = { left: rect.left - nav.left, top: rect.top - nav.top, width: rect.width, height: rect.height };
        }
        return result;
      });
    } finally {
      await page.close();
    }
  }

  const panel = (size: string, inner: string) =>
    `<div id="viewport" class="${viewport}" data-slot="navigation-menu-viewport" data-open style="${size}">
       <div id="content" class="${content}" data-slot="navigation-menu-content" data-open>${inner}</div>
     </div>`;
  const links = '<ul style="width: 600px; height: 238px; margin: 0"></ul>';
  const sentence = '<p style="margin: 0; white-space: nowrap; width: max-content">A panel that sets no width of its own.</p>';

  it.each([
    ['the viewport still has the size of a smaller panel', '--viewport-width: 208px; --viewport-height: 116px'],
    ['the viewport still has the size of a larger panel', '--viewport-width: 900px; --viewport-height: 500px'],
    ['the viewport has no size yet', ''],
  ])('gives the content its own size when %s', async (_, size) => {
    const { content: box } = await boxes(panel(size, links));
    // 600 by 238 of links and the content's own p-1 on each side.
    expect({ width: box!.width, height: box!.height }).toEqual({ width: 608, height: 246 });
  });

  it('gives a content with no width of its own the width of its text, not of the viewport', async () => {
    const measured = await boxes(`${panel('--viewport-width: 120px; --viewport-height: 30px', sentence)}<div style="position: absolute"><div id="alone" style="padding: 4px">${sentence}</div></div>`);
    expect(measured['content']!.width).toBe(measured['alone']!.width);
    expect(measured['content']!.width).toBeGreaterThan(120);
  });

  it('puts the content at the corner of the viewport, so two contents overlap while one gives way', async () => {
    const measured = await boxes(
      `<div id="viewport" class="${viewport}" data-open style="--viewport-width: 608px; --viewport-height: 246px">
         <div id="leaving" class="${content}" data-closed>${links}</div>
         <div id="entering" class="${content}" data-open>${links}</div>
       </div>`,
    );
    expect(measured['viewport']).toMatchObject({ width: 608, height: 246 });
    for (const id of ['leaving', 'entering']) {
      expect(measured[id]!.left).toBe(measured['viewport']!.left);
      expect(measured[id]!.top).toBe(measured['viewport']!.top);
    }
  });

  it('puts the indicator under the item ui-sdk names, as wide as the item', async () => {
    const { indicator: box } = await boxes(
      `<ul style="width: 255px; height: 36px; margin: 0"></ul>
       <div id="indicator" class="${indicator}" data-visible style="--active-item-left: 58px; --active-item-width: 95px"></div>`,
    );
    expect(box).toEqual({ left: 58, top: 36, width: 95, height: 6 });
  });
});
