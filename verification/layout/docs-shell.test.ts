// The property: an inset sidebar that a demo nests inside a docs page paints nothing on the docs shell around it.
// The harm: the shell is the registry SidebarProvider, whose `has-data-[variant=inset]:bg-sidebar` matches any
// inset sidebar below it, so /docs/components/sidebar turns the whole page bg-sidebar. jsdom computes no Tailwind.
import { UI_DIR } from '../ui-dir';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type Page } from '@playwright/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { override } from '../../projects/registry/src/lib/utils';
import { extractElements, extractUnits } from '../class-tokens/extract';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (path: string) => readFileSync(join(repo, path), 'utf8');
const SIDEBAR = 'rgb(1, 2, 3)';

/** The classes SidebarProvider writes on its own, read from the source as K2 reads them. */
function providerClasses(): string {
  const unit = extractUnits(`${UI_DIR}/sidebar/sidebar.ts`, read).find((each) => each.name === 'SidebarProvider');
  const tokens = (unit?.segments[''] ?? []).filter((token) => token.where === 'SidebarProvider.classes');
  if (tokens.length === 0) throw new Error('SidebarProvider.classes has no classes.');
  return tokens.map((token) => token.token).join(' ');
}

/** The classes the docs layout passes to its SidebarProvider. */
function shellClasses(): string {
  const shell = extractElements('projects/docs/src/app/docs/layout/docs-layout.ts', read).find((element) =>
    element.attributes.some(([name]) => name === 't0SidebarProvider'),
  );
  const tokens = shell?.classes.find((use) => use.attribute === 'class')?.tokens ?? [];
  if (tokens.length === 0) throw new Error('docs-layout.ts has no t0SidebarProvider with classes.');
  return tokens.map((token) => token.token).join(' ');
}

describe('the docs shell around a nested inset sidebar, laid out by Chromium', () => {
  let dir: string;
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 't0-docs-shell-'));
    const own = providerClasses();
    const inset = '<div data-slot="sidebar" data-variant="inset" class="h-10"></div>';
    const body = `<div id="shell" class="${override(own, shellClasses())}">${inset}</div><div id="plain" class="${own}">${inset}</div>`;
    writeFileSync(join(dir, 'probe.html'), body);
    writeFileSync(
      join(dir, 'input.css'),
      [
        `@import "${join(repo, 'node_modules/tailwindcss/index.css')}" source(none);`,
        `@source "${join(dir, 'probe.html')}";`,
        `@theme { --color-sidebar: ${SIDEBAR}; }`,
      ].join('\n'),
    );
    execFileSync('pnpm', ['exec', 'tailwindcss', '-i', join(dir, 'input.css'), '-o', join(dir, 'out.css')], { cwd: repo, stdio: 'pipe' });
    browser = await chromium.launch();
    page = await browser.newPage({ viewport: { width: 1280, height: 600 } });
    await page.setContent(`<!doctype html><style>${readFileSync(join(dir, 'out.css'), 'utf8')}</style>${body}`);
  }, 60_000);

  afterAll(async () => {
    await browser?.close();
    rmSync(dir, { recursive: true, force: true });
  });

  const background = (id: string) => page.evaluate((each) => getComputedStyle(document.getElementById(each)!).backgroundColor, id);

  it('paints a plain SidebarProvider bg-sidebar around an inset sidebar, as shadcn does', async () => {
    expect(await background('plain')).toBe(SIDEBAR);
  });

  it('leaves the docs shell unpainted around an inset sidebar', async () => {
    expect(await background('shell')).toBe('rgba(0, 0, 0, 0)');
  });
});
