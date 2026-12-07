// Scans shadcn's ui-sdk base for the lucide names IconPlaceholder draws and resolves each against
// the installed @lucide/angular typings. Usage:
//   pnpm exec tsx gen-icon-map.ts <shadcn apps/v4 dir> <repo root>   (writes projects/registry/icon-map.json)
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const [clone, repo] = process.argv.slice(2);
if (!clone || !repo) throw new Error('usage: gen-icon-map.ts <shadcn apps/v4 dir> <repo root>');
const base = join(clone, 'registry/bases/ui-sdk');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : /\.tsx?$/.test(name) ? [path] : [];
  });
}

const uses = new Map<string, Set<string>>();
const unread: string[] = [];
for (const file of walk(base)) {
  const source = readFileSync(file, 'utf8');
  const rel = relative(base, file);
  for (const match of source.matchAll(/\blucide(?:=|:\s*)"([A-Za-z0-9]+)"/g)) {
    if (!uses.has(match[1]!)) uses.set(match[1]!, new Set());
    uses.get(match[1]!)!.add(rel);
  }
  for (const match of source.matchAll(/\blucide=\{([^}]*)\}/g)) unread.push(`${rel}: lucide={${match[1]}}`);
  if (/from "lucide-react"/.test(source)) unread.push(`${rel}: imports lucide-react directly`);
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
    'Generated from the lucide="…" names in shadcn\'s registry/bases/ui-sdk and the typings of @lucide/angular. Do not edit by hand. How to use it: projects/registry/src/agent/icons.md.',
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
