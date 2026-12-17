// The trees of components, one per style: each holds every component, leaves no `cn-*` name in
// one, and type-checks. A style that has no rule for a name the source writes is listed here, so
// that a new gap shows in a diff.
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { scaled } from '../projects/registry/testing/timeouts';
import { SPEC_STYLE, SOURCE_UI_DIR, STYLES, createStyleMap, treeUiDir, type StyleName } from './styles';
import { KEPT, inline, transformStyle } from './style-transform';
import { moved, syncTrees, writeTree } from './style-trees';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const components = readdirSync(join(ROOT, SOURCE_UI_DIR), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

/**
 * Names the source writes that a style's file has no rule for. Such a name leaves nothing in the
 * tree of that style. A name is here because shadcn's style has no rule for it, or because the
 * house table and the patches leave its rule empty: nova's `cn-trace-collapsible-content` held
 * `duration-200` alone.
 */
const NO_RULE: Readonly<Record<StyleName, readonly string[]>> = {
  t0: ['cn-alert-dialog-footer', 'cn-calendar-caption', 'cn-input-group-button-size-sm', 'cn-tabs-trigger-ui-sdk', 'cn-trace-collapsible-content'],
  vega: [
    'cn-accordion',
    'cn-alert-dialog-footer',
    'cn-calendar-caption',
    'cn-code-block-copy-button',
    'cn-input-group-button-size-sm',
    'cn-tabs-trigger-ui-sdk',
    'cn-trace-collapsible-content',
  ],
  nova: ['cn-accordion', 'cn-calendar-caption', 'cn-code-block-copy-button', 'cn-input-group-button-size-sm', 'cn-trace-collapsible-content'],
  maia: [
    'cn-alert-dialog-footer',
    'cn-calendar-caption',
    'cn-code-block-copy-button',
    'cn-input-group-button-size-sm',
    'cn-tabs-trigger-ui-sdk',
    'cn-trace-collapsible-content',
  ],
  lyra: [
    'cn-accordion',
    'cn-alert-dialog-footer',
    'cn-button-group-orientation-horizontal',
    'cn-button-group-orientation-horizontal-ui-sdk',
    'cn-button-group-orientation-vertical',
    'cn-button-group-orientation-vertical-ui-sdk',
    'cn-calendar-caption',
    'cn-carousel-next',
    'cn-carousel-previous',
    'cn-code-block-copy-button',
    'cn-dialog-footer',
    'cn-tabs-trigger-ui-sdk',
    'cn-trace-collapsible-content',
  ],
  mira: ['cn-alert-dialog-footer', 'cn-calendar-caption', 'cn-code-block-copy-button', 'cn-tabs-trigger-ui-sdk', 'cn-trace-collapsible-content'],
  luma: ['cn-alert-dialog-footer', 'cn-calendar-caption', 'cn-input-group-button-size-sm', 'cn-tabs-trigger-ui-sdk', 'cn-trace-collapsible-content'],
  rhea: ['cn-alert-dialog-footer', 'cn-calendar-caption', 'cn-input-group-button-size-sm', 'cn-tabs-trigger-ui-sdk', 'cn-trace-collapsible-content'],
  sera: [
    'cn-accordion',
    'cn-alert-dialog-footer',
    'cn-carousel-next',
    'cn-carousel-previous',
    'cn-code-block-copy-button',
    'cn-input-group-addon-align-inline-end',
    'cn-input-group-addon-align-inline-start',
    'cn-input-group-button-size-sm',
    'cn-tabs-trigger-ui-sdk',
    'cn-trace-collapsible-content',
  ],
};

describe('the trees of the styles', () => {
  const results = syncTrees();

  it('lists, for each style, the names of the source that the style has no rule for', () => {
    expect(Object.fromEntries(results.map((result) => [result.style, Object.keys(result.noRule).sort()]))).toEqual(NO_RULE);
  });

  it('holds every component in every tree, with no cn-* name left in a string but the hooks of the menu color', () => {
    const left: string[] = [];
    const names = (text: string) => (text.match(/(?<![\w-])cn-[a-z0-9]+(?:-[a-z0-9]+)*/g) ?? []).filter((name) => !KEPT.has(name));
    const hooks = new Map<string, Set<string>>();
    for (const style of STYLES) {
      for (const name of components) {
        const path = join(ROOT, treeUiDir(style), name, `${name}.ts`);
        if (!existsSync(path)) left.push(`${style}: ${name} is missing`);
        else {
          const text = readFileSync(path, 'utf8');
          const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
          const visit = (node: ts.Node): void => {
            if ((ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) && names(node.text).length > 0) left.push(`${style}: ${name}.ts keeps ${node.text.slice(0, 60)}`);
            node.forEachChild(visit);
          };
          visit(source);
          for (const hook of KEPT) if (text.includes(hook)) hooks.set(hook, new Set([...(hooks.get(hook) ?? []), `${style}/${name}`]));
        }
      }
    }
    expect(left).toEqual([]);
    // The hooks are in the five components shadcn writes them in and in mention-input, which draws the same popup, in every style, and both in each.
    const marked = STYLES.flatMap((style) => ['combobox', 'context-menu', 'dropdown-menu', 'mention-input', 'menubar', 'morph-select', 'select'].map((name) => `${style}/${name}`)).sort();
    expect([...KEPT].sort()).toEqual(['cn-menu-target', 'cn-menu-translucent']);
    for (const hook of KEPT) expect([...(hooks.get(hook) ?? [])].sort(), hook).toEqual(marked);
  });

  it('holds the specs and the meta.json files in the tree the tests and the registry read, and in no other', () => {
    for (const style of STYLES) {
      const specs = readdirSync(join(ROOT, treeUiDir(style), 'button')).filter((file) => file !== 'button.ts');
      expect(specs, style).toEqual(style === SPEC_STYLE ? ['button.meta.json', 'button.spec.ts', 'button.verify.spec.ts'] : []);
    }
  });

  it(
    'type-checks every component of every tree',
    () => {
      const config = ts.getParsedCommandLineOfConfigFile(join(ROOT, 'tsconfig.json'), { noEmit: true }, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => undefined })!;
      const roots = STYLES.flatMap((style) => components.map((name) => join(ROOT, treeUiDir(style), name, `${name}.ts`)));
      const program = ts.createProgram(roots, { ...config.options, noEmit: true, incremental: false, composite: false });
      const found = ts
        .getPreEmitDiagnostics(program)
        .filter((diagnostic) => diagnostic.file && !diagnostic.file.fileName.includes('/node_modules/'))
        .map((diagnostic) => `${diagnostic.file!.fileName.slice(ROOT.length + 1)}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`);
      expect(found).toEqual([]);
    },
    scaled(180_000),
  );

  // Why the specs, which run in the tree of one style, hold for the others: a style changes
  // nothing that a spec drives but the class tokens.
  it('differs from the source only in a string that holds a cn-* name, and in the path of an import', () => {
    const NAME = /(?<![\w-])cn-[a-z0-9]/;
    const textOf = (node: ts.Node) => (ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node) ? node.text : undefined);
    const leaves = (path: string): ts.Node[] => {
      const file = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
      const out: ts.Node[] = [];
      const visit = (node: ts.Node): void => {
        if (textOf(node) !== undefined || node.getChildCount(file) === 0) out.push(node);
        else node.getChildren(file).forEach(visit);
      };
      visit(file);
      return out;
    };
    const imported = (node: ts.Node) => ts.isImportDeclaration(node.parent) || ts.isExportDeclaration(node.parent);
    const differs: string[] = [];
    let named = 0;
    for (const style of STYLES) {
      for (const name of components) {
        const [source, tree] = [leaves(join(ROOT, SOURCE_UI_DIR, name, `${name}.ts`)), leaves(join(ROOT, treeUiDir(style), name, `${name}.ts`))];
        if (source.length !== tree.length) {
          differs.push(`${style}: ${name}.ts has ${tree.length} tokens, and the source ${source.length}`);
          continue;
        }
        source.forEach((node, index) => {
          const [was, is] = [textOf(node), textOf(tree[index]!)];
          if (node.kind !== tree[index]!.kind && was === undefined) differs.push(`${style}: ${name}.ts has another kind of token at ${node.getText().slice(0, 40)}`);
          else if (was === undefined ? node.getText() !== tree[index]!.getText() : was !== is && !NAME.test(was) && !imported(node)) differs.push(`${style}: ${name}.ts writes ${tree[index]!.getText().slice(0, 60)} for ${node.getText().slice(0, 60)}`);
          else if (was !== undefined && NAME.test(was)) named++;
        });
      }
    }
    expect(differs).toEqual([]);
    expect(named).toBeGreaterThan(STYLES.length * 300);
  });

  it('imports another component of its own tree, and the alias only in the tree the alias names', () => {
    const dialog = (style: StyleName) => readFileSync(join(ROOT, treeUiDir(style), 'alert-dialog/alert-dialog.ts'), 'utf8');
    expect(dialog(SPEC_STYLE)).toContain(`from '@/components/ui/button/button'`);
    expect(dialog('rhea')).toContain(`from '../button/button'`);
    expect(dialog('rhea')).not.toContain('@/components/ui/');
  });
});

describe('inline', () => {
  const style = new Map(Object.entries({ 'cn-a': ['rounded-lg', 'p-4', 'hover:bg-muted', 'leading-snug'], 'cn-b': ['p-2', 'shadow-md'] }));

  it('writes the tokens of a name before the tokens of the string', () => {
    expect(inline(['cn-a', 'flex'], style)).toEqual(['rounded-lg', 'p-4', 'hover:bg-muted', 'leading-snug', 'flex']);
  });

  it('lets a token of the string replace a token of the rule that sets the same property in the same state', () => {
    expect(inline(['cn-a', 'p-0', 'bg-muted'], style)).toEqual(['rounded-lg', 'hover:bg-muted', 'leading-snug', 'p-0', 'bg-muted']);
  });

  it('keeps a line height of the rule beside a font size of the string, behind it', () => {
    expect(inline(['cn-a', 'text-sm'], style)).toEqual(['rounded-lg', 'p-4', 'hover:bg-muted', 'text-sm', 'leading-snug']);
  });

  it('lets the later of two names win, and writes a token both have once', () => {
    expect(inline(['cn-a', 'cn-b'], style)).toEqual(['rounded-lg', 'hover:bg-muted', 'leading-snug', 'p-2', 'shadow-md']);
    expect(inline(['cn-b', 'shadow-md'], style)).toEqual(['p-2', 'shadow-md']);
  });

  it('leaves nothing for a name with no rule', () => {
    expect(inline(['cn-none', 'flex'], style)).toEqual(['flex']);
    expect(inline(['cn-none'], style)).toEqual([]);
  });
});

describe('transformStyle', () => {
  const style = createStyleMap(`.style-x { .cn-part { @apply rounded-lg p-4; } .cn-icon { @apply [&_svg:not([class*='size-'])]:size-4; } }`);
  const file = 'projects/registry/src/ui/part/part.ts';
  const component = (classes: string) =>
    `import { Directive } from '@angular/core';\nimport { cn } from '@/lib/utils';\n// cn-part is the name of the look.\n@Directive({ selector: '[t0Part]', host: { '[class]': 'classes' } })\nexport class Part {\n  protected readonly classes = ${classes};\n}\n`;

  it('replaces a name in a host class, a cn() argument and a const, and leaves a comment alone', () => {
    expect(transformStyle(component(`cn('cn-part flex', 'gap-2')`), file, style)).toBe(component(`cn('rounded-lg p-4 flex', 'gap-2')`));
    expect(transformStyle(`export const shared = 'cn-part flex';\n`, file, style)).toBe(`export const shared = 'rounded-lg p-4 flex';\n`);
  });

  it('closes a string with " when a token of the rule holds a single quote', () => {
    expect(transformStyle(component(`cn('cn-icon flex')`), file, style)).toBe(component(`cn("[&_svg:not([class*='size-'])]:size-4 flex")`));
  });

  it('stops at a name no class position reads', () => {
    expect(() => transformStyle(component(`cn('flex')`).replace('export class', `const data = { slot: 'cn-part' };\nexport class`), file, style)).not.toThrow();
    expect(() => transformStyle(component('`flex ${"cn-part"}`'), file, style)).not.toThrow();
  });
});

describe('writeTree', () => {
  it('writes a file only when it changed, and deletes what the source no longer has', () => {
    const root = mkdtempSync(join(tmpdir(), 't0-style-trees-'));
    try {
      const write = (path: string, text: string) => {
        mkdirSync(dirname(join(root, path)), { recursive: true });
        writeFileSync(join(root, path), text);
      };
      write('projects/registry/src/styles/style-nova.css', '.style-nova { .cn-part { @apply rounded-lg; } }');
      write('src/ui/part/part.ts', `import { mount } from '../../../testing/mount';\nexport const part = 'cn-part flex';\n`);
      write('src/ui/part/part.spec.ts', `import { mount } from '../../../testing/mount';\n`);
      write('src/ui/gone/gone.ts', `export const gone = 'flex';\n`);
      expect(writeTree('nova', root, 'src/ui', 'out/deep/nova/ui')).toMatchObject({ files: 3, written: 3, deleted: 0 });
      expect(readFileSync(join(root, 'out/deep/nova/ui/part/part.ts'), 'utf8')).toBe(`import { mount } from '../../../../../testing/mount';\nexport const part = 'rounded-lg flex';\n`);
      rmSync(join(root, 'src/ui/gone'), { recursive: true });
      expect(writeTree('nova', root, 'src/ui', 'out/deep/nova/ui')).toMatchObject({ files: 2, written: 0, deleted: 1 });
      expect(existsSync(join(root, 'out/deep/nova/ui/gone'))).toBe(false);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('writes a relative import that leaves the ui folder again from the new place', () => {
    expect(moved(`import { a } from '../../../testing/a';\nimport { b } from '../button/button';\nimport { c } from './c';\n`, 'projects/registry/src/ui/x/x.ts', 'projects/registry/styles/ui-sdk-nova/ui/x/x.ts', 'nova')).toBe(
      `import { a } from '../../../../testing/a';\nimport { b } from '../button/button';\nimport { c } from './c';\n`,
    );
  });
});
