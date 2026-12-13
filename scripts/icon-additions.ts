// The names in shadcn's five icon libraries for the Lucide icons of files shadcn does not have,
// without a clone of shadcn-ui/ui. scripts/icon-transform.ts writes a file in another library from
// `uses` of projects/registry/icon-map.json and stops at a file with no row there. A file that is a
// port of shadcn's gets its row from shadcn's file, through scripts/gen-icon-map.ts. A file of t0's
// own gets it from a fragment: projects/registry/icon-additions/<folder>.json, described in the
// README.md of that folder.
//
// `appendIconAdditions()` writes the rows behind shadcn's. An added row has the path of its fragment
// as `from`, which is how a later run knows it from shadcn's, and no row of shadcn's is ever changed.
//
// scripts/gen-icon-additions.ts runs it alone, and scripts/gen-icon-map.ts as its last step, which
// also reads its icons and counts through the functions here.
// scripts/icon-additions.test.ts holds the committed map to it.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { DATA_LIBRARIES, ICON_LIBRARIES, iconSource, type DataLibrary, type IconLibrary, type IconNames } from './icon-libraries';
import type { IconUse } from './icon-transform';

export const ICON_ADDITIONS_DIR = 'projects/registry/icon-additions';
export const ICON_MAP_PATH = 'projects/registry/icon-map.json';
export const REGISTRY_SRC = 'projects/registry/src';
/** The folders of the registry whose files draw icons. */
export const ICON_FOLDERS = ['ui', 'blocks', 'examples', 'components'] as const;

/** `same` takes the names shadcn's files give the class. Otherwise one name for each library but Lucide. */
export type IconAddition = 'same' | Readonly<Record<DataLibrary, string>>;
/** A file of ICON_ADDITIONS_DIR: by path under projects/registry/src, the names of each Lucide class the file draws. */
export type IconFragment = Readonly<Record<string, Readonly<Record<string, IconAddition>>>>;

/** shadcn's shape of a name in each library: IconX of Tabler, RiX of Remix Icon, XIcon of the other three. */
export const NAME_SHAPE: Readonly<Record<IconLibrary, RegExp>> = {
  lucide: /^[A-Z]\w*Icon$/,
  tabler: /^Icon[A-Z0-9]\w*$/,
  hugeicons: /^[A-Z]\w*Icon$/,
  phosphor: /^[A-Z]\w*Icon$/,
  remixicon: /^Ri[A-Z0-9]\w*$/,
};

export interface LucideTypings {
  readonly version: string;
  /** The attributes of each icon component, by class. */
  readonly selectors: ReadonlyMap<string, readonly string[]>;
  /** The class each old name of a renamed icon stands for. */
  readonly aliases: ReadonlyMap<string, string>;
}

/** What the typings of the installed @lucide/angular export. */
export function lucideTypings(root: string): LucideTypings {
  const dir = join(root, 'node_modules/@lucide/angular');
  const { version } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { version: string };
  const dts = readFileSync(join(dir, 'types/lucide-angular.d.ts'), 'utf8');
  const selectors = new Map<string, string[]>();
  for (const match of dts.matchAll(/ɵɵComponentDeclaration<(Lucide\w+), "([^"]+)"/g)) {
    selectors.set(
      match[1]!,
      match[2]!.split(',').map((part) => part.trim().replace(/^svg\[(\w+)\]$/, '$1')),
    );
  }
  const aliases = new Map<string, string>();
  for (const match of dts.matchAll(/export declare const (Lucide\w+): typeof (Lucide\w+);/g)) aliases.set(match[1]!, match[2]!);
  return { version, selectors, aliases };
}

/** The Lucide icon classes a file of the registry imports, sorted, or undefined when it imports nothing of @lucide/angular. */
export function importedIcons(source: string, typings: LucideTypings): string[] | undefined {
  const imported = /import\s*\{([^}]*)\}\s*from\s*'@lucide\/angular'/.exec(source);
  return imported?.[1]!
    .split(',')
    .map((part) => part.trim())
    .filter((part) => typings.selectors.has(part) && part !== 'LucideDynamicIcon')
    .sort();
}

/** The names of a row that the installed package of their library does not hold, each as `<library> <name>`. */
export const absentNames = (root: string, names: Readonly<Record<DataLibrary, string>>): string[] =>
  DATA_LIBRARIES.filter((library) => !iconSource(root, library, names[library])).map((library) => `${library} ${names[library]}`);

interface MapRows {
  readonly icons: Readonly<Record<string, { readonly usedIn: readonly string[] }>>;
  readonly uses: Readonly<Record<string, IconUse>>;
  readonly lucideOnly: Readonly<Record<string, string>>;
}
interface IconMapFile extends MapRows {
  readonly counts: unknown;
}

/** `counts` of icon-map.json: of shadcn's names, of the rows of `uses`, and of the `<svg>` elements the files write. */
export function iconCounts(root: string, { icons, uses, lucideOnly }: MapRows) {
  const all = Object.values(icons);
  const sites = (files: readonly string[]) =>
    files.reduce((sum, file) => sum + [...readFileSync(join(root, REGISTRY_SRC, file), 'utf8').matchAll(/<svg\b[^>]*?\s(?:lucide[A-Z]\w*|\[lucideIcon\])/gs)].length, 0);
  return {
    total: all.length,
    uiAndBlocks: all.filter((entry) => entry.usedIn.some((dir) => dir === 'ui' || dir === 'blocks')).length,
    ui: all.filter((entry) => entry.usedIn.includes('ui')).length,
    uses: {
      files: Object.keys(uses).length,
      icons: Object.values(uses).reduce((sum, use) => sum + Object.keys(use.icons).length, 0),
      sites: sites(Object.keys(uses)),
    },
    lucideOnly: { files: Object.keys(lucideOnly).length, sites: sites(Object.keys(lucideOnly)) },
  };
}

/** Each fragment by its path from the root, and what is wrong with one that is no object. */
function readFragments(root: string): { fragments: ReadonlyMap<string, Record<string, unknown>>; problems: string[] } {
  const fragments = new Map<string, Record<string, unknown>>();
  const problems: string[] = [];
  const dir = join(root, ICON_ADDITIONS_DIR);
  for (const file of existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith('.json')).sort() : []) {
    const path = `${ICON_ADDITIONS_DIR}/${file}`;
    try {
      const fragment: unknown = JSON.parse(readFileSync(join(dir, file), 'utf8'));
      if (isObject(fragment)) fragments.set(path, fragment);
      else problems.push(`${path}: it must be an object with a path under ${REGISTRY_SRC} for each key.`);
    } catch (error) {
      problems.push(`${path}: ${(error as Error).message}`);
    }
  }
  return { fragments, problems };
}
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** The files that a fragment names. scripts/gen-icon-map.ts asks shadcn for no row of theirs. */
export const addedFiles = (root: string): ReadonlySet<string> => new Set([...readFragments(root).fragments.values()].flatMap((fragment) => Object.keys(fragment)));

/** The rows of `uses` that are shadcn's: those that no fragment added. */
export const shadcnUses = (uses: Readonly<Record<string, IconUse>>): Record<string, IconUse> => Object.fromEntries(Object.entries(uses).filter(([, use]) => !use.from.startsWith(`${ICON_ADDITIONS_DIR}/`)));

const dataNames = (names: Readonly<Record<string, unknown>>) => DATA_LIBRARIES.map((library) => names[library]).join(' ');

/**
 * The row that shadcn's files give a class, or why there is none to take. They do not all agree: a
 * select's chevron is Tabler's IconSelector, an accordion's is IconChevronDown. The row most files
 * have is the usual one, and where two are as frequent the fragment says which.
 */
function sameAs(cls: string, uses: Readonly<Record<string, IconUse>>): IconNames | string {
  const rows = new Map<string, { names: IconNames; files: string[] }>();
  for (const [file, use] of Object.entries(uses)) {
    const names = use.icons[cls];
    if (!names) continue;
    const row = rows.get(dataNames(names)) ?? { names, files: [] };
    row.files.push(file);
    rows.set(dataNames(names), row);
  }
  const [first, second] = [...rows.values()].sort((a, b) => b.files.length - a.files.length);
  if (!first) return `no file of shadcn's draws ${cls}, so there is no row to take. Write its name in ${DATA_LIBRARIES.join(', ')}`;
  if (second?.files.length === first.files.length)
    return `shadcn's files give ${cls} different names, none of them most often. Write the four names of one: ${[...rows.values()].map(({ names, files }) => `${dataNames(names)} (${files.join(', ')})`).join('; ')}`;
  return first.names;
}

export interface BuiltIcons {
  /** The text of icon-map.json. Empty when there is a problem. */
  readonly text: string;
  /** Each added file and the fragment that adds it. */
  readonly files: ReadonlyMap<string, string>;
  readonly counts?: ReturnType<typeof iconCounts>;
  /** Why nothing may be written. */
  readonly problems: readonly string[];
}

/** icon-map.json with every fragment applied, in memory. */
export function buildIconAdditions(root: string): BuiltIcons {
  const map = JSON.parse(readFileSync(join(root, ICON_MAP_PATH), 'utf8')) as IconMapFile;
  const shadcn = shadcnUses(map.uses);
  const typings = lucideTypings(root);
  const { fragments, problems } = readFragments(root);
  const files = new Map<string, string>();
  const added: Record<string, IconUse> = {};
  for (const [path, fragment] of fragments) {
    const folder = path.slice(ICON_ADDITIONS_DIR.length + 1, -'.json'.length);
    for (const [file, icons] of Object.entries(fragment)) {
      const problem = (text: string) => problems.push(`${path}: ${file}: ${text}.`);
      const other = files.get(file);
      if (other) {
        problem(`${other} names this file too`);
        continue;
      }
      files.set(file, path);
      const [top, name = ''] = file.split('/');
      if (!(ICON_FOLDERS as readonly string[]).includes(top!) || !file.endsWith('.ts') || file.endsWith('.spec.ts')) {
        problem(`a key is the path of a .ts file under ${REGISTRY_SRC}, in ${ICON_FOLDERS.join(', ')}, and no spec`);
        continue;
      }
      if (name.replace(/\.ts$/, '') !== folder && !(top !== 'ui' && top !== 'blocks' && name.startsWith(`${folder}-`))) {
        problem(`a fragment has the name of the component or block its files belong to, and this one is ${folder}.json`);
        continue;
      }
      if (file in shadcn || file in map.lucideOnly) {
        problem(
          file in shadcn
            ? `the map has a row for this file from ${shadcn[file]!.from} of shadcn. Its icons keep the names shadcn gives them, so draw one that shadcn's file draws`
            : `this file is of a block shadcn ships with Lucide alone (${map.lucideOnly[file]}), so it draws Lucide in every library`,
        );
        continue;
      }
      if (!existsSync(join(root, REGISTRY_SRC, file))) {
        problem(`${REGISTRY_SRC}/${file} does not exist. Write the file first, or take its row out`);
        continue;
      }
      if (!isObject(icons)) {
        problem('it must be an object with a class of @lucide/angular for each key');
        continue;
      }
      const imported = importedIcons(readFileSync(join(root, REGISTRY_SRC, file), 'utf8'), typings);
      if (!imported) {
        problem('the file imports nothing of @lucide/angular, so it needs no row');
        continue;
      }
      const row: Record<string, IconNames> = {};
      for (const cls of Object.keys(icons).sort()) {
        const value = icons[cls];
        if (!imported.includes(cls)) {
          const now = typings.aliases.get(cls);
          problem(now ? `${cls} is the old name of ${now}. Import and name that one` : `the file does not import ${cls} from @lucide/angular`);
          continue;
        }
        if (value !== 'same') {
          const libraries: readonly string[] = DATA_LIBRARIES;
          if (!isObject(value) || Object.keys(value).length !== libraries.length || libraries.some((library) => typeof value[library] !== 'string')) {
            problem(`${cls} must be "same", or an object with one name for each of ${libraries.join(', ')}. The name in Lucide follows from the class`);
            continue;
          }
        }
        const given = value === 'same' ? sameAs(cls, shadcn) : (value as Record<DataLibrary, string>);
        if (typeof given === 'string') {
          problem(given);
          continue;
        }
        const all: IconNames = { ...given, lucide: `${cls.slice('Lucide'.length)}Icon` };
        const names = Object.fromEntries(ICON_LIBRARIES.map((library) => [library, all[library]])) as IconNames;
        const misnamed = DATA_LIBRARIES.filter((library) => !NAME_SHAPE[library].test(names[library]));
        for (const library of misnamed) problem(`${cls}: ${names[library]} is not how the React package of ${library} names an icon, as IconCheck of tabler, Tick02Icon of hugeicons, CheckIcon of phosphor and RiCheckLine of remixicon`);
        const absent = misnamed.length ? [] : absentNames(root, names);
        if (absent.length) problem(`${cls}: the installed package has no ${absent.join(', no ')}`);
        row[cls] = names;
      }
      const unnamed = imported.filter((cls) => !(cls in icons));
      if (unnamed.length) problem(`the file imports ${unnamed.join(', ')} too, which the fragment gives no names`);
      added[file] = { from: path, icons: row };
    }
  }
  if (problems.length) return { text: '', files, problems };
  const uses = { ...shadcn, ...Object.fromEntries(Object.entries(added).sort(([a], [b]) => (a < b ? -1 : 1))) };
  const counts = iconCounts(root, { ...map, uses });
  // Assigned in place, so the keys keep the order scripts/gen-icon-map.ts writes them in.
  return { text: `${JSON.stringify({ ...map, counts, uses }, null, 2)}\n`, files, counts, problems };
}

/** Writes the rows of every fragment into icon-map.json. Writes nothing when there is a problem. */
export function appendIconAdditions(root: string): BuiltIcons & { readonly written: boolean } {
  const built = buildIconAdditions(root);
  const path = join(root, ICON_MAP_PATH);
  const written = built.problems.length === 0 && readFileSync(path, 'utf8') !== built.text;
  if (written) writeFileSync(path, built.text);
  return { ...built, written };
}

/** Runs `appendIconAdditions`, says what it did, and gives the exit code: 1 when a fragment has a problem. */
export function runIconAdditions(root: string): number {
  const { files, counts, problems, written } = appendIconAdditions(root);
  if (problems.length) {
    for (const problem of problems) console.log(`  ${problem}`);
    console.log(`FAIL: ${problems.length} ${problems.length === 1 ? 'problem' : 'problems'} in the fragments of ${ICON_ADDITIONS_DIR}. No row of theirs was written. ${ICON_ADDITIONS_DIR}/README.md describes a fragment.`);
    return 1;
  }
  console.log(`${files.size} added ${files.size === 1 ? 'file' : 'files'}. ${written ? `Wrote ${ICON_MAP_PATH}.` : `${ICON_MAP_PATH} was current.`} ${JSON.stringify(counts)}`);
  return 0;
}
