import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { COPIED, FRAMED, PREVIEW_DIR, SHARED, compileStyle, framed, pointed, previewSources, styleSheetPath, styleSource } from './create-preview';
import { STYLES, createStyleMap, styleCssPath } from './styles';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');

describe('the files the preview of the create page draws with', () => {
  it('points an import of another copied file into the copy and leaves the rest', () => {
    const text = [
      `import { Button } from '@/components/ui/button/button';`,
      `import { Example } from '@/components/example';`,
      `import { Card } from '../card/card';`,
      `import { cn } from '@/lib/utils';`,
      `import { override } from '../../lib/utils';`,
      `import { PREVIEW_CONTEXT } from '@/blocks/preview-context';`,
      `import { PREVIEW_CONTEXT as again } from '../preview-context';`,
      `const lazy = () => import('@/examples/tooltip-example');`,
      `import { Component } from '@angular/core';`,
    ].join('\n');
    expect(pointed(text, 'blocks/preview/index.ts').split('\n')).toEqual([
      `import { Button } from '../../ui/button/button';`,
      `import { Example } from '../../components/example';`,
      `import { Card } from '../card/card';`,
      `import { cn } from '@/lib/utils';`,
      `import { override } from '@/lib/utils';`,
      `import { PREVIEW_CONTEXT } from '@/blocks/preview-context';`,
      `import { PREVIEW_CONTEXT as again } from '@/blocks/preview-context';`,
      `const lazy = () => import('../../examples/tooltip-example');`,
      `import { Component } from '@angular/core';`,
    ]);
  });

  it('stops at an import it neither copies nor shares', () => {
    expect(() => pointed(`import { x } from '../../styles/tokens';`, 'ui/button/button.ts')).toThrow(/neither copies nor shares/);
    expect(() => pointed(`import { x } from './views-of-another-folder';`, 'views.ts', null)).toThrow(/may import by alias only/);
  });

  it('copies every authored file with its names, and holds one copy of a module two trees must share', () => {
    const files = previewSources(ROOT);
    for (const folder of COPIED) expect([...files.keys()].some((path) => path.startsWith(`${folder}/`)), folder).toBe(true);
    expect(files.get('ui/button/button.ts')).toBe(read('projects/registry/src/ui/button/button.ts'));
    expect(files.get('ui/button/button.ts')).toContain('cn-button');
    expect([...files.keys()].filter((path) => path.endsWith('.spec.ts'))).toEqual([]);
    for (const shared of Object.keys(SHARED)) expect(files.has(`${shared}.ts`), shared).toBe(false);
    // No copy reaches the nova tree, where `@/components/ui/*` points.
    for (const [path, text] of files) expect(/from '@\/(components|blocks|examples)\//.test(text.replace(/'@\/blocks\/preview-context'/g, `''`)), path).toBe(false);
    expect(files.get('views.ts')).toContain(`import('./blocks/preview-02/index')`);
  });

  it('compiles a style file into the base layer and gives the builder its fonts, shadows and tracking', () => {
    const source = styleSource('rhea', ROOT);
    expect(source).toContain(`@import '../../registry/src/styles/style-rhea.css' layer(base);`);
    for (const name of ['font-sans', 'font-heading', 'font-mono', 'shadow-md', 'tracking-normal']) expect(source, name).toContain(`--${name}: var(--${name});`);
  });

  // shadcn's FieldLabel renders its Label, so the `<label>` of ui.shadcn.com's preview has `cn-label`
  // and `cn-field-label`, and the later rule of the style file decides where the two disagree. The
  // part writes both names, so the style file alone draws that, and the preview adds no rule.
  it('adds no rule to a style file: a part that shadcn renders through another writes both names', () => {
    expect(read('projects/registry/src/ui/field/field.ts')).toMatch(/'cn-label [^']*',\s*'cn-field-label /);
    for (const style of STYLES) {
      const rules = createStyleMap(read(styleCssPath(style)));
      expect(rules.get('cn-label'), style).toBeDefined();
      expect(styleSource(style, ROOT).split('layer(base);')[1]!.trim(), style).toBe('');
    }
  });

  it('measures every breakpoint of a style against the preview, and stops at one it does not know', () => {
    const css = '@media (hover:hover){.a{color:red}}@media (min-width:40rem){.b{color:red}}@media (min-width:48rem){.c{color:red}}';
    expect(framed(css, 'rhea')).toBe(`@media (hover:hover){.a{color:red}}@media ${FRAMED['(min-width:40rem)']}{.b{color:red}}@media ${FRAMED['(min-width:48rem)']}{.c{color:red}}`);
    expect(() => framed('@media (min-width:64rem){.d{color:red}}', 'rhea')).toThrow(/FRAMED/);
    // create/frame.ts undoes the `md:` classes of the default block below the same window width.
    expect(FRAMED['(min-width:48rem)']).toBe('(min-width:1032px)');
    expect(read('projects/docs/src/app/create/frame.ts')).toContain('@media (width < 1032px)');
  });

  it('has written what the sources compile to. If not, run: pnpm gen', async () => {
    for (const [path, text] of previewSources(ROOT)) expect(read(`${PREVIEW_DIR}/${path}`), path).toBe(text);
    const compiled = await compileStyle('rhea', ROOT);
    expect(read(`${PREVIEW_DIR}/${styleSheetPath('rhea')}`)).toBe(compiled);
    expect(compiled).toContain('@layer base{.style-rhea ');
    expect(compiled).not.toMatch(/@media \((min|max)-width:\d+rem\)/);
  });
});
