import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import {
  COPIED,
  DOCS_EXAMPLES,
  FRAMED,
  LANDING_EXAMPLES,
  MERGED,
  PAGE_STYLES,
  PREVIEW_DIR,
  SHARED,
  compileStyle,
  docsExamples,
  framed,
  pageSheetPath,
  pointed,
  pointedExample,
  previewIconSets,
  previewSources,
  previewStyleSheets,
  rheaPreviews,
  styleSheetPath,
  styleSource,
} from './create-preview';
import { DATA_LIBRARIES, iconSource, readIconData } from './icon-libraries';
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
      // What follows the style file is the theme's own steps, and no rule of a part.
      expect(styleSource(style, ROOT).split('layer(base);')[1]!.trim(), style).toMatch(new RegExp(`^@layer base \\{ \\.style-${style} \\{ [^{}]* \\} \\}$`));
    }
  });

  // The sheet is compiled with `@reference`, which writes no variable of the theme, and the docs app
  // writes only those its own pages use. rhea's card is `rounded-[min(var(--radius-4xl),24px)]`: with
  // no `--radius-4xl` the whole declaration is dropped and the card has square corners.
  it('writes each step of the theme that a rule of a style reads as a variable', () => {
    const steps = /var\(--((?:radius|shadow|tracking)-[\w-]+)/g;
    expect([...read(styleCssPath('rhea')).matchAll(steps)].map(([, name]) => name)).toContain('radius-4xl');
    for (const style of STYLES) {
      for (const page of [false, true]) {
        const source = styleSource(style, ROOT, page);
        const scales = source.slice(source.indexOf(`.style-${style} {`));
        for (const [, name] of read(styleCssPath(style)).matchAll(steps)) expect(scales, `${style} ${name}`).toContain(` --${name}: `);
      }
    }
    expect(styleSource('rhea', ROOT)).toContain('--radius-4xl: calc(var(--radius) * 2.6);');
  });

  // A page of ui.shadcn.com draws the built files, where cn() merged both names and the field
  // label keeps its own line. The later rule of the style file is Label's, so the page writes the
  // field label's again after it.
  it("writes the rule of a name that the part writes last, after the style file, for a page", () => {
    for (const style of STYLES) {
      const rules = createStyleMap(read(styleCssPath(style)));
      const source = styleSource(style, ROOT, true);
      for (const name of MERGED) {
        expect(rules.get(name), `${style} ${name}`).toBeDefined();
        const rule = `.style-${style} .${name} {\n    @apply ${rules.get(name)!.join(' ')};`;
        expect(source, `${style} ${name}`).toContain(rule);
        expect(source.indexOf(rule)).toBeGreaterThan(source.indexOf('layer(base);'));
        expect(styleSource(style, ROOT), `${style} ${name} in the preview`).not.toContain(rule);
      }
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
    for (const [path, text] of [...previewSources(ROOT), ...docsExamples(ROOT), ...previewIconSets(ROOT)]) expect(read(`${PREVIEW_DIR}/${path}`), path).toBe(text);
    const compiled = await compileStyle('rhea', ROOT);
    expect(read(`${PREVIEW_DIR}/${styleSheetPath('rhea')}`)).toBe(compiled);
    expect(compiled).toContain('@layer base{.style-rhea ');
    expect(compiled).not.toMatch(/@media \((min|max)-width:\d+rem\)/);
    for (const style of PAGE_STYLES) {
      const page = await compileStyle(style, ROOT, true);
      expect(read(`${PREVIEW_DIR}/${pageSheetPath(style)}`)).toBe(page);
      // A page measures a breakpoint against the window, as the style file writes it.
      expect(page).toContain('@media (min-width:40rem)');
      expect(page).not.toContain(FRAMED['(min-width:40rem)']);
    }
  });

  it('replaces a stylesheet with old rules, also one that was written while its style file changed', async () => {
    const root = mkdtempSync(join(tmpdir(), 't0-create-preview-'));
    try {
      for (const path of ['projects/registry/src/styles', 'projects/docs/src/shared.css']) cpSync(join(ROOT, path), join(root, path), { recursive: true });
      symlinkSync(join(ROOT, 'node_modules'), join(root, 'node_modules'));
      const sheet = styleSheetPath('nova');
      const compiled = (await previewStyleSheets(root)).get(sheet)!;
      const [first, ...rest] = compiled.split('\n');
      expect(rest.join('\n')).toContain('.cn-button');
      mkdirSync(join(root, PREVIEW_DIR, dirname(sheet)), { recursive: true });
      // Its first line is right and its rules are not.
      writeFileSync(join(root, PREVIEW_DIR, sheet), [first, ...rest].join('\n').replaceAll('.cn-button', '.cn-old'));
      expect((await previewStyleSheets(root)).get(sheet)).toBe(compiled);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('the icons the preview of the create page draws', () => {
  const files = previewSources(ROOT);
  const sets = previewIconSets(ROOT);
  /** Every `'<tabler> <hugeicons> <phosphor> <remixicon>'` a file of the tree names an icon by. */
  const named = [...files.values()].flatMap((text) => [...text.matchAll(/(?:\*previewIcon="'|named\(\w+, ')([\w ]+)'/g)].map((match) => match[1]!.split(' ')));

  it('draws an icon that has names as a pair, and leaves a file shadcn ships with Lucide alone', () => {
    const select = files.get('ui/select/select.ts')!;
    expect(select).toContain(`<svg *previewLucide lucideChevronDown class="cn-select-trigger-icon pointer-events-none" />`);
    expect(select).toContain(`<svg *previewIcon="'IconSelector UnfoldMoreIcon CaretDownIcon RiArrowDownSLine'; let icon" [t0Icon]="icon" class="cn-select-trigger-icon pointer-events-none" />`);
    expect(select).toContain(`from '../../../preview-icons';`);
    expect(files.get('ui/spinner/spinner.ts')).toContain(`extends PreviewIconHost`);
    expect(files.get('blocks/sidebar-07/components/nav-user.ts')).toBe(pointed(read('projects/registry/src/blocks/sidebar-07/components/nav-user.ts'), 'blocks/sidebar-07/components/nav-user.ts'));
    expect(named.length).toBeGreaterThan(150);
    for (const names of named) expect(names).toHaveLength(DATA_LIBRARIES.length);
  });

  it.each(DATA_LIBRARIES.map((library, index) => [library, index] as const))('holds, for %s, the data of every icon a pair names, from the installed package', (library, index) => {
    const set = sets.get(`icons/${library}.ts`)!;
    const held = new Set([...set.matchAll(/^  (\w+): /gm)].map((match) => match[1]!));
    const wanted = new Set(named.map((names) => names[index]!));
    expect([...wanted].filter((name) => !held.has(name))).toEqual([]);
    expect([...held].filter((name) => !wanted.has(name))).toEqual([]);
    const first = [...held][0]!;
    expect(set).toContain(`  ${first}: ${JSON.stringify(readIconData(iconSource(ROOT, library, first)!))},`);
    // One file per library, and no file of the tree imports one: create/preview-icons.ts loads the chosen one.
    for (const [path, text] of files) expect(/icons\/(tabler|hugeicons|phosphor|remixicon)'/.test(text), path).toBe(false);
  });
});

describe('the demos a page of the docs app draws in rhea', () => {
  it("are the ones a `::preview` of the content draws with `style=\"rhea\"`", () => {
    const names = rheaPreviews(ROOT);
    expect(names).toContain('bubble-variants');
    expect(names).toContain('drawer');
    expect(names).not.toContain('button');
  });

  it('points an import of the registry into the tree with the names, and any other relative import back at its file', () => {
    const text = [
      `import { Bubble } from '@/components/ui/bubble/bubble';`,
      `import { cn } from '@/lib/utils';`,
      `import { GroupDemo } from './group-demo';`,
      `import { chat } from '../chat';`,
      `import { injectTranslation } from '../../docs/preview/language';`,
      `import { Component } from '@angular/core';`,
    ].join('\n');
    const copied = (path: string) => path === 'bubble/group-demo';
    expect(pointedExample(text, 'bubble/tooltip-demo.ts', copied).split('\n')).toEqual([
      `import { Bubble } from '../../ui/bubble/bubble';`,
      `import { cn } from '@/lib/utils';`,
      `import { GroupDemo } from './group-demo';`,
      `import { chat } from '../../../../examples/chat';`,
      `import { injectTranslation } from '../../../../docs/preview/language';`,
      `import { Component } from '@angular/core';`,
    ]);
  });

  it('copies each of them and the landing\'s, none reaching the nova tree, and indexes them by key', () => {
    const files = docsExamples(ROOT);
    const index = files.get(`${DOCS_EXAMPLES}/index.ts`)!;
    for (const name of [...rheaPreviews(ROOT), ...LANDING_EXAMPLES]) expect(index, name).toMatch(new RegExp(`^  '?${name}'?: \\(\\) => import\\('\\./`, 'm'));
    expect(files.get(`${DOCS_EXAMPLES}/bubble/variants-demo.ts`)).toContain(`from '../../ui/bubble/bubble'`);
    for (const [path, text] of files) expect(/from '@\/(components|blocks|examples)\//.test(text), path).toBe(false);
  });
});
