import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { DEFAULT_PRESET, MOTION_LEVEL_SELECTOR } from '../packages/theme/src';
import {
  LIB_DIR,
  UI_DIR,
  buildRegistry,
  classifyImport,
  deriveDependencies,
  parseImports,
  themeCss,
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
