// Breaks that put class tokens of a part in another file. K2 and K6 passed every one of them
// before they followed imports: .audit/shadcn-port/reports/wave-2-verifier.md, finding 1. Each is
// made in memory, over the files on disk. scripts/class-tokens.test.ts runs K2 on them and
// scripts/class-fidelity.test.ts runs K6.
import type { Read } from '../verification/class-tokens/extract';

export const TABLE = 'projects/registry/src/ui/table/table.ts';
export const LIB = 'projects/registry/src/lib/extra.ts';
export const INPUT = 'projects/registry/src/ui/input/input.ts';
export const INPUT_GROUP = 'projects/registry/src/ui/input-group/input-group.ts';

/** The class list of TableRow as table.ts writes it. */
const ROW = 'border-b transition-colors duration-motion-effects ease-motion-effects hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted';
const ROW_ARGUMENT = `'${ROW}',\n`;
const FIRST_LINE = `import { Directive, computed, input } from '@angular/core';\n`;

function once(text: string, find: string, replace: string, path: string): string {
  if (text.split(find).length - 1 !== 1) throw new Error(`${path} must hold this text once, and the fixture is out of step with it: ${find}`);
  return text.replace(find, () => replace);
}

const over = (disk: Read, files: Readonly<Record<string, string>>): Read => (path) => files[path] ?? disk(path);

export interface ImportBreak {
  readonly name: string;
  /** The import that table.ts gains. */
  readonly imports: string;
  /** The argument that TableRow passes to cn() after its own class list. */
  readonly use: string;
  /** The files under src/lib that hold `list`. */
  readonly lib: (list: string) => Readonly<Record<string, string>>;
}

export const IMPORT_BREAKS: readonly ImportBreak[] = [
  {
    name: "the verifier's break: a const of src/lib, imported by its alias",
    imports: `import { EXTRA } from '@/lib/extra';`,
    use: 'EXTRA',
    lib: (list) => ({ [LIB]: `export const EXTRA = '${list}';\n` }),
  },
  {
    name: 'the same const, imported by a relative path',
    imports: `import { EXTRA } from '../../lib/extra';`,
    use: 'EXTRA',
    lib: (list) => ({ [LIB]: `export const EXTRA = '${list}';\n` }),
  },
  {
    name: 'the same const, behind a file that exports it again',
    imports: `import { MORE } from '@/lib/barrel';`,
    use: 'MORE',
    lib: (list) => ({ [LIB]: `export const EXTRA = '${list}';\n`, 'projects/registry/src/lib/barrel.ts': `export { EXTRA as MORE } from './extra';\n` }),
  },
  {
    name: 'a lookup table of src/lib, read by a key',
    imports: `import { EXTRA } from '@/lib/extra';`,
    use: 'EXTRA.row',
    lib: (list) => ({ [LIB]: `export const EXTRA = { row: '${list}' } as const;\n` }),
  },
];

/** The repo with one break: TableRow also passes to cn() a list that a file under src/lib holds. */
export function withImport(entry: ImportBreak, list: string, disk: Read): Read {
  let table = disk(TABLE)!;
  table = once(table, FIRST_LINE, `${FIRST_LINE}${entry.imports}\n`, TABLE);
  table = once(table, ROW_ARGUMENT, `${ROW_ARGUMENT}      ${entry.use},\n`, TABLE);
  return over(disk, { [TABLE]: table, ...entry.lib(list) });
}

/** The repo with the whole class list of TableRow moved to src/lib, after `change` when given. */
export function withRowMoved(disk: Read, change: (list: string) => string = (list) => list): Read {
  let table = disk(TABLE)!;
  table = once(table, FIRST_LINE, `${FIRST_LINE}import { ROW } from '@/lib/extra';\n`, TABLE);
  table = once(table, ROW_ARGUMENT, 'ROW,\n', TABLE);
  return over(disk, { [TABLE]: table, [LIB]: `export const ROW =\n  '${change(ROW)}';\n` });
}

/** The repo with one token of `inputClasses` changed in input.ts, which input-group.ts imports. */
export function withInputChanged(disk: Read, find: string, replace: string): Read {
  return over(disk, { [INPUT]: once(disk(INPUT)!, find, replace, INPUT) });
}
