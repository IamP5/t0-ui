import { readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { createHighlight } from './gen-docs';
import { exampleFiles, renderExampleSources, renderExamplesIndex, type ExampleFile } from './gen-examples';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const file = (path: string, selector: string, className: string): ExampleFile => ({
  path,
  text: `@Component({ selector: '${selector}', template: '' })\nexport class ${className} {}`,
});

describe('renderExamplesIndex', () => {
  const index = renderExamplesIndex([
    file('button-lab.ts', 'docs-button-lab', 'ButtonLab'),
    file('button/outline-demo.ts', 'docs-button-outline-demo', 'ButtonOutlineDemo'),
    file('button-demo.ts', 'docs-button-demo', 'ButtonDemo'),
    file('alert-dialog-demo.ts', 'docs-alert-dialog-demo', 'AlertDialogDemo'),
    { path: 'example-page.ts', text: '' },
  ]);

  it('lists a demo with its source and its lab', () => {
    expect(index).toContain(
      [
        `  button: {`,
        `    component: () => import('./button-demo').then((m) => m.ButtonDemo),`,
        `    source: () => import('../docs/generated/examples/button').then((m) => m.code),`,
        `    lab: () => import('./button-lab').then((m) => m.ButtonLab),`,
        `  },`,
      ].join('\n'),
    );
  });

  it('keys a variant demo by folder and file, and keeps it out of the component names', () => {
    expect(index).toContain(`  'button-outline': {\n    component: () => import('./button/outline-demo').then((m) => m.ButtonOutlineDemo),`);
    expect(index).toContain(`componentNames: readonly ExampleName[] = ['alert-dialog', 'button'];`);
  });

  it('does not depend on the order of the files', () => {
    const one = [file('b-demo.ts', 'docs-b-demo', 'BDemo'), file('a-demo.ts', 'docs-a-demo', 'ADemo')];
    expect(renderExamplesIndex(one)).toBe(renderExamplesIndex([...one].reverse()));
  });

  it('fails on a demo whose selector is not docs-<key>-demo', () => {
    expect(() => renderExamplesIndex([file('card-demo.ts', 'docs-cards-demo', 'CardDemo')])).toThrow(
      /card-demo\.ts: expected an exported component with selector 'docs-card-demo'/,
    );
  });

  it('fails on two files with one key', () => {
    const files = [
      file('button-group-demo.ts', 'docs-button-group-demo', 'ButtonGroupDemo'),
      file('button/group-demo.ts', 'docs-button-group-demo', 'GroupDemo'),
    ];
    expect(() => renderExamplesIndex(files)).toThrow(/the key "button-group" is already taken/);
  });

  it('fails on a lab with no demo', () => {
    expect(() => renderExamplesIndex([file('card-lab.ts', 'docs-card-lab', 'CardLab')])).toThrow(/no card-demo\.ts/);
  });
});

describe('renderExampleSources', () => {
  it('writes one module for each demo, by key, with its source as written and as highlighted lines', async () => {
    const demo = file('button/outline-demo.ts', 'docs-button-outline-demo', 'ButtonOutlineDemo');
    const sources = renderExampleSources([file('button-lab.ts', 'docs-button-lab', 'ButtonLab'), file('button-demo.ts', 'docs-button-demo', 'ButtonDemo'), demo], await createHighlight());
    expect([...sources.keys()]).toEqual(['button.ts', 'button-outline.ts']);

    const module = sources.get('button-outline.ts')!;
    expect(module).toContain('projects/docs/src/app/examples/button/outline-demo.ts');
    const code = JSON.parse(module.slice(module.indexOf('= {') + 2, module.lastIndexOf(';'))) as { lang: string; text: string; lines: string[] };
    expect(code.lang).toBe('ts');
    expect(code.text).toBe(demo.text);
    expect(code.lines).toHaveLength(2);
    expect(code.lines[1]).toMatch(/^<span style="--shiki-light:#[0-9A-F]{6};--shiki-dark:#[0-9A-F]{6}">export<\/span>/);
  });
});

describe('the index for this repo', () => {
  const index = renderExamplesIndex(exampleFiles(ROOT));

  it('has a demo and a lab for every component', () => {
    for (const name of readdirSync(join(ROOT, 'projects/registry/src/ui'))) {
      expect(index).toContain(`import('./${name}-demo')`);
      expect(index).toContain(`import('./${name}-lab')`);
    }
  });
});
