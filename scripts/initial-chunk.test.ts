import { UI_DIR } from '../verification/ui-dir';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

import { scaled } from '../projects/registry/testing/timeouts';
import { ALLOWED, buildDocs, checkInitial, readMetafile, report, type Metafile } from './initial-chunk';
import { linkProblem, readSheets, sizeProblem, supersetProblem, type Sheets } from './stylesheets';

const BUTTON = `${UI_DIR}/button/button.ts`;
const DIALOG = `${UI_DIR}/dialog/dialog.ts`;
const DEMO = 'projects/docs/src/app/examples/dialog-demo.ts';
const HEADER = 'projects/docs/src/app/site/site-header.ts';
const MAIN = 'projects/docs/src/main.ts';

const statically = (path: string) => ({ path, kind: 'import-statement' });
const lazily = (path: string) => ({ path, kind: 'dynamic-import' });
const bytes = (files: readonly string[]) => Object.fromEntries(files.map((file) => [file, { bytesInOutput: 100 }]));

/** A header that imports the button and the dialog, with the dialog in `dialogChunk`. */
function build(dialogChunk: 'main' | 'shared' | 'lazy'): Metafile {
  return {
    inputs: {
      [MAIN]: { imports: [statically(HEADER), lazily(DEMO)] },
      [HEADER]: { imports: [statically(BUTTON), dialogChunk === 'lazy' ? lazily(DIALOG) : statically(DIALOG)] },
      [BUTTON]: { imports: [] },
      [DIALOG]: { imports: [] },
      [DEMO]: { imports: [statically(DIALOG)] },
    },
    outputs: {
      'main.js': {
        entryPoint: MAIN,
        imports: [lazily('demo.js'), dialogChunk === 'shared' ? statically('shared.js') : lazily('dialog.js')],
        inputs: bytes(dialogChunk === 'main' ? [MAIN, HEADER, BUTTON, DIALOG] : [MAIN, HEADER, BUTTON]),
      },
      'shared.js': { imports: [], inputs: bytes(dialogChunk === 'shared' ? [DIALOG] : []) },
      'dialog.js': { imports: [], inputs: bytes(dialogChunk === 'lazy' ? [DIALOG] : []) },
      'demo.js': { imports: [statically('dialog.js')], inputs: bytes([DEMO]) },
    },
  };
}

const allowed = { [BUTTON]: 'The header draws it.' };

describe('checkInitial', () => {
  it('passes when the initial bundle holds only allowed components', () => {
    const check = checkInitial(build('lazy'), allowed);
    expect(check.leaks).toEqual([]);
    expect(check.stale).toEqual([]);
  });

  it('catches a component in main, and says how it got there', () => {
    const check = checkInitial(build('main'), allowed);
    expect(check.leaks).toEqual([{ file: DIALOG, bytes: 100, chain: [MAIN, HEADER, DIALOG] }]);
    expect(report(check)).toContain(`-> ${DIALOG}`);
  });

  it('catches a component in a chunk that main imports statically', () => {
    expect(checkInitial(build('shared'), allowed).leaks.map((leak) => leak.file)).toEqual([DIALOG]);
  });

  it('catches an example, not only a component', () => {
    const meta = build('lazy');
    const leaky: Metafile = { ...meta, outputs: { ...meta.outputs, 'main.js': { ...meta.outputs['main.js']!, inputs: bytes([MAIN, BUTTON, DEMO]) } } };
    expect(checkInitial(leaky, allowed).leaks.map((leak) => leak.file)).toEqual([DEMO]);
  });

  it('reports an allowed file that is no longer in the initial bundle', () => {
    expect(checkInitial(build('lazy'), { ...allowed, [DIALOG]: 'Once drawn by the header.' }).stale).toEqual([DIALOG]);
  });
});

describe('the docs app', () => {
  let meta: Metafile;
  let sheets: Sheets;

  // One build for the script and the stylesheets: each of them is what the initial bundle is made of.
  beforeAll(() => {
    ({ meta, sheets } = buildDocs((out) => ({ meta: readMetafile(out), sheets: readSheets(join(out, 'browser')) })));
  }, scaled(300_000));

  it('gives every allowed file a reason', () => {
    for (const reason of Object.values(ALLOWED)) expect(reason.length).toBeGreaterThan(20);
  });

  it('keeps registry components and examples out of its initial bundle', () => {
    const check = checkInitial(meta);
    expect(check.initial.size, 'the build put no source file in main').toBeGreaterThan(50);
    expect(check.leaks.length + check.stale.length, report(check)).toBe(0);
  });

  it('links the content sheet after the shell sheet', () => {
    expect(linkProblem(sheets.index)).toBeUndefined();
  });

  it('has a rule in the content sheet for every class of the shell sheet', () => {
    expect(supersetProblem(sheets.shell, sheets.content)).toBeUndefined();
  });

  it('keeps the content sheet under its limit', () => {
    expect(sizeProblem(sheets.content)).toBeUndefined();
  });
});
