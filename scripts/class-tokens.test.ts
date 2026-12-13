// Tests of verification/class-tokens/extract.ts and of K2 on this repo. They live here because
// `pnpm test:packages` runs packages/** and scripts/** only.
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { beforeAll, describe, expect, it } from 'vitest';

import { run, type Sheets } from '../verification/class-tokens/check';
import { extract, type Read } from '../verification/class-tokens/extract';
import { themeRuled } from '../verification/class-tokens/preview-themes';
import { docsSheet, registrySheet } from '../verification/class-tokens/stylesheet';
import { UI_DIR } from '../verification/ui-dir';
import { IMPORT_BREAKS, LIB, breaksIn } from './class-imports.fixture';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const disk: Read = (path) => (existsSync(join(ROOT, path)) && statSync(join(ROOT, path)).isFile() ? readFileSync(join(ROOT, path), 'utf8') : undefined);

const read = (source: string) => extract('part.ts', (path) => (path === 'part.ts' ? source : undefined));
const tokens = (source: string) => read(source).tokens.map((token) => token.token);

const table = (wrap: string) => `
  const SIZES = { sm: 'h-8 px-3', lg: 'h-10 px-6' }${wrap};
  export const classes = (size: 'sm' | 'lg') => cn('flex', SIZES[size]);`;

describe('a lookup table in a class position', () => {
  it.for([
    ['a plain object', ''],
    ['as const', ' as const'],
    ['satisfies', ' satisfies Record<string, string>'],
    ['as const satisfies', ' as const satisfies Record<string, string>'],
    ['satisfies as const', ' satisfies Record<string, string> as const'],
  ])('reads every value of %s', ([, wrap]) => {
    const found = read(table(wrap!));
    expect(found.unread).toEqual([]);
    expect(found.tokens.map((token) => token.token)).toEqual(['flex', 'h-8', 'px-3', 'h-10', 'px-6']);
  });

  it('reads a table named by a property, as in SIZES.sm', () => {
    expect(tokens(`const SIZES = { sm: 'h-8' } as const satisfies Record<string, string>;\nconst c = cn(SIZES.sm);`)).toEqual(['h-8']);
  });

  it('still reports a table that is not an object of class strings', () => {
    const found = read(`const SIZES = pick() as const satisfies Record<string, string>;\nconst c = cn(SIZES.sm);`);
    expect(found.unread.map((miss) => miss.why)).toEqual(['reads a property of something that is not a top-level object of class strings']);
  });
});

// ---- Imports -------------------------------------------------------------------------------

const TSCONFIG = JSON.stringify({
  compilerOptions: { paths: { '@/lib/*': ['./src/lib/*'], '@/ui/*': ['./src/ui/*'], '@t0/theme': ['./packages/theme/src/index.ts'] } },
});
const PART = 'src/ui/row/row.ts';
/** Reads `src/ui/row/row.ts` in a repo that holds `files`, a tsconfig.json with three aliases, and two installed packages. */
const repo = (files: Record<string, string>, options?: Parameters<typeof extract>[2]) => {
  const all: Record<string, string> = { 'tsconfig.json': TSCONFIG, 'node_modules/pkg/package.json': '{}', 'node_modules/@scope/pkg/package.json': '{}', ...files };
  return extract(PART, (path) => all[path], options);
};
const part = (imports: string, classes: string) => `${imports}\nexport class Row { classes = computed(() => cn(${classes}, this.userClass())); userClass = input(''); }`;
const written = (found: ReturnType<typeof extract>) => found.tokens.map((token) => `${token.token} ${token.file}`);

describe('a name imported into a class position', () => {
  it('reads a const of another file, and says where each token is written and which line imports it', () => {
    const lib = `// a comment line\nexport const EXTRA = 'p-12 gap-9';`;
    const found = repo({ [PART]: part(`import { EXTRA } from '@/lib/extra';`, `'flex', EXTRA`), 'src/lib/extra.ts': lib });
    expect(found.unread).toEqual([]);
    expect(found.tokens.map(({ token, file, line, where, via }) => ({ token, file, line, where, via }))).toEqual([
      { token: 'flex', file: PART, line: 2, where: 'Row.classes', via: undefined },
      { token: 'p-12', file: 'src/lib/extra.ts', line: 2, where: 'EXTRA', via: { file: PART, line: 2, name: 'EXTRA' } },
      { token: 'gap-9', file: 'src/lib/extra.ts', line: 2, where: 'EXTRA', via: { file: PART, line: 2, name: 'EXTRA' } },
    ]);
    const gap = found.tokens[2]!;
    expect(lib.slice(gap.start, gap.start + 5)).toBe('gap-9');
  });

  it.for([
    ['a relative path', `import { EXTRA } from '../../lib/extra';`, 'EXTRA'],
    ['a relative path with the extension', `import { EXTRA } from '../../lib/extra.ts';`, 'EXTRA'],
    ['an alias with a star', `import { EXTRA } from '@/lib/extra';`, 'EXTRA'],
    ['an alias of one file', `import { EXTRA } from '@t0/theme';`, 'EXTRA'],
    ['a folder with an index.ts', `import { EXTRA } from '@/lib/folder';`, 'EXTRA'],
    ['another local name', `import { EXTRA as MORE } from '@/lib/extra';`, 'MORE'],
    ['a default import', `import MORE from '@/lib/extra';`, 'MORE'],
    ['a namespace import', `import * as lib from '@/lib/extra';`, 'lib.EXTRA'],
  ])('follows %s', ([, imports, name]) => {
    const lib = `export const EXTRA = 'p-12 gap-9';\nexport default EXTRA;`;
    const found = repo({
      [PART]: part(imports!, name!),
      'src/lib/extra.ts': lib,
      'src/lib/folder/index.ts': lib,
      'packages/theme/src/index.ts': lib,
    });
    expect(found.unread).toEqual([]);
    expect(found.tokens.map((token) => token.token)).toEqual(['p-12', 'gap-9']);
  });

  it.for([
    ['a cn() result', `export const EXTRA = cn('p-12', false && 'gap-9');`, `EXTRA`],
    ['a cva() result that is not called', `export const EXTRA = cva('p-12', { variants: { size: { sm: 'gap-9' } } });`, `EXTRA`],
    ['a cva() result that is called', `export const EXTRA = cva('p-12', { variants: { size: { sm: 'gap-9' } } });`, `EXTRA({ size: 'sm' })`],
    ['a lookup table read by key', `export const EXTRA = { sm: 'p-12', lg: 'gap-9' } as const;`, `EXTRA[size]`],
    ['a lookup table read by property', `export const EXTRA = { sm: 'p-12 gap-9' };`, `EXTRA.sm`],
    ['a function', `export function EXTRA(on: boolean) { return on ? 'p-12' : 'gap-9'; }`, `EXTRA(true)`],
    ['an arrow function that takes a class', `export const EXTRA = (more: string) => cn('p-12 gap-9', more);`, `EXTRA('')`],
    ['a const that names a const of its own file', `const INNER = 'p-12 gap-9';\nexport const EXTRA = INNER;`, `EXTRA`],
  ])('reads %s with the rules of a local name', ([, lib, use]) => {
    const found = repo({ [PART]: part(`import { EXTRA } from '@/lib/extra';`, use!), 'src/lib/extra.ts': lib! });
    expect(found.unread).toEqual([]);
    expect(found.tokens.map((token) => token.token)).toEqual(['p-12', 'gap-9']);
    expect(new Set(found.tokens.map((token) => token.file))).toEqual(new Set(['src/lib/extra.ts']));
  });

  it.for([
    ['export { a as b } from', `export { INNER as EXTRA } from './inner';`],
    ['export * from', `export * from './other';\nexport * from './inner-named';`],
    ['an import that is exported again', `import { INNER } from './inner';\nexport { INNER as EXTRA };`],
    ['a const that names an import', `import { INNER } from './inner';\nexport const EXTRA = INNER;`],
    ['a chain of three files', `export { EXTRA } from './middle';`],
  ])('follows a chain through %s', ([, barrel]) => {
    const found = repo({
      [PART]: part(`import { EXTRA } from '@/lib/extra';`, 'EXTRA'),
      'src/lib/extra.ts': barrel!,
      'src/lib/inner.ts': `export const INNER = 'p-12 gap-9';`,
      'src/lib/inner-named.ts': `export const EXTRA = 'p-12 gap-9';`,
      'src/lib/other.ts': `export const OTHER = 'm-1';`,
      'src/lib/middle.ts': `export { INNER as EXTRA } from './inner';`,
    });
    expect(found.unread).toEqual([]);
    expect(written(found)).toEqual([expect.stringMatching(/^p-12 src\/lib\/inner(-named)?\.ts$/), expect.stringMatching(/^gap-9 src\/lib\/inner(-named)?\.ts$/)]);
    // The line that imports it is in the file that was read, however long the chain.
    expect(found.tokens.every((token) => token.via?.file === PART && token.via.name === 'EXTRA')).toBe(true);
  });

  it('reports what it cannot follow in the file it is written in, and reads the rest', () => {
    const found = repo({
      [PART]: part(`import { EXTRA } from '@/lib/extra';`, 'EXTRA'),
      'src/lib/extra.ts': `const size = 4;\nexport const EXTRA = cn('p-12', 'gap-' + size);`,
    });
    expect(found.tokens.map((token) => token.token)).toEqual(['p-12']);
    expect(found.unread).toEqual([{ file: 'src/lib/extra.ts', line: 2, text: `'gap-' + size`, why: 'joins strings with +, so no whole token can be read. Pass the pieces to cn()' }]);
  });

  it('ends on two files that import each other', () => {
    const found = repo({
      [PART]: `import { B } from './b';\nexport const A = cn('p-1', B);`,
      'src/ui/row/b.ts': `import { A } from './row';\nexport const B = cn('gap-9', A);`,
    });
    expect(found.unread).toEqual([]);
    expect(written(found)).toEqual([`p-1 ${PART}`, 'gap-9 src/ui/row/b.ts']);
    // A token of the file that was read is its own, also when the walk comes back to it.
    expect(found.tokens[0]!.via).toBeUndefined();
  });

  it('reads every string of an imported cva function that is called, unless the caller says the function is read on its own', () => {
    const files = {
      [PART]: part(`import { rowVariants } from '@/ui/other/other';`, `rowVariants({ size: 'sm' })`),
      'src/ui/other/other.ts': `export const rowVariants = cva('p-12', { variants: { size: { sm: 'gap-9', lg: 'gap-4' } } });`,
    };
    expect(repo(files).tokens.map((token) => token.token)).toEqual(['p-12', 'gap-9', 'gap-4']);
    expect(repo(files, { cvaUnit: (file) => file === 'src/ui/other/other.ts' }).tokens).toEqual([]);
    expect(repo(files, { cvaUnit: () => false }).tokens).toHaveLength(3);
  });
});

describe('an imported name that is not followed', () => {
  const miss = (imports: string, use: string, files: Record<string, string> = {}) => repo({ [PART]: part(imports, use), ...files });

  it('reads nothing, and reports nothing, for a name of a package that node_modules holds', () => {
    for (const from of ['pkg', 'pkg/deep/path', '@scope/pkg', '@scope/pkg/button', 'node:path']) {
      const found = miss(`import { thing } from '${from}';`, 'thing, thing()');
      expect(found.unread, from).toEqual([]);
      expect(found.tokens, from).toEqual([]);
    }
  });

  it.for([
    ['a package that is not installed', `import { EXTRA } from 'missing';`, {}, `names EXTRA of 'missing', which is not an export`],
    ['a scoped package that is not installed', `import { EXTRA } from '@scope/other';`, {}, `names EXTRA of '@scope/other', which is not an export`],
    ['a relative file that does not exist', `import { EXTRA } from './gone';`, {}, `names EXTRA of './gone', which is not an export`],
    ['an alias to a file that does not exist', `import { EXTRA } from '@/lib/gone';`, {}, `names EXTRA of '@/lib/gone', which is not an export`],
    ['a name the file does not export', `import { EXTRA } from '@/lib/extra';`, { 'src/lib/extra.ts': `const EXTRA = 'p-12 gap-9';\nexport const OTHER = EXTRA;` }, `names EXTRA of '@/lib/extra', which is not an export`],
    ['a chain that ends nowhere', `import { EXTRA } from '@/lib/extra';`, { 'src/lib/extra.ts': `export { EXTRA } from './gone';` }, `names EXTRA of '@/lib/extra', which is not an export`],
    ['a component class', `import { EXTRA } from '@/lib/extra';`, { 'src/lib/extra.ts': `export class EXTRA { static classes = 'p-12 gap-9'; }` }, 'names a declaration that is not a const, a member or a function'],
    ['a type', `import type { EXTRA } from '@/lib/extra';`, { 'src/lib/extra.ts': `export type EXTRA = 'p-12 gap-9';` }, 'names a declaration that is not a const, a member or a function'],
    ['an enum', `import { EXTRA } from '@/lib/extra';`, { 'src/lib/extra.ts': `export enum EXTRA { sm = 'p-12 gap-9' }` }, 'names a declaration that is not a const, a member or a function'],
  ] as const)('reports %s by the file and the name', ([, imports, files, why]) => {
    const found = miss(imports, 'EXTRA', files);
    expect(found.tokens).toEqual([]);
    expect(found.unread).toHaveLength(1);
    expect(found.unread[0]).toMatchObject({ file: PART, line: 2, text: 'EXTRA' });
    expect(found.unread[0]!.why).toContain(why);
  });

  it('reports a property of an imported class, a call on an imported string, and a namespace as a whole', () => {
    const lib = { 'src/lib/extra.ts': `export class Box { static classes = 'p-12 gap-9'; }\nexport const EXTRA = 'p-12 gap-9';` };
    expect(miss(`import { Box } from '@/lib/extra';`, 'Box.classes', lib).unread.map((entry) => entry.text)).toEqual(['Box.classes']);
    expect(miss(`import { EXTRA } from '@/lib/extra';`, `EXTRA.replace('p-12', 'p-1')`, lib).unread.map((entry) => entry.text)).toEqual(['EXTRA.replace']);
    expect(miss(`import * as lib from '@/lib/extra';`, 'lib', lib).unread.map((entry) => entry.text)).toEqual(['lib']);
  });

  // A class string cannot hide behind "it is a package": a file of the repo is never one.
  it('follows an alias and a relative path even when node_modules holds a package of that name', () => {
    const found = repo({
      [PART]: part(`import { EXTRA } from '@t0/theme';\nimport { MORE } from './pkg';`, 'EXTRA, MORE'),
      'packages/theme/src/index.ts': `export const EXTRA = 'p-12';`,
      'src/ui/row/pkg.ts': `export const MORE = 'gap-9';`,
      'node_modules/@t0/theme/package.json': '{}',
    });
    expect(found.unread).toEqual([]);
    expect(written(found)).toEqual(['p-12 packages/theme/src/index.ts', 'gap-9 src/ui/row/pkg.ts']);
  });

  // Nor behind "it arrives at run time": only a parameter and a destructured local are that.
  it('reads the strings of an imported function and leaves its parameters to run time', () => {
    const found = repo({
      [PART]: part(`import { classes } from '@/lib/extra';`, `classes(this.size(), 'm-1')`),
      'src/lib/extra.ts': `const BASE = 'p-12';\nexport const classes = (size: string, more: string) => cn(BASE, size === 'sm' && 'gap-9', more);`,
    });
    expect(found.unread).toEqual([]);
    expect(found.tokens.map((token) => token.token)).toEqual(['p-12', 'gap-9']);
  });

  it('treats a parameter that shadows an import as the parameter', () => {
    const source = `import { EXTRA } from '@/lib/extra';\nexport const classes = (EXTRA: string) => cn('flex', EXTRA);\nexport const other = cn(EXTRA);`;
    const found = repo({ [PART]: source, 'src/lib/extra.ts': `export const EXTRA = 'p-12';` });
    expect(found.tokens.map((token) => token.token)).toEqual(['flex', 'p-12']);
  });
});

// ---- K2 on this repo ---------------------------------------------------------------------

describe('K2 on this repo, through an import', () => {
  let sheets: Sheets;
  beforeAll(async () => {
    sheets = { registry: await registrySheet(ROOT), docs: await docsSheet(ROOT), themes: themeRuled(ROOT) };
  });
  const LIST = 'p-12 rounded-none gap-9';
  const TYPO = 'p-12 rounded-nonee gap-9';
  // K2 reads the components as an app gets them, with each `cn-*` name written out.
  const { TABLE, INPUT, INPUT_GROUP, withImport, withInputChanged, withRowMoved } = breaksIn(UI_DIR);

  it.each(IMPORT_BREAKS)('reads the tokens of $name, as tokens of the part', (entry) => {
    const result = run([TABLE], sheets, [], withImport(entry, LIST, disk));
    expect(result.outcome).toBe('PASS');
    expect(result.tokens.filter((token) => token.file === LIB).map((token) => `${token.token} through ${token.via?.file}`)).toEqual(LIST.split(' ').map((token) => `${token} through ${TABLE}`));
  });

  it.each(IMPORT_BREAKS)('fails on a token that compiles to nothing in $name, at the place it is written', (entry) => {
    const result = run([TABLE], sheets, [], withImport(entry, TYPO, disk));
    expect(result.outcome).toBe('FAIL');
    expect(result.dead).toHaveLength(1);
    expect(result.dead[0]).toMatchObject({ file: LIB, line: 1, token: 'rounded-nonee', via: { file: TABLE, name: entry.use } });
    expect(withImport(entry, TYPO, disk)(LIB)!.slice(result.dead[0]!.start).startsWith('rounded-nonee')).toBe(true);
  });

  it('reports a dead token once when the file that declares it and the file that imports it are both checked', () => {
    const [entry] = IMPORT_BREAKS;
    const result = run([LIB, TABLE], sheets, [], withImport(entry!, TYPO, disk));
    expect(result.dead.map((dead) => `${dead.file}:${dead.line} ${dead.token}`)).toEqual([`${LIB}:1 rounded-nonee`]);
    // The const is in a class position of table.ts, so it is not a loose string of the lib file.
    expect(result.problems).toEqual([]);
  });

  it('still reports a list of classes in src/lib that no checked file passes to a class position', () => {
    const [entry] = IMPORT_BREAKS;
    const result = run([LIB], sheets, [], withImport(entry!, LIST, disk));
    expect(result.outcome).toBe('OUT OF STEP');
    expect(result.problems[0]).toContain(`the string '${LIST}' reads as a list of classes`);
  });

  it('reads the same tokens when the whole class list of a part moves to another file, and fails on a typo there', () => {
    const before = run([TABLE], sheets, [], disk);
    const after = run([TABLE], sheets, [], withRowMoved(disk));
    expect(after.outcome).toBe('PASS');
    expect(after.tokens.map((token) => token.token).sort()).toEqual(before.tokens.map((token) => token.token).sort());
    const broken = run([TABLE], sheets, [], withRowMoved(disk, (list) => list.replace('border-b', 'border-bb')));
    expect(broken.dead.map((dead) => `${dead.file} ${dead.token}`)).toEqual([`${LIB} border-bb`]);
  });

  it('fails input-group on a typo in the class list it imports from input', () => {
    const result = run([INPUT_GROUP], sheets, [], withInputChanged(disk, ' w-full min-w-0 ', ' w-fulll min-w-0 '));
    expect(result.dead.map((dead) => `${dead.file} ${dead.token} through ${dead.via?.file}`)).toEqual([`${INPUT} w-fulll through ${INPUT_GROUP}`]);
  });

  // The reader takes a module for a package, and reads nothing from it, when node_modules holds it
  // and no alias of tsconfig.json names it. So a package must never be source of this repo.
  it('imports no package that is a link to source of this repo', () => {
    const aliases = Object.keys((JSON.parse(disk('tsconfig.json')!) as { compilerOptions: { paths: Record<string, string[]> } }).compilerOptions.paths);
    const aliased = (spec: string) => aliases.some((pattern) => (pattern.endsWith('*') ? spec.startsWith(pattern.slice(0, -1)) : spec === pattern));
    const walk = (dir: string): string[] =>
      readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(`${dir}/${entry.name}`) : entry.name.endsWith('.ts') ? [`${dir}/${entry.name}`] : []));
    const packages = new Set<string>();
    for (const path of [...walk('projects/registry/src'), ...walk('projects/docs/src'), ...walk('packages')]) {
      for (const { fileName } of ts.preProcessFile(disk(path)!, true, true).importedFiles) {
        if (fileName.startsWith('.') || fileName.startsWith('node:') || aliased(fileName)) continue;
        packages.add(fileName.split('/').slice(0, fileName.startsWith('@') ? 2 : 1).join('/'));
      }
    }
    expect(packages.size).toBeGreaterThan(5);
    const inside = [...packages].filter((name) => {
      const at = join(ROOT, 'node_modules', name);
      if (!existsSync(at)) return false; // The reader reports a name of a package that is not installed.
      const real = realpathSync(at);
      return real.startsWith(`${ROOT}/`) && !real.startsWith(`${ROOT}/node_modules/`);
    });
    expect(inside).toEqual([]);
  });
});

describe('K2 on a theme class of a preview', () => {
  const MARKUP = 'projects/docs/src/app/docs/generated/tailwind/markup.html';
  const PAGE = 'projects/docs/src/app/pages/themed.ts';
  let sheets: Sheets;
  beforeAll(async () => {
    sheets = { registry: await registrySheet(ROOT), docs: await docsSheet(ROOT), themes: themeRuled(ROOT) };
  });
  const dead = (file: string, text: string) => run([file], sheets, [], (path) => (path === file ? text : disk(path))).dead.map((entry) => entry.token);

  it('passes a class that the stylesheet a themed frame loads has a rule for, where a previewClass is written', () => {
    expect(sheets.docs.kind('theme-blue')).toBeUndefined();
    expect(dead(MARKUP, '<i class="h-auto theme-blue p-4">\n')).toEqual([]);
  });

  it('reports a made-up theme, a theme that only styles a .theme-container under it, and a broken name', () => {
    expect(dead(MARKUP, '<i class="h-auto theme-nope theme-green zz-theme-blue">\n')).toEqual(['theme-nope', 'theme-green', 'zz-theme-blue']);
  });

  it('reports the same class in a file that is not a previewClass, where no frame loads that stylesheet', () => {
    expect(dead(PAGE, "export const classes = cn('h-auto theme-blue');")).toEqual(['theme-blue']);
  });

  it('reports every theme class when that stylesheet has no rule for it', () => {
    expect(run([MARKUP], { ...sheets, themes: new Set() }, [], (path) => (path === MARKUP ? '<i class="theme-blue">\n' : disk(path))).dead.map((entry) => entry.token)).toEqual(['theme-blue']);
  });
});
