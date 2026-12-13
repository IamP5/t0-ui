// The line variant's underline in Chromium. shadcn draws it as the selected tab's ::after; t0 draws
// one indicator that slides from tab to tab, placed from the --active-tab-* box ui-sdk writes. jsdom
// has no layout, so K3 and K4 cannot see where the indicator lands against shadcn's ::after.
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
const SOURCE = `${UI_DIR}/tabs/tabs.ts`;
const STYLES = 'projects/registry/src/styles';

const units = extractUnits(SOURCE, (path) => {
  try {
    return readFileSync(join(repo, path), 'utf8');
  } catch {
    return undefined;
  }
});
function classes(unit: string, ...segments: string[]): string {
  const found = units.find((u) => u.name === unit);
  const tokens = segments.flatMap((segment) => found?.segments[segment] ?? []).map((token) => token.token);
  if (!tokens.length) throw new Error(`HARNESS: ${SOURCE} has no ${unit} ${segments.join(', ')}.`);
  return tokens.join(' ');
}
const root = classes('Tabs', '');
const list = classes('tabsListVariants', 'base', 'variant=line');
const indicator = classes('tabsIndicatorVariants', 'base', 'variant=line');
const tab = classes('TabsTab', '');

const shadcn = JSON.parse(readFileSync(join(repo, 'projects/registry/shadcn-classes.json'), 'utf8'));
const shadcnUnderline: string = shadcn.components.tabs.parts.TabsTrigger.elements[0].tokens
  .filter((token: string) => token.includes('after:'))
  .join(' ');

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

describe('tabs line variant layout', () => {
  let dir: string;
  let css: string;
  let browser: Browser;

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 't0-tabs-'));
    writeFileSync(join(dir, 'probe.html'), `<div class="${[root, list, indicator, tab, shadcnUnderline].join(' ')}"></div>`);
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

  /** t0's indicator and shadcn's ::after on the same selected tab, in viewport pixels. */
  async function underlines(orientation: 'horizontal' | 'vertical', scheme: 'light' | 'dark'): Promise<{ t0: Box; shadcn: Box }> {
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    try {
      const tabs = ['Overview', 'Analytics', 'Reports']
        .map((label, i) => `<button class="${tab} ${shadcnUnderline}" data-orientation="${orientation}" ${i === 1 ? 'id="selected" data-selected' : ''}>${label}</button>`)
        .join('');
      await page.setContent(
        `<html class="${scheme === 'dark' ? 'dark' : ''}"><head><style>${css}</style></head><body style="padding: 40px">
           <div class="${root}" data-orientation="${orientation}" data-${orientation}>
             <div id="list" class="${list}" data-variant="line" data-orientation="${orientation}">
               ${tabs}
               <span id="indicator" class="${indicator}" data-slot="tabs-indicator" data-orientation="${orientation}" data-visible data-activation-direction="none"></span>
             </div>
           </div>
         </body></html>`,
      );
      return await page.evaluate(() => {
        const listEl = document.getElementById('list')!;
        const selected = document.getElementById('selected')!;
        const indicatorEl = document.getElementById('indicator')!;
        const l = listEl.getBoundingClientRect();
        const t = selected.getBoundingClientRect();
        const vars = {
          left: t.left - l.left - listEl.clientLeft,
          top: t.top - l.top - listEl.clientTop,
          width: t.width,
          height: t.height,
        };
        for (const [name, value] of Object.entries(vars)) indicatorEl.style.setProperty(`--active-tab-${name}`, `${value}px`);
        const i = indicatorEl.getBoundingClientRect();
        const after = getComputedStyle(selected, '::after');
        const s = getComputedStyle(selected);
        const padLeft = t.left + parseFloat(s.borderLeftWidth);
        const padTop = t.top + parseFloat(s.borderTopWidth);
        const padRight = t.right - parseFloat(s.borderRightWidth);
        const padBottom = t.bottom - parseFloat(s.borderBottomWidth);
        const width = parseFloat(after.width);
        const height = parseFloat(after.height);
        const left = after.left === 'auto' ? padRight - parseFloat(after.right) - width : padLeft + parseFloat(after.left);
        const top = after.top === 'auto' ? padBottom - parseFloat(after.bottom) - height : padTop + parseFloat(after.top);
        return {
          t0: { left: i.left, top: i.top, width: i.width, height: i.height },
          shadcn: { left, top, width, height },
        };
      });
    } finally {
      await page.close();
    }
  }

  it.each([
    ['horizontal', 'light'],
    ['horizontal', 'dark'],
    ['vertical', 'light'],
    ['vertical', 'dark'],
  ] as const)('draws the %s underline where shadcn draws its ::after, in %s', async (orientation, scheme) => {
    const { t0, shadcn: expected } = await underlines(orientation, scheme);
    for (const edge of ['left', 'top', 'width', 'height'] as const) {
      expect(t0[edge], `${edge}: t0 ${JSON.stringify(t0)}, shadcn ${JSON.stringify(expected)}`).toBeCloseTo(expected[edge], 0);
    }
  });
});
