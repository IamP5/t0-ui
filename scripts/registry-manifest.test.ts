import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

import { ACCENTS, CHART_TOKENS, DEFAULT_PRESET, MOTION_LEVEL_SELECTOR, compileTheme } from '../packages/theme/src';
import { BLOCKS } from '../projects/docs/src/app/pages/blocks/blocks';
import {
  BLOCKS_DIR,
  COMPONENTS_DIR,
  EXAMPLES_DIR,
  LIB_DIR,
  UI_DIR,
  buildRegistry,
  classifyImport,
  deriveDependencies,
  fontItems,
  initStylesheet,
  parseImports,
  themeCss,
  themeItems,
  type RegistryItem,
} from './registry-manifest';

const URL = 'https://t0.test';
const VERSIONS = {
  '@ui-sdk/angular': '1.0.0',
  '@ui-sdk/core': '1.0.0',
  'class-variance-authority': '^0.7.1',
  clsx: '^2.1.1',
  'tailwind-merge': '^3.0.0',
};
const meta = (title: string) => JSON.stringify({ title, description: title[0].toLowerCase() });

function sourceTree(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 't0-registry-'));
  const all = {
    [`${LIB_DIR}/utils.ts`]: `import { clsx } from 'clsx';\nimport { twMerge } from 'tailwind-merge';\n`,
    [`${LIB_DIR}/utils.meta.json`]: meta('Utils'),
    'projects/registry/src/styles/motion.css': '',
    'projects/registry/src/styles/typeset.css': '',
    ...files,
  };
  for (const [path, content] of Object.entries(all)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return root;
}

const item = (items: readonly RegistryItem[], name: string) => items.find((i) => i.name === name)!;

describe('parseImports', () => {
  it('finds multi-line, type-only and side-effect imports', () => {
    const source = `
import {
  Dialog as DialogPrimitive,
} from '@ui-sdk/angular/dialog';
import type { ClassValue } from 'clsx';
import '@ui-sdk/core/layer.css';
export { cn } from '@/lib/utils';
`;
    expect(parseImports(source)).toEqual(['@ui-sdk/angular/dialog', 'clsx', '@ui-sdk/core/layer.css', '@/lib/utils']);
  });
});

describe('classifyImport', () => {
  it('maps registry paths, packages and local files', () => {
    expect(classifyImport('@/components/ui/button/button', 'f')).toEqual({ kind: 'registry', item: 'button' });
    expect(classifyImport('@/lib/utils', 'f')).toEqual({ kind: 'registry', item: 'utils' });
    expect(classifyImport('@/components/example', 'f')).toEqual({ kind: 'registry', item: 'example' });
    expect(classifyImport('@/blocks/preview-context', 'f')).toEqual({ kind: 'shared', path: `${BLOCKS_DIR}/preview-context.ts` });
    expect(classifyImport('@ui-sdk/angular/tabs', 'f')).toEqual({ kind: 'npm', packages: ['@ui-sdk/angular', '@ui-sdk/core'] });
    expect(classifyImport('class-variance-authority', 'f')).toEqual({ kind: 'npm', packages: ['class-variance-authority'] });
    expect(classifyImport('@angular/core', 'f')).toEqual({ kind: 'none' });
    expect(classifyImport('./dialog.html', 'f')).toEqual({ kind: 'none' });
  });

  it('rejects imports the CLI would not rewrite', () => {
    expect(() => classifyImport('../button/button', 'ui/dialog/dialog.ts')).toThrow(/leaves the component folder/);
    expect(() => classifyImport('@/registry/lib/utils', 'ui/dialog/dialog.ts')).toThrow(/not a form the shadcn CLI rewrites/);
  });
});

describe('deriveDependencies', () => {
  const known = new Set(['button', 'utils']);
  const file = (content: string) => [{ path: `${UI_DIR}/dialog/dialog.ts`, content }];

  it('pins npm packages and links registry items by URL', () => {
    const deps = deriveDependencies(
      file(
        `import { DialogPrimitive } from '@ui-sdk/angular/dialog';\nimport { buttonVariants } from '@/components/ui/button/button';\nimport { cn } from '@/lib/utils';\nimport { Component } from '@angular/core';`,
      ),
      'dialog',
      { url: URL, versions: VERSIONS },
      known,
    );
    expect(deps).toEqual({
      dependencies: ['@ui-sdk/angular@1.0.0', '@ui-sdk/core@1.0.0'],
      registryDependencies: [`${URL}/r/button.json`, `${URL}/r/utils.json`],
    });
  });

  it('fails on an import of an item that does not exist', () => {
    expect(() =>
      deriveDependencies(file(`import { X } from '@/components/ui/nope/nope';`), 'dialog', { url: URL, versions: VERSIONS }, known),
    ).toThrow(/"nope", which does not exist/);
  });

  it('fails on a package the repo does not depend on', () => {
    expect(() =>
      deriveDependencies(file(`import x from 'left-pad';`), 'dialog', { url: URL, versions: VERSIONS }, known),
    ).toThrow(/"left-pad", which is not in the root package.json/);
  });
});

describe('buildRegistry', () => {
  const button = `import { cva } from 'class-variance-authority';\nimport { cn } from '@/lib/utils';\n`;
  const dialog = `import { Dialog } from '@ui-sdk/angular/dialog';\nimport { buttonVariants } from '@/components/ui/button/button';\n`;

  it('makes one item per component folder, without specs or meta files, targeting the ui alias', () => {
    const root = sourceTree({
      [`${UI_DIR}/button/button.ts`]: button,
      [`${UI_DIR}/button/button.meta.json`]: meta('Button'),
      [`${UI_DIR}/button/button.spec.ts`]: `import { render } from '@testing-library/angular';`,
      [`${UI_DIR}/dialog/dialog.ts`]: dialog,
      [`${UI_DIR}/dialog/dialog.meta.json`]: meta('Dialog'),
      [`${UI_DIR}/dialog/dialog.html`]: '<ng-content />',
    });
    const { items } = buildRegistry({ root, url: URL, versions: VERSIONS });
    expect(item(items, 'dialog')).toMatchObject({
      type: 'registry:ui',
      title: 'Dialog',
      dependencies: ['@ui-sdk/angular@1.0.0', '@ui-sdk/core@1.0.0'],
      registryDependencies: [`${URL}/r/button.json`],
      files: [
        { path: `${UI_DIR}/dialog/dialog.html`, type: 'registry:ui', target: '@ui/dialog/dialog.html' },
        { path: `${UI_DIR}/dialog/dialog.ts`, type: 'registry:ui', target: '@ui/dialog/dialog.ts' },
      ],
    });
    expect(item(items, 'button').files).toHaveLength(1);
    expect(item(items, 'utils')).toMatchObject({ type: 'registry:lib', dependencies: ['clsx@^2.1.1', 'tailwind-merge@^3.0.0'] });
  });

  it('fails loudly for a component folder with no title and description', () => {
    const root = sourceTree({
      [`${UI_DIR}/button/button.ts`]: button,
      [`${UI_DIR}/button/button.meta.json`]: meta('Button'),
      [`${UI_DIR}/slider/slider.ts`]: button,
    });
    expect(() => buildRegistry({ root, url: URL, versions: VERSIONS })).toThrow(
      `${UI_DIR}/slider/slider.meta.json is missing. Create it`,
    );
  });

  it('ships init as a universal item that writes components.json and the stylesheet', () => {
    const root = sourceTree({ [`${UI_DIR}/button/button.ts`]: button, [`${UI_DIR}/button/button.meta.json`]: meta('Button') });
    const init = item(buildRegistry({ root, url: URL, versions: VERSIONS }).items, 'init');
    expect(init.type).toBe('registry:item');
    expect(init.files?.every((f) => f.type === 'registry:file' && f.target.startsWith('~/'))).toBe(true);
    expect(init.files?.map((f) => f.target)).toContain('~/components.json');
    // The default preset's font, as shadcn's registry:base item installs it through font-inter.
    expect(init.dependencies).toContain('@fontsource-variable/inter');
    expect(initStylesheet()).toContain('@import "@fontsource-variable/inter";');
    expect(initStylesheet()).toContain("--font-sans: 'Inter Variable', sans-serif;");
    // What the CLI writes for font-inter in an app that is not on Next.js, and the inherited
    // heading of buildRegistryBase (apps/v4/registry/config.ts).
    expect(initStylesheet()).toContain('--font-heading: var(--font-sans);');
    expect(initStylesheet()).toMatch(/ {2}html \{\n {4}@apply font-sans;\n {2}\}/);
  });
});

// shadcn's apps/v4/registry/fonts.ts over FONT_DEFINITIONS of apps/v4/lib/font-definitions.ts.
describe('fontItems', () => {
  const items = fontItems();

  it("has shadcn's body item and heading item of each of its 26 fonts, bodies first, in shadcn's order", () => {
    expect(items).toHaveLength(52);
    expect(items.slice(0, 3).map((i) => i.name)).toEqual(['font-geist', 'font-inter', 'font-noto-sans']);
    expect(items.slice(26, 28).map((i) => i.name)).toEqual(['font-heading-geist', 'font-heading-inter']);
    expect(items.at(-1)!.name).toBe('font-heading-instrument-serif');
    expect(new Set(items.map((i) => i.type))).toEqual(new Set(['registry:font']));
  });

  it("writes each item as shadcn's", () => {
    const find = (name: string) => items.find((i) => i.name === name);
    expect(find('font-inter')).toEqual({
      name: 'font-inter',
      title: 'Inter',
      type: 'registry:font',
      font: { family: "'Inter Variable', sans-serif", provider: 'google', variable: '--font-sans', subsets: ['latin'], import: 'Inter', dependency: '@fontsource-variable/inter' },
    });
    expect(find('font-jetbrains-mono')!.font).toMatchObject({ family: "'JetBrains Mono Variable', monospace", variable: '--font-mono', import: 'JetBrains_Mono' });
    expect(find('font-lora')!.font).toMatchObject({ family: "'Lora Variable', serif", variable: '--font-serif' });
    expect(find('font-heading-playfair-display')).toEqual({
      name: 'font-heading-playfair-display',
      title: 'Playfair Display (Heading)',
      type: 'registry:font',
      font: {
        family: "'Playfair Display Variable', serif",
        provider: 'google',
        variable: '--font-heading',
        subsets: ['latin'],
        import: 'Playfair_Display',
        dependency: '@fontsource-variable/playfair-display',
      },
    });
    expect(find('font-instrument-serif')!.font).toEqual({
      family: "'Instrument Serif', serif",
      provider: 'google',
      variable: '--font-serif',
      weight: ['400'],
      subsets: ['latin'],
      import: 'Instrument_Serif',
      dependency: '@fontsource/instrument-serif',
    });
  });

  it('names a package the repo has, so each font the create page draws is the one the item installs', () => {
    const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { devDependencies: Record<string, string> };
    for (const i of items) expect(pkg.devDependencies, i.name).toHaveProperty([i.font!.dependency]);
  });
});

describe('buildRegistry, beyond ui and lib', () => {
  const button = `import { cn } from '@/lib/utils';\n`;
  const base = {
    [`${UI_DIR}/button/button.ts`]: button,
    [`${UI_DIR}/button/button.meta.json`]: meta('Button'),
    [`${UI_DIR}/card/card.ts`]: button,
    [`${UI_DIR}/card/card.meta.json`]: meta('Card'),
    [`${COMPONENTS_DIR}/example.ts`]: button,
    [`${COMPONENTS_DIR}/example.meta.json`]: meta('Example'),
    [`${COMPONENTS_DIR}/example.spec.ts`]: '',
  };
  const block = {
    ...base,
    [`${BLOCKS_DIR}/context.ts`]: `import { InjectionToken } from '@angular/core';\n`,
    [`${BLOCKS_DIR}/context.spec.ts`]: '',
    [`${BLOCKS_DIR}/wall/wall.meta.json`]: meta('Wall'),
    [`${BLOCKS_DIR}/wall/index.ts`]: `import { First } from './cards/first';\nimport { Second } from './cards/second';\n`,
    [`${BLOCKS_DIR}/wall/index.spec.ts`]: '',
    [`${BLOCKS_DIR}/wall/cards/first.ts`]: `import { Button } from '@/components/ui/button/button';\nimport { CONTEXT } from '@/blocks/context';\n`,
    [`${BLOCKS_DIR}/wall/cards/first.spec.ts`]: `import '../../../testing/chart-layout';`,
    [`${BLOCKS_DIR}/wall/cards/second.ts`]: `import { Card } from '@/components/ui/card/card';\nimport { Example } from '@/components/example';\nimport { Dialog } from '@ui-sdk/angular/dialog';\n`,
  };
  const build = (files: Record<string, string>) => buildRegistry({ root: sourceTree(files), url: URL, versions: VERSIONS }).items;

  it('ships a block as its index, every card and the shared files they import, with the dependencies of all of them', () => {
    expect(item(build(block), 'wall')).toEqual({
      name: 'wall',
      type: 'registry:block',
      title: 'Wall',
      description: 'w',
      dependencies: ['@ui-sdk/angular@1.0.0', '@ui-sdk/core@1.0.0'],
      registryDependencies: ['button', 'card', 'example'].map((name) => `${URL}/r/${name}.json`),
      files: [
        { path: `${BLOCKS_DIR}/context.ts`, type: 'registry:block', target: '@components/context.ts' },
        { path: `${BLOCKS_DIR}/wall/cards/first.ts`, type: 'registry:block', target: '@components/wall/cards/first.ts' },
        { path: `${BLOCKS_DIR}/wall/cards/second.ts`, type: 'registry:block', target: '@components/wall/cards/second.ts' },
        { path: `${BLOCKS_DIR}/wall/index.ts`, type: 'registry:block', target: '@components/wall/index.ts' },
      ],
    });
  });

  it('fails when the index imports a card the block does not have', () => {
    const { [`${BLOCKS_DIR}/wall/cards/second.ts`]: _lost, ...rest } = block;
    expect(() => build(rest)).toThrow(`The wall block imports ${BLOCKS_DIR}/wall/cards/second.ts, which does not exist.`);
  });

  it('fails when a card imports a shared file or a ui item that does not exist', () => {
    const { [`${BLOCKS_DIR}/context.ts`]: _lost, ...rest } = block;
    expect(() => build(rest)).toThrow(`The wall block imports ${BLOCKS_DIR}/context.ts, which does not exist.`);
    const { [`${UI_DIR}/card/card.ts`]: _card, [`${UI_DIR}/card/card.meta.json`]: _meta, ...noCard } = block;
    expect(() => build(noCard)).toThrow(/imports registry item "card", which does not exist/);
  });

  it('makes one example item per file and one component item for the frame, under the components alias', () => {
    const items = build({
      ...base,
      [`${EXAMPLES_DIR}/button-example.ts`]: `import { Example } from '@/components/example';\nimport { Button } from '@/components/ui/button/button';\n`,
      [`${EXAMPLES_DIR}/button-example.meta.json`]: meta('Button'),
      [`${EXAMPLES_DIR}/button-example.spec.ts`]: '',
    });
    expect(item(items, 'button-example')).toMatchObject({
      type: 'registry:example',
      registryDependencies: [`${URL}/r/button.json`, `${URL}/r/example.json`],
      files: [{ path: `${EXAMPLES_DIR}/button-example.ts`, type: 'registry:example', target: '@components/button-example.ts' }],
    });
    expect(item(items, 'example')).toMatchObject({
      type: 'registry:component',
      registryDependencies: [`${URL}/r/utils.json`],
      files: [{ path: `${COMPONENTS_DIR}/example.ts`, type: 'registry:component', target: '@components/example.ts' }],
    });
  });

  it('fails when an example imports a shared block file, which only a block ships', () => {
    expect(() =>
      build({
        ...block,
        [`${EXAMPLES_DIR}/button-example.ts`]: `import { CONTEXT } from '@/blocks/context';\n`,
        [`${EXAMPLES_DIR}/button-example.meta.json`]: meta('Button'),
      }),
    ).toThrow(/"button-example" does not ship/);
  });

  it('fails when an item imports a file next to it that it does not ship, and says how to import it', () => {
    const lib = { [`${LIB_DIR}/policy.ts`]: '', [`${LIB_DIR}/policy.meta.json`]: meta('Policy'), [`${LIB_DIR}/spring.meta.json`]: meta('Spring') };
    const from = (specifier: string) => ({ ...base, ...lib, [`${LIB_DIR}/spring.ts`]: `import { policy } from '${specifier}';\n` });
    for (const specifier of ['./policy', './policy.ts']) {
      expect(() => build(from(specifier))).toThrow(
        `${LIB_DIR}/spring.ts: imports "${specifier}", which "spring" does not ship. Import ${LIB_DIR}/policy.ts as @/lib/policy.`,
      );
    }
    expect(item(build(from('@/lib/policy')), 'spring').registryDependencies).toEqual([`${URL}/r/policy.json`]);
    // A folder ships each of its files, so the parts of a component import each other.
    const split = { [`${UI_DIR}/card/card.ts`]: `import { CardTitle } from './card-title';\n`, [`${UI_DIR}/card/card.spec.ts`]: '' };
    expect(() => build({ ...base, ...split })).toThrow(/imports ".\/card-title", which "card" does not ship/);
    expect(item(build({ ...base, ...split, [`${UI_DIR}/card/card-title.ts`]: '' }), 'card').files).toHaveLength(2);
  });

  it('types a lib file named use-* as a hook and leaves it in lib, where its importers find it', () => {
    const items = build({ ...base, [`${LIB_DIR}/use-mobile.ts`]: '', [`${LIB_DIR}/use-mobile.meta.json`]: meta('Mobile') });
    expect(item(items, 'use-mobile')).toMatchObject({
      type: 'registry:hook',
      files: [{ path: `${LIB_DIR}/use-mobile.ts`, type: 'registry:lib', target: '@lib/use-mobile.ts' }],
    });
    expect(item(items, 'utils').type).toBe('registry:lib');
  });
});

// The repo's own sources. A block that loses a card file or a dependency fails here.
describe('the registry of this repo', () => {
  const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const { dependencies } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { dependencies: Record<string, string> };
  let items: readonly RegistryItem[];
  beforeAll(() => {
    items = buildRegistry({ root: ROOT, url: URL, versions: dependencies }).items;
  });
  const names = (type: RegistryItem['type']) => items.filter((i) => i.type === type).map((i) => i.name);
  const needs = (name: string) => item(items, name).registryDependencies?.map((url) => /\/r\/(.+)\.json$/.exec(url)![1]);

  it("holds shadcn's blocks, examples, example frame and hooks next to the ui items", () => {
    // Every block the blocks page shows, and no other.
    expect(names('registry:block').sort()).toEqual(BLOCKS.map(({ name }) => name).sort());
    expect(names('registry:example')).toEqual([
      'button-example',
      'dialog-example',
      'dropdown-menu-example',
      'select-example',
      'tabs-example',
      'tooltip-example',
    ]);
    expect(names('registry:component')).toEqual(['example']);
    expect(names('registry:hook')).toEqual(['use-highlighted-code', 'use-mobile']);
  });

  // A folder under src/ui is one ui item, whether shadcn has the name or not. The 62 names of
  // shadcn's map must all be there; a component of t0's own adds a folder and an item.
  it("holds one ui item per folder of src/ui, the 62 names of shadcn's map among them", () => {
    const folders = readdirSync(join(ROOT, UI_DIR), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
    const { components } = JSON.parse(readFileSync(join(ROOT, 'projects/registry/shadcn-map.json'), 'utf8')) as { components: Record<string, unknown> };
    const shadcn = Object.keys(components);
    expect(shadcn).toHaveLength(62);
    expect(names('registry:ui').sort()).toEqual(folders.sort());
    expect(shadcn.filter((name) => !names('registry:ui').includes(name))).toEqual([]);
  });

  it.each(['preview', 'preview-02'])('ships the index of %s, every card in its folder and the preview context', (name) => {
    const cards = readdirSync(join(ROOT, BLOCKS_DIR, name, 'cards')).filter((f) => f.endsWith('.ts') && !f.endsWith('.spec.ts'));
    expect(cards.length).toBeGreaterThan(30);
    expect(item(items, name).files?.map((f) => f.path)).toEqual(
      [`${BLOCKS_DIR}/preview-context.ts`, ...cards.map((f) => `${BLOCKS_DIR}/${name}/cards/${f}`), `${BLOCKS_DIR}/${name}/index.ts`].sort(),
    );
    const index = readFileSync(join(ROOT, BLOCKS_DIR, name, 'index.ts'), 'utf8');
    const drawn = [...index.matchAll(/from '\.\/cards\/([a-z0-9-]+)'/g)].map((m) => `${m[1]}.ts`);
    expect(drawn.length).toBeGreaterThan(30);
    expect(cards).toEqual(expect.arrayContaining(drawn));
  });

  // Derived from the imports. shadcn's own lists leave out items the cards import and name items no card imports.
  it('derives the dependencies of each block from its imports', () => {
    expect(needs('preview')).toEqual([
      'alert', 'alert-dialog', 'avatar', 'badge', 'button', 'button-group', 'card', 'chart', 'checkbox', 'combobox',
      'dialog', 'dropdown-menu', 'empty', 'field', 'input', 'input-group', 'item', 'kbd', 'native-select', 'popup',
      'progress', 'radio-group', 'select', 'separator', 'skeleton', 'slider', 'spinner', 'switch', 'table', 'tabs',
      'textarea', 'toggle-group', 'tooltip',
    ]);
    expect(needs('preview-02')).toEqual([
      'accordion', 'badge', 'breadcrumb', 'button', 'calendar', 'card', 'chart', 'checkbox', 'combobox',
      'dropdown-menu', 'empty', 'field', 'input', 'input-group', 'item', 'label', 'native-select', 'popup',
      'progress', 'radio-group', 'select', 'separator', 'sidebar', 'skeleton', 'slider', 'spinner', 'switch', 'table',
      'tabs', 'textarea', 'toggle-group',
    ]);
    expect(item(items, 'preview-02').dependencies).toContain(`qrcode-generator@${dependencies['qrcode-generator']}`);
  });
});

describe('themeCss', () => {
  it('carries a motion level under MOTION_LEVEL_SELECTOR and keeps non-colors out of light and dark', () => {
    const { cssVars, css } = themeCss({ ...DEFAULT_PRESET, motion: 'expressive' });
    expect(Object.keys(css[MOTION_LEVEL_SELECTOR] as object).every((k) => k.startsWith('--motion-'))).toBe(true);
    expect(Object.keys(cssVars.light).some((k) => k.startsWith('motion'))).toBe(false);
    expect(cssVars.theme['radius-sm']).toBe('calc(var(--radius) * 0.6)');
  });

  it('states the default level too, so installing it after another level resets the motion', () => {
    const subtle = themeCss({ ...DEFAULT_PRESET, motion: 'subtle' }).css[MOTION_LEVEL_SELECTOR] as Record<string, string>;
    const reset = themeCss({ ...DEFAULT_PRESET, accent: 'blue' }).css[MOTION_LEVEL_SELECTOR] as Record<string, string>;
    expect(Object.keys(reset).sort()).toEqual(Object.keys(subtle).sort());
    expect(reset['--motion-speed']).toBe('1');
  });
});

describe('themeItems', () => {
  it('draws the charts of a theme-<accent> item in the accent, and those of the default theme in the base color', () => {
    const items = new Map(themeItems().map((item) => [item.name, item]));
    const charts = (vars: Readonly<Record<string, string>> | undefined) => CHART_TOKENS.map((token) => vars?.[token]);
    const accents = ACCENTS.filter((accent) => accent !== DEFAULT_PRESET.accent);
    expect(accents).toContain('blue');
    for (const accent of accents) {
      const own = compileTheme({ ...DEFAULT_PRESET, accent, chartColor: accent });
      const { cssVars } = items.get(`theme-${accent}`)!;
      expect(charts(cssVars?.light), accent).toEqual(charts(own.light));
      expect(charts(cssVars?.dark), accent).toEqual(charts(own.dark));
    }
    expect(charts(items.get('theme-blue')?.cssVars?.light)).not.toEqual(charts(items.get('theme')?.cssVars?.light));
  });
});
