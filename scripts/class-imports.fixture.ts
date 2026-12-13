// Breaks that put class tokens of a part in another file. K2 and K6 passed every one of them
// before they followed imports: .audit/shadcn-port/reports/wave-2-verifier.md, finding 1. Each is
// made in memory, over the files on disk. scripts/class-tokens.test.ts runs K2 on them and
// scripts/class-fidelity.test.ts runs K6.
import { dirname, relative } from 'node:path';

import type { Read } from '../verification/class-tokens/extract';
import { SOURCE_UI_DIR, UI_DIR } from '../verification/ui-dir';

export const LIB = 'projects/registry/src/lib/extra.ts';
const FIRST_LINE = `import { Directive, computed, input } from '@angular/core';\n`;

function once(text: string, find: string, replace: string, path: string): string {
  if (text.split(find).length - 1 !== 1) throw new Error(`${path} must hold this text once, and the fixture is out of step with it: ${find}`);
  return text.replace(find, () => replace);
}

const over = (disk: Read, files: Readonly<Record<string, string>>): Read => (path) => files[path] ?? disk(path);

export interface ImportBreak {
  readonly name: string;
  /** The import that table.ts gains. `lib` is the path from table.ts to the file under src/lib, without `.ts`. */
  readonly imports: (lib: string) => string;
  /** The argument that TableRow passes to cn() after its own class list. */
  readonly use: string;
  /** The files under src/lib that hold `list`. */
  readonly lib: (list: string) => Readonly<Record<string, string>>;
}

export const IMPORT_BREAKS: readonly ImportBreak[] = [
  {
    name: "the verifier's break: a const of src/lib, imported by its alias",
    imports: () => `import { EXTRA } from '@/lib/extra';`,
    use: 'EXTRA',
    lib: (list) => ({ [LIB]: `export const EXTRA = '${list}';\n` }),
  },
  {
    name: 'the same const, imported by a relative path',
    imports: (lib) => `import { EXTRA } from '${lib}';`,
    use: 'EXTRA',
    lib: (list) => ({ [LIB]: `export const EXTRA = '${list}';\n` }),
  },
  {
    name: 'the same const, behind a file that exports it again',
    imports: () => `import { MORE } from '@/lib/barrel';`,
    use: 'MORE',
    lib: (list) => ({ [LIB]: `export const EXTRA = '${list}';\n`, 'projects/registry/src/lib/barrel.ts': `export { EXTRA as MORE } from './extra';\n` }),
  },
  {
    name: 'a lookup table of src/lib, read by a key',
    imports: () => `import { EXTRA } from '@/lib/extra';`,
    use: 'EXTRA.row',
    lib: (list) => ({ [LIB]: `export const EXTRA = { row: '${list}' } as const;\n` }),
  },
];

/**
 * The breaks over the components of one folder: SOURCE_UI_DIR, where a part writes `cn-*` names,
 * which K6 reads, or UI_DIR, where the names are utilities, which K2 reads.
 */
export function breaksIn(uiDir: typeof SOURCE_UI_DIR | typeof UI_DIR) {
  const TABLE = `${uiDir}/table/table.ts`;
  const INPUT = `${uiDir}/input/input.ts`;
  const INPUT_GROUP = `${uiDir}/input-group/input-group.ts`;
  const toLib = relative(dirname(TABLE), LIB).replace(/\.ts$/, '');

  /** The class list of TableRow as table.ts writes it: the one string that TableRow passes first. */
  const row = (table: string): string => {
    const found = /export class TableRow \{[^]*?\n {6}'([^'\n]+)',\n/.exec(table)?.[1];
    if (found === undefined) throw new Error(`${TABLE}: TableRow must pass its class list as one string on a line of its own. The fixture is out of step with it.`);
    return found;
  };

  /** The repo with one break: TableRow also passes to cn() a list that a file under src/lib holds. */
  function withImport(entry: ImportBreak, list: string, disk: Read): Read {
    let table = disk(TABLE)!;
    const argument = `'${row(table)}',\n`;
    table = once(table, FIRST_LINE, `${FIRST_LINE}${entry.imports(toLib)}\n`, TABLE);
    table = once(table, argument, `${argument}      ${entry.use},\n`, TABLE);
    return over(disk, { [TABLE]: table, ...entry.lib(list) });
  }

  /** The repo with the whole class list of TableRow moved to src/lib, after `change` when given. */
  function withRowMoved(disk: Read, change: (list: string) => string = (list) => list): Read {
    let table = disk(TABLE)!;
    const list = row(table);
    table = once(table, FIRST_LINE, `${FIRST_LINE}import { ROW } from '@/lib/extra';\n`, TABLE);
    table = once(table, `'${list}',\n`, 'ROW,\n', TABLE);
    return over(disk, { [TABLE]: table, [LIB]: `export const ROW =\n  '${change(list)}';\n` });
  }

  /** The repo with one token of `inputClasses` changed in input.ts, which input-group.ts imports. */
  function withInputChanged(disk: Read, find: string, replace: string): Read {
    return over(disk, { [INPUT]: once(disk(INPUT)!, find, replace, INPUT) });
  }

  return { TABLE, INPUT, INPUT_GROUP, row: (disk: Read) => row(disk(TABLE)!), withImport, withRowMoved, withInputChanged };
}
