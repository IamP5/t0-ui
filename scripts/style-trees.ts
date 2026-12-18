// Writes the trees of components, one per style: projects/registry/styles/ui-sdk-<style>/ui. A
// tree holds every file of projects/registry/src/ui, with each `cn-*` name of a component
// replaced by the tokens of that style (style-transform.ts). Git ignores the trees. They are the
// Angular twin of shadcn's apps/v4/styles/<base>-<style>/ui.
//
// `@/components/ui/*` names the tree of SPEC_STYLE in the specs, the registry tests and every rule that
// reads utilities, and the tree of SITE_STYLE in the docs app, so all of them see finished components
// and never the source.
// Specs and meta.json files go with their component, because those consumers read them there.
//
// `syncTrees()` writes only the files that changed and deletes what the source no longer has, so
// a script that reads a tree calls it first and never reads a stale one.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { SPEC_STYLE, SOURCE_UI_DIR, STYLES, TREES_DIR, createStyleMap, styleCssPath, treeUiDir, type StyleName } from './styles';
import { KEPT, transformStyle } from './style-transform';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ALIAS = '@/components/ui/';
const NAME_IN_SOURCE = /(?<![\w-])cn-[a-z0-9]+(?:-[a-z0-9]+)*(?![\w-])/g;

const isSource = (file: string) => file.endsWith('.ts') && !file.endsWith('.spec.ts') && !file.endsWith('.d.ts');
const isCode = (file: string) => file.endsWith('.ts');
const isShipped = (file: string) => !file.endsWith('.spec.ts') && !file.endsWith('.meta.json') && !file.endsWith('.md');

/** The style map of one style, from its checked-in file. */
export function readStyleMap(style: StyleName, root: string = ROOT): Map<string, string[]> {
  const path = join(root, styleCssPath(style));
  if (!existsSync(path)) throw new Error(`${styleCssPath(style)} does not exist. scripts/gen-styles.ts --clone <path to shadcn-ui/ui apps/v4> writes it.`);
  return createStyleMap(readFileSync(path, 'utf8'));
}

/**
 * The import paths of a file that moves from the source folder to a tree. A relative path that
 * leaves the component's folder is written again from the new place. In a tree other than the one
 * `@/components/ui/*` names, an import of another component becomes relative, so that every tree
 * imports only its own components.
 */
export function moved(text: string, from: string, to: string, style: StyleName, source: string = SOURCE_UI_DIR): string {
  return text.replace(/(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])([^'"\n]+)\2/g, (whole, head: string, quote: string, spec: string) => {
    if (spec.startsWith(ALIAS) && style !== SPEC_STYLE) return `${head}${quote}../${spec.slice(ALIAS.length)}${quote}`;
    if (!spec.startsWith('../')) return whole;
    const target = posix.join(posix.dirname(from), spec);
    if (target.startsWith(`${source}/`)) return whole;
    const again = posix.relative(posix.dirname(to), target);
    return `${head}${quote}${again.startsWith('.') ? again : `./${again}`}${quote}`;
  });
}

/**
 * The file `file` of the source folder in the look of `style`: a component with each `cn-*` name
 * replaced by the style's tokens, any other file as it is. A tree holds this text with its import
 * paths moved, and a registry item of the style ships it.
 */
export function styledSource(style: StyleName, file: string, root: string = ROOT, source: string = SOURCE_UI_DIR, map: ReadonlyMap<string, readonly string[]> = styleMapOf(style, root)): string {
  const from = `${source}/${file}`;
  const text = readFileSync(join(root, from), 'utf8');
  return isSource(file) ? transformStyle(text, from, map) : text;
}

const maps = new Map<string, Map<string, string[]>>();
/** `readStyleMap`, read once per style and root. */
function styleMapOf(style: StyleName, root: string): Map<string, string[]> {
  const key = `${root}\n${style}`;
  if (!maps.has(key)) maps.set(key, readStyleMap(style, root));
  return maps.get(key)!;
}

export interface TreeResult {
  readonly style: StyleName;
  readonly files: number;
  readonly written: number;
  readonly deleted: number;
  /** `cn-*` names the source writes that the style has no rule for, with the components that write them. */
  readonly noRule: Readonly<Record<string, readonly string[]>>;
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(join(dir, entry.name)).map((file) => `${entry.name}/${file}`) : [entry.name]));
}

/** Writes the tree of one style. `source` and `tree` are folders from `root`. */
export function writeTree(style: StyleName, root: string = ROOT, source: string = SOURCE_UI_DIR, tree: string = treeUiDir(style)): TreeResult {
  const map = readStyleMap(style, root);
  // The specs, the meta.json files and the prose for agents go to the tree that is tested and
  // shipped today. Another tree holds the components alone.
  const files = walk(join(root, source))
    .filter((file) => style === SPEC_STYLE || isShipped(file))
    .sort();
  const noRule: Record<string, string[]> = {};
  let written = 0;
  for (const file of files) {
    const from = `${source}/${file}`;
    const to = `${tree}/${file}`;
    if (isSource(file)) {
      for (const match of readFileSync(join(root, from), 'utf8').matchAll(NAME_IN_SOURCE)) {
        if (!map.has(match[0]) && !KEPT.has(match[0])) noRule[match[0]] = [...new Set([...(noRule[match[0]] ?? []), file.split('/')[0]!])];
      }
    }
    let text = styledSource(style, file, root, source, map);
    if (isCode(file)) text = moved(text, from, to, style, source);
    const target = join(root, to);
    if (existsSync(target) && readFileSync(target, 'utf8') === text) continue;
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text);
    written++;
  }
  let deleted = 0;
  const wanted = new Set(files);
  if (existsSync(join(root, tree))) {
    for (const file of walk(join(root, tree))) {
      if (wanted.has(file)) continue;
      rmSync(join(root, tree, file));
      deleted++;
    }
    for (const entry of readdirSync(join(root, tree), { withFileTypes: true })) {
      if (entry.isDirectory() && readdirSync(join(root, tree, entry.name)).length === 0) rmSync(join(root, tree, entry.name), { recursive: true });
    }
  }
  return { style, files: files.length, written, deleted, noRule };
}

let synced = false;

/**
 * Brings every tree in step with the source and the style files. A script that reads a tree calls
 * it once before it reads. It costs a second when nothing changed, and it writes no file then.
 */
export function syncTrees(styles: readonly StyleName[] = STYLES, root: string = ROOT): TreeResult[] {
  const results = styles.map((style) => writeTree(style, root));
  // A tree of a style that is no longer one of STYLES would still be compiled by a glob.
  const trees = join(root, TREES_DIR);
  if (existsSync(trees)) {
    const known = new Set(STYLES.map((style) => relative(TREES_DIR, dirname(treeUiDir(style)))));
    for (const entry of readdirSync(trees, { withFileTypes: true })) {
      if (entry.isDirectory() && !known.has(entry.name)) rmSync(join(trees, entry.name), { recursive: true });
    }
  }
  synced = true;
  return results;
}

/** `syncTrees()` once per process. */
export function ensureTrees(): void {
  if (!synced) syncTrees();
}

export const treeExists = (style: StyleName, root: string = ROOT) => existsSync(join(root, treeUiDir(style))) && statSync(join(root, treeUiDir(style))).isDirectory();
