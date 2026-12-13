// Scans shadcn's ui-sdk base for the lucide names IconPlaceholder draws, and the base and the docs
// examples under apps/v4/examples for the names they import from lucide-react, and resolves each
// against the installed @lucide/angular typings. Then, for every file of projects/registry/src that
// draws a lucide icon, it finds the IconPlaceholder of shadcn's file that draws the same icon and
// writes the name it gives each of shadcn's five libraries (`uses`), and checks each name against
// the installed package of its library. It stops on an icon shadcn's file gives no names for.
// Reads two folders and no network. Usage:
//   pnpm exec tsx scripts/gen-icon-map.ts <shadcn apps/v4 dir> <repo root>   (writes projects/registry/icon-map.json)
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { DATA_LIBRARIES, ICON_LIBRARIES, ICON_PACKAGES, iconSource, packageVersion, type IconNames } from './icon-libraries';

const [clone, repo] = process.argv.slice(2);
if (!clone || !repo) throw new Error('usage: gen-icon-map.ts <shadcn apps/v4 dir> <repo root>');
// A file of the base is listed from the base, as `ui/button.tsx`. A docs example is listed from
// apps/v4, as `examples/base/toggle-demo.tsx`: the folder after `examples/` is a shadcn style.
const base = join(clone, 'registry/bases/ui-sdk');
const roots = [
  { dir: base, from: base },
  { dir: join(clone, 'examples'), from: clone },
];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : /\.tsx?$/.test(name) ? [path] : [];
  });
}

const uses = new Map<string, Set<string>>();
const unread: string[] = [];
const use = (name: string, file: string) => {
  if (!uses.has(name)) uses.set(name, new Set());
  uses.get(name)!.add(file);
};
for (const { dir, from } of roots) {
  for (const file of walk(dir)) {
    const source = readFileSync(file, 'utf8');
    const rel = relative(from, file);
    for (const match of source.matchAll(/\blucide(?:=|:\s*)"([A-Za-z0-9]+)"/g)) use(match[1]!, rel);
    for (const match of source.matchAll(/\blucide=\{([^}]*)\}/g)) unread.push(`${rel}: lucide={${match[1]}}`);
    // `import { BookmarkIcon, Bold as B, type LucideIcon } from "lucide-react"`: the names before `as`, types left out.
    for (const match of source.matchAll(/\bimport\s+(type\s+)?([^;'"]*?)\s*from\s*"lucide-react"/g)) {
      if (match[1]) continue;
      const named = /^\{([^}]*)\}$/.exec(match[2]!.trim());
      if (!named) {
        unread.push(`${rel}: import ${match[2]!.trim()} from "lucide-react"`);
        continue;
      }
      for (const part of named[1]!.split(',')) {
        const name = part.trim().split(/\s+as\s+/)[0]!;
        if (name && !name.startsWith('type ')) use(name, rel);
      }
    }
  }
}

const pkgDir = join(repo, 'node_modules/@lucide/angular');
const version = (JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8')) as { version: string }).version;
const dts = readFileSync(join(pkgDir, 'types/lucide-angular.d.ts'), 'utf8');
const selectors = new Map<string, string[]>();
for (const match of dts.matchAll(/ɵɵComponentDeclaration<(Lucide\w+), "([^"]+)"/g)) {
  selectors.set(
    match[1]!,
    match[2]!.split(',').map((part) => part.trim().replace(/^svg\[(\w+)\]$/, '$1')),
  );
}
const aliases = new Map<string, string>();
for (const match of dts.matchAll(/export declare const (Lucide\w+): typeof (Lucide\w+);/g)) aliases.set(match[1]!, match[2]!);

interface Entry {
  import: string;
  from: string;
  selector: string;
  template: string;
  renamedFrom?: string;
  usedIn: string[];
  files: string[];
}
const icons: Record<string, Entry> = {};
const missing: string[] = [];
for (const name of [...uses.keys()].sort()) {
  const asked = `Lucide${name.replace(/Icon$/, '')}`;
  const cls = aliases.get(asked) ?? asked;
  const attrs = selectors.get(cls);
  if (!attrs) {
    missing.push(name);
    continue;
  }
  const files = [...uses.get(name)!].sort();
  const attr = attrs[0]!;
  icons[name] = {
    import: cls,
    from: '@lucide/angular',
    selector: `svg[${attr}]`,
    template: `<svg ${attr} />`,
    ...(cls === asked ? {} : { renamedFrom: asked }),
    usedIn: [...new Set(files.map((file) => file.split('/')[0]!))].sort(),
    files,
  };
}
if (missing.length) throw new Error(`not in @lucide/angular ${version}: ${missing.join(', ')}`);

// The five names of each icon a file of the registry draws.
//
// shadcn's file gives one IconPlaceholder per icon, and within one file a lucide name always has
// the same four other names, so a file of t0 reads the row of its lucide class from the file of
// shadcn's it is a port of. The same lucide name has other names in another file (a select's
// chevron is Tabler's IconSelector, an accordion's is IconChevronDown), so no row is read across
// files, but for BORROWED.
const SRC = 'projects/registry/src';
/** The folders of the registry whose files draw icons. */
const SOURCES = ['ui', 'blocks', 'examples', 'components'];
/** shadcn's blocks that are not of a base: they import lucide-react itself, so its CLI leaves them Lucide in every library. */
const LEGACY_BLOCKS = 'registry/new-york-v4/blocks';
/**
 * An icon t0 draws where shadcn's file draws none, by t0's file and lucide name: the file of
 * shadcn's whose row it takes, and why that one.
 */
const BORROWED: Readonly<Record<string, Readonly<Record<string, { from: string; why: string }>>>> = {
  'ui/checkbox/checkbox.ts': { MinusIcon: { from: 'ui/input-otp.tsx', why: "shadcn's checkbox has no indeterminate mark, and its input-otp draws the one minus of the base" } },
  'ui/menubar/menubar.ts': {
    ChevronRightIcon: { from: 'ui/dropdown-menu.tsx', why: "shadcn's menubar renders the sub trigger of its dropdown-menu, which draws the chevron" },
  },
};

const classOf = (name: string): string | undefined => {
  const asked = `Lucide${name.replace(/Icon$/, '')}`;
  const cls = aliases.get(asked) ?? asked;
  return selectors.has(cls) ? cls : undefined;
};

/** Every row of names a file of shadcn's base gives, by lucide name: its IconPlaceholder elements, and its objects that hold the five names. */
function rowsOf(file: string): Map<string, IconNames> {
  const rows = new Map<string, IconNames>();
  if (!existsSync(file)) return rows;
  const source = readFileSync(file, 'utf8');
  const read = (text: string, assign: string) => {
    const row: Record<string, string> = {};
    for (const library of ICON_LIBRARIES) {
      const value = new RegExp(`\\b${library}${assign}\\s*"([A-Za-z0-9]+)"`).exec(text);
      if (value) row[library] = value[1]!;
    }
    if (!row['lucide']) return;
    const missing = ICON_LIBRARIES.filter((library) => !row[library]);
    if (missing.length) throw new Error(`${relative(clone, file)}: the icon ${row['lucide']} has no name for ${missing.join(', ')}.`);
    const before = rows.get(row['lucide']);
    if (before && JSON.stringify(before) !== JSON.stringify(row)) throw new Error(`${relative(clone, file)}: ${row['lucide']} has two rows of names. A file of t0 cannot tell which one an icon of it is.`);
    rows.set(row['lucide'], row as unknown as IconNames);
  };
  for (const match of source.matchAll(/<IconPlaceholder\b([^>]*?)\/?>/gs)) read(match[1]!, '=');
  for (const match of source.matchAll(/\{[^{}]*\blucide:\s*"[^"]+"[^{}]*\}/gs)) read(match[0], ':');
  return rows;
}

/** The file of shadcn's base a file of t0 is a port of: `ui/select/select.ts` is `ui/select.tsx`. */
const upstreamOf = (file: string) => file.replace(/^ui\/([^/]+)\/\1\.ts$/, 'ui/$1.tsx').replace(/\.ts$/, '.tsx');

interface Use {
  /** shadcn's file, under registry/bases/ui-sdk, whose rows these are. */
  from: string;
  /** The names of each lucide class the file draws. */
  icons: Record<string, IconNames>;
}
const drawn: Record<string, Use> = {};
const lucideOnly: Record<string, string> = {};
const unnamed: string[] = [];
const absent: string[] = [];
for (const folder of SOURCES) {
  for (const path of walk(join(repo, SRC, folder)).sort()) {
    if (path.endsWith('.spec.ts')) continue;
    const source = readFileSync(path, 'utf8');
    const imported = /import\s*\{([^}]*)\}\s*from\s*'@lucide\/angular'/.exec(source);
    if (!imported) continue;
    const file = relative(join(repo, SRC), path);
    const classes = imported[1]!
      .split(',')
      .map((part) => part.trim())
      .filter((part) => selectors.has(part) && part !== 'LucideDynamicIcon')
      .sort();
    const from = upstreamOf(file);
    const block = /^blocks\/([^/]+)\//.exec(file)?.[1];
    if (!existsSync(join(base, from))) {
      if (block && !existsSync(join(base, 'blocks', block)) && existsSync(join(clone, LEGACY_BLOCKS, block))) lucideOnly[file] = `${LEGACY_BLOCKS}/${block}`;
      else unnamed.push(`${file}: shadcn's base has no ${from}`);
      continue;
    }
    const byClass = new Map<string, IconNames>();
    const rows = (upstream: string) => {
      for (const [name, row] of rowsOf(join(base, upstream))) {
        const cls = classOf(name);
        if (!cls) continue;
        const before = byClass.get(cls);
        if (before && JSON.stringify({ ...before, lucide: '' }) !== JSON.stringify({ ...row, lucide: '' })) throw new Error(`${upstream}: two lucide names of ${cls} have other names in the other libraries.`);
        if (!before) byClass.set(cls, row);
      }
    };
    rows(from);
    const use: Use = { from, icons: {} };
    for (const cls of classes) {
      let row = byClass.get(cls);
      if (!row) {
        for (const [name, borrowed] of Object.entries(BORROWED[file] ?? {})) if (classOf(name) === cls) row = rowsOf(join(base, borrowed.from)).get(name);
      }
      if (!row) {
        unnamed.push(`${file}: ${cls} (${from} has ${[...byClass.keys()].join(', ') || 'no icon'})`);
        continue;
      }
      use.icons[cls] = row;
      for (const library of DATA_LIBRARIES) if (!iconSource(repo, library, row[library])) absent.push(`${file}: ${library} ${row[library]} (for ${cls})`);
    }
    drawn[file] = use;
  }
}
if (unnamed.length) throw new Error(`shadcn gives no names for ${unnamed.length} icon(s). Name the file of shadcn's whose row each takes in BORROWED:\n${unnamed.join('\n')}`);
if (absent.length) throw new Error(`${absent.length} name(s) are not in the installed package of their library:\n${[...new Set(absent)].join('\n')}`);

const sites = (files: string[]) =>
  files.reduce((sum, file) => sum + [...readFileSync(join(repo, SRC, file), 'utf8').matchAll(/<svg\b[^>]*?\s(?:lucide[A-Z]\w*|\[lucideIcon\])/gs)].length, 0);
const all = Object.values(icons);
const inScope = (entry: Entry) => entry.usedIn.some((dir) => dir === 'ui' || dir === 'blocks');
const out = {
  $comment:
    'Generated from the lucide="…" names in shadcn\'s registry/bases/ui-sdk, the names its apps/v4/examples import from lucide-react, and the typings of @lucide/angular. A file under examples/aria, examples/base, examples/radix or examples/ui-sdk is a docs example of apps/v4, and every other file is in the base. `uses` holds, for each file of projects/registry/src that draws an icon, the name each lucide class of it has in shadcn\'s five libraries, read from the IconPlaceholder of shadcn\'s file. `lucideOnly` holds the files of the blocks shadcn does not write on a base: they import lucide-react there, and draw Lucide in every library. Do not edit by hand. How to use it: projects/registry/src/agent/icons.md.',
  package: '@lucide/angular',
  version,
  counts: {
    total: all.length,
    uiAndBlocks: all.filter(inScope).length,
    ui: all.filter((entry) => entry.usedIn.includes('ui')).length,
    uses: {
      files: Object.keys(drawn).length,
      icons: Object.values(drawn).reduce((sum, use) => sum + Object.keys(use.icons).length, 0),
      sites: sites(Object.keys(drawn)),
    },
    lucideOnly: { files: Object.keys(lucideOnly).length, sites: sites(Object.keys(lucideOnly)) },
  },
  libraries: Object.fromEntries(DATA_LIBRARIES.map((library) => [library, { package: ICON_PACKAGES[library], version: packageVersion(repo, ICON_PACKAGES[library]) }])),
  dynamic: unread.sort(),
  icons,
  borrowed: BORROWED,
  uses: drawn,
  lucideOnly,
};
writeFileSync(join(repo, 'projects/registry/icon-map.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out.counts), 'dynamic:', unread);
