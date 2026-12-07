// Scans shadcn's ui-sdk base for the lucide names IconPlaceholder draws, and the base and the docs
// examples under apps/v4/examples for the names they import from lucide-react, and resolves each
// against the installed @lucide/angular typings. Reads two folders and no network. Usage:
//   pnpm exec tsx gen-icon-map.ts <shadcn apps/v4 dir> <repo root>   (writes projects/registry/icon-map.json)
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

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

const all = Object.values(icons);
const inScope = (entry: Entry) => entry.usedIn.some((dir) => dir === 'ui' || dir === 'blocks');
const out = {
  $comment:
    'Generated from the lucide="…" names in shadcn\'s registry/bases/ui-sdk, the names its apps/v4/examples import from lucide-react, and the typings of @lucide/angular. A file under examples/aria, examples/base, examples/radix or examples/ui-sdk is a docs example of apps/v4, and every other file is in the base. Do not edit by hand. How to use it: projects/registry/src/agent/icons.md.',
  package: '@lucide/angular',
  version,
  counts: {
    total: all.length,
    uiAndBlocks: all.filter(inScope).length,
    ui: all.filter((entry) => entry.usedIn.includes('ui')).length,
  },
  dynamic: unread.sort(),
  icons,
};
writeFileSync(join(repo, 'projects/registry/icon-map.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out.counts), 'dynamic:', unread);
