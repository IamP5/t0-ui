// The motion files of `@/lib` and `motion.css` in a real browser, one engine after the other.
//
//   describeMotion('t0Presence', 'presence', ({ open }) => {
//     it('fades in', async () => {
//       const page = await open({ motion: 'subtle' });
//       …
//     });
//   });
//
// The page is `pages/<name>.ts`, an Angular app that puts itself on `window.app`. It is compiled with
// the options of the docs app, bundled, and drawn with the stylesheets a user gets. README.md says
// how to write one.
//
// Chromium has to be there, as for the other browser tests. WebKit and Firefox run when Playwright's
// copy is installed. When one is not, its tests are skipped, with a line on stderr.
// T0_MOTION_ENGINES names the engines to run instead, for example `chromium,webkit`.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NgtscProgram, readConfiguration } from '@angular/compiler-cli';
import { chromium, firefox, webkit, type Browser, type BrowserContext, type BrowserType, type Page } from '@playwright/test';
import ts from 'typescript';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { scaled } from '../../projects/registry/testing/timeouts';
import { install, type Probe } from './probe';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const PAGES = join(ROOT, 'verification/motion/pages');
const LIB = join(ROOT, 'projects/registry/src/lib');
const STYLES = join(ROOT, 'projects/registry/src/styles');
const ORIGIN = 'http://motion.test';

declare global {
  // What `probe.ts` puts on every page, and what a page puts there itself. Each test names the type of its `app`.
  var probe: Probe;
  var app: unknown;
}

// Engines -------------------------------------------------------------------------------------------

export type Engine = 'chromium' | 'webkit' | 'firefox';
const TYPES: Readonly<Record<Engine, BrowserType>> = { chromium, webkit, firefox };

/** The engines to run, and the ones Playwright has no copy of. */
function engines(): { readonly run: readonly Engine[]; readonly missing: readonly Engine[] } {
  const asked = process.env['T0_MOTION_ENGINES']?.split(',').map((name) => name.trim());
  if (asked) {
    const unknown = asked.filter((name) => !(name in TYPES));
    if (unknown.length) throw new Error(`T0_MOTION_ENGINES names ${unknown.join(', ')}. The engines are ${Object.keys(TYPES).join(', ')}.`);
    return { run: asked as Engine[], missing: [] };
  }
  const there = (engine: Engine) => engine === 'chromium' || existsSync(TYPES[engine].executablePath());
  const all = Object.keys(TYPES) as Engine[];
  return { run: all.filter(there), missing: all.filter((engine) => !there(engine)) };
}

// Build ---------------------------------------------------------------------------------------------

export interface Built {
  readonly js: string;
  readonly css: string;
}

interface Plugin {
  readonly name: string;
  setup(build: { onLoad(options: { filter: RegExp }, load: (file: { path: string }) => object | undefined): void }): void;
}
// The esbuild that Angular's builder bundles the docs app with. The repo has no dependency of its own on it.
const esbuild = createRequire(createRequire(import.meta.url).resolve('@angular/build/package.json'))('esbuild') as {
  build(options: object): Promise<{ readonly outputFiles: readonly { readonly text: string }[] }>;
};

/** The script of the page at `entry`, type-checked with strict templates. */
async function bundle(entry: string): Promise<string> {
  const { options } = readConfiguration(join(ROOT, 'projects/docs/tsconfig.spec.json'));
  Object.assign(options, { noEmit: false, strictTemplates: true, incremental: false, composite: false, declaration: false, sourceMap: false });
  const host = ts.createCompilerHost(options);
  const program = new NgtscProgram([entry], options, host);
  const problems = [
    ...program.getTsSyntacticDiagnostics(),
    ...program.getTsSemanticDiagnostics(),
    ...program.getNgStructuralDiagnostics(),
    ...program.getNgSemanticDiagnostics(),
  ];
  if (problems.length) throw new Error(`HARNESS: ${relative(ROOT, entry)} does not compile:\n${ts.formatDiagnostics(problems, host)}`);
  const compiled = new Map<string, string>();
  program.emit({
    emitCallback: ({ program: source, customTransformers }) =>
      source.emit(
        undefined,
        (_name, text, _mark, _error, files) => files?.forEach((file) => compiled.set(file.fileName, text)),
        undefined,
        false,
        customTransformers,
      ),
  });

  const sources: Plugin = {
    name: 'compiled-sources',
    setup(build) {
      build.onLoad({ filter: /\.ts$/ }, ({ path }) => {
        const contents = compiled.get(path);
        return contents === undefined ? undefined : { contents, loader: 'js', resolveDir: dirname(path) };
      });
    },
  };
  // Each of the 1,700 icons of this file would be finished as the page loads, which takes three seconds.
  // Here an icon is finished when it is first drawn.
  const icons: Plugin = {
    name: 'lazy-icons',
    setup(build) {
      build.onLoad({ filter: /lucide-angular\.mjs$/ }, ({ path }) => {
        const declared = /static ɵcmp = (i0\.ɵɵngDeclareComponent\([\s\S]*?\n\t\}\));/g;
        const lazy = "static get ɵcmp() { const value = $1; Object.defineProperty(this, 'ɵcmp', { value }); return value; }";
        return { contents: readFileSync(path, 'utf8').replace(declared, lazy), loader: 'js', resolveDir: dirname(path) };
      });
    },
  };
  const result = await esbuild.build({
    // The packages of Angular and ui-sdk are published half compiled. Angular's compiler finishes them in the page.
    stdin: { contents: `import '@angular/compiler'; import ${JSON.stringify(entry)};`, resolveDir: ROOT },
    tsconfig: join(ROOT, 'tsconfig.json'),
    plugins: [sources, icons],
    bundle: true,
    write: false,
    format: 'esm',
    logLevel: 'silent',
    define: { ngDevMode: 'true', ngServerMode: 'false' },
  });
  return result.outputFiles[0]!.text;
}

/** The stylesheets of the registry, with the utilities `sources` use and the ones in `classes`. */
export function compileCss(sources: readonly string[], classes: readonly string[] = []): string {
  const dir = mkdtempSync(join(tmpdir(), 't0-motion-'));
  try {
    const probe = join(dir, 'probe.html');
    writeFileSync(probe, classes.join('\n'));
    writeFileSync(
      join(dir, 'input.css'),
      [
        `@import "${join(ROOT, 'node_modules/tailwindcss/index.css')}" source(none);`,
        ...[probe, ...sources].map((source) => `@source "${source}";`),
        ...['theme.css', 'motion.css', 'typeset.css'].map((file) => `@import "${join(STYLES, file)}";`),
      ].join('\n'),
    );
    execFileSync('pnpm', ['exec', 'tailwindcss', '-i', join(dir, 'input.css'), '-o', join(dir, 'out.css')], { cwd: ROOT, stdio: 'pipe' });
    return readFileSync(join(dir, 'out.css'), 'utf8');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** The page `pages/<name>.ts`. `sources` are more files whose classes it draws, from the repo root. */
export async function buildPage(name: string, sources: readonly string[] = []): Promise<Built> {
  const entry = join(PAGES, `${name}.ts`);
  return { js: await bundle(entry), css: compileCss([entry, `${LIB}/highlight.ts`, `${LIB}/text.ts`, ...sources.map((source) => join(ROOT, source))]) };
}

/**
 * A picture of the rows of the popup `id`: its box inside the border and the padding. The edge of the
 * popup is not a row. In Chromium on Linux a pixel of the round corner of its ring, in the dark theme, is
 * one level of 255 apart in a popup with a highlight, depending on the row the highlight is on.
 */
export async function rowsOf(page: Page, id: string): Promise<Buffer> {
  const clip = await page.evaluate((id) => {
    const popup = document.getElementById(id)!;
    const box = popup.getBoundingClientRect();
    const style = getComputedStyle(popup);
    const side = (edge: string) => parseFloat(style.getPropertyValue(`border-${edge}-width`)) + parseFloat(style.getPropertyValue(`padding-${edge}`));
    const [top, right, bottom, left] = ['top', 'right', 'bottom', 'left'].map(side) as [number, number, number, number];
    return { x: box.x + left, y: box.y + top, width: box.width - left - right, height: box.height - top - bottom };
  }, id);
  return page.screenshot({ clip });
}

// Pages ---------------------------------------------------------------------------------------------

export type MotionValue = 'none' | 'subtle' | 'default' | 'expressive' | 'reduced';

export interface OpenOptions {
  /** `data-motion` of the root. */
  readonly motion?: MotionValue;
  /** The reduced motion setting of the system. */
  readonly system?: 'reduce' | 'no-preference';
  /** `--motion-speed` of the root. 4 gives a busy machine time to see what is between the start and the end. */
  readonly speed?: number;
  readonly dir?: 'ltr' | 'rtl';
  readonly viewport?: { readonly width: number; readonly height: number };
  /** Runs in the page before the app starts, for a stub. */
  readonly before?: () => void;
  /** Markup in place of the app. The script of the page does not run. */
  readonly html?: string;
}

export interface Scope {
  readonly engine: Engine;
  open(options?: OpenOptions): Promise<Page>;
}

/** What draws the page: a name in `pages`, or a function for a test that needs no app. */
export type Source = string | (() => Built | Promise<Built>);

/**
 * One `describe` per engine over the page `source`. Each page `open` gives is closed after its test,
 * and an error in one fails it.
 */
export function describeMotion(title: string, source: Source, tests: (scope: Scope) => void): void {
  let built: Promise<Built> | undefined;
  const { run, missing } = engines();
  for (const engine of missing) {
    console.warn(`${title}: skipped in ${engine}, which is not installed. To install it: pnpm exec playwright install ${engine}`);
    it.skip(`${title}, in ${engine}, which is not installed`, () => {});
  }
  for (const engine of run) {
    describe(`${title}, in ${engine}`, { timeout: scaled(30_000) }, () => {
      let page: Built;
      let browser: Browser;
      let contexts: BrowserContext[] = [];
      let errors: string[] = [];

      beforeAll(async () => {
        page = await (built ??= Promise.resolve(typeof source === 'string' ? buildPage(source) : source()));
        // Chromium on Linux draws text with subpixel colors only where it knows the background under it is
        // opaque, so the text of a row on a highlight that is a layer of its own is gray where the same row
        // with its own background is in color. A test that compares the two in pixels would see the platform,
        // not the component. Chromium on macOS, and WebKit, never draw subpixel text.
        browser = await TYPES[engine].launch(engine === 'chromium' ? { args: ['--disable-lcd-text'] } : {});
      }, scaled(180_000));
      // Both take a moment alone. Vitest gives them 10s, which closing a browser passes on a busy machine.
      afterAll(() => browser?.close(), scaled(60_000));
      afterEach(async () => {
        const [closing, seen] = [contexts, errors];
        [contexts, errors] = [[], []];
        await Promise.all(closing.map((context) => context.close()));
        expect(seen, 'errors in the page').toEqual([]);
      }, scaled(60_000));

      const open = async ({ motion, system = 'no-preference', speed, dir = 'ltr', viewport = { width: 900, height: 700 }, before, html }: OpenOptions = {}) => {
        const context = await browser.newContext({ viewport, reducedMotion: system });
        contexts.push(context);
        const tab = await context.newPage();
        tab.on('pageerror', (error) => errors.push(error.message));
        tab.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
        const root = [`dir="${dir}"`, motion && `data-motion="${motion}"`, speed !== undefined && `style="--motion-speed: ${speed}"`].filter(Boolean).join(' ');
        const script = html === undefined ? '<script type="module" src="/page.js"></script>' : '';
        const body = `<!doctype html><html lang="en" ${root}><head><meta charset="utf-8"><link rel="icon" href="data:,"><style>${page.css}</style></head><body>${html ?? '<app-root></app-root>'}${script}</body></html>`;
        // A real address and not setContent: Firefox has no view transition on about:blank.
        await context.route(`${ORIGIN}/**`, (route) =>
          route.request().url().endsWith('.js')
            ? route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: page.js })
            : route.fulfill({ contentType: 'text/html; charset=utf-8', body }),
        );
        await context.addInitScript(install);
        if (before) await context.addInitScript(before);
        await tab.goto(`${ORIGIN}/`);
        if (html === undefined) await tab.waitForFunction(() => globalThis.app !== undefined, undefined, { timeout: scaled(15_000) });
        await tab.evaluate(() => probe.drawn());
        return tab;
      };
      tests({ engine, open });
    });
  }
}
