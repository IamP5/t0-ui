// Builds the shadcn registry manifest from the source tree. Nothing in it is written by hand
// except the title and description in each item's `<name>.meta.json`.
//
// A registry is built for one style: each component is its source with every `cn-*` name written
// out as that style's utilities (scripts/style-transform.ts), which is what the tree of the style
// holds. `pnpm registry:build` builds one per style into `r/styles/ui-sdk-<style>/`, as shadcn
// does, and the default style once more into `r/`. Every item of a build names its dependencies
// inside the same folder, so a block of the nova folder installs nova's components.
//
// A registry is also built for one icon library. The sources draw Lucide. For Tabler, Hugeicons,
// Phosphor or Remix Icon each file is written with that library's icons (scripts/icon-transform.ts),
// as shadcn's CLI writes a React file for the `iconLibrary` of components.json. That CLI rewrites
// JSX only and its registry address takes `{style}` and `{name}` alone, so the registry serves the
// result: `r/styles/ui-sdk-<style>/<library>/`, and the Lucide build where it always was.
import { BASE, SOURCE_UI_DIR } from '../verification/ui-dir';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss, { type AtRule, type Rule } from 'postcss';
import { format, resolveConfig, type Options } from 'prettier';
import ts from 'typescript';

import {
  ACCENTS,
  BASE_COLORS,
  DEFAULT_PRESET,
  FONT_DEFINITIONS,
  MOTION_LEVELS,
  MOTION_LEVEL_SELECTOR,
  compileTheme,
  motionLevelVars,
  themeToCss,
  type ThemePreset,
} from '../packages/theme/src';
import { componentParts, demoTemplate, renderAgentGuide, renderSkill } from './agent-guide';
import { ICON_PACKAGES, isDataLibrary, packageVersion, type IconLibrary } from './icon-libraries';
import { transformIcons, type IconMap } from './icon-transform';
import { styledSource } from './style-trees';
import { STYLES, type StyleName } from './styles';

export type ItemType =
  | 'registry:ui'
  | 'registry:lib'
  | 'registry:hook'
  | 'registry:component'
  | 'registry:example'
  | 'registry:block'
  | 'registry:theme'
  | 'registry:style'
  | 'registry:font'
  | 'registry:item';
export type FileType =
  | 'registry:ui'
  | 'registry:lib'
  | 'registry:component'
  | 'registry:example'
  | 'registry:block'
  | 'registry:file';

export interface RegistryFile {
  readonly path: string;
  readonly type: FileType;
  readonly target: string;
}

export interface CssTree {
  readonly [selectorOrProperty: string]: string | CssTree;
}

export interface CssVars {
  readonly theme: Readonly<Record<string, string>>;
  readonly light: Readonly<Record<string, string>>;
  readonly dark: Readonly<Record<string, string>>;
}

/** The `font` of a `registry:font` item, as shadcn's apps/v4/registry/fonts.ts writes it. */
export interface RegistryFont {
  readonly family: string;
  readonly provider: 'google';
  readonly variable: string;
  readonly weight?: readonly string[];
  readonly subsets: readonly string[];
  readonly import: string;
  readonly dependency: string;
}

export interface RegistryItem {
  readonly name: string;
  readonly type: ItemType;
  readonly title: string;
  /** Every item has one but a font item, which has none upstream either. */
  readonly description?: string;
  readonly font?: RegistryFont;
  readonly dependencies?: readonly string[];
  readonly registryDependencies?: readonly string[];
  readonly files?: readonly RegistryFile[];
  readonly cssVars?: CssVars;
  readonly css?: CssTree;
  readonly docs?: string;
  /** Of a `registry:style` item only. `none` keeps the CLI from adding shadcn's own style index to it. */
  readonly extends?: 'none';
}

export interface Registry {
  readonly $schema: 'https://ui.shadcn.com/schema/registry.json';
  readonly name: string;
  readonly homepage: string;
  readonly items: readonly RegistryItem[];
}

/** A file the build writes before `shadcn build` reads it, because its content is computed. */
export interface GeneratedFile {
  readonly path: string;
  readonly content: string;
}

interface Meta {
  readonly title: string;
  readonly description: string;
}

export interface SourceTree {
  /** Repo root. Paths in the manifest are relative to it. */
  readonly root: string;
  /** Registry URL without a trailing slash, such as `https://t0.dev`. Items live under `<url>/r/`. */
  readonly url: string;
  /** Exact versions or ranges of every npm package registry code may import. */
  readonly versions: Readonly<Record<string, string>>;
  /** The style the components are written out in. Left out, it is DEFAULT_STYLE. */
  readonly style?: StyleName;
  /**
   * Where the items of this build are served, which is how they name each other: `flat` is
   * `<url>/r/<name>.json`, `style` is `<url>/r/styles/ui-sdk-<style>/<name>.json`. Left out, it is `flat`.
   */
  readonly folder?: 'flat' | 'style';
  /** The library the icons are written in. Left out, it is Lucide, which the sources draw. */
  readonly iconLibrary?: IconLibrary;
}

/** The style of the flat `r/<name>.json` items, and of an app that runs init: shadcn's `DEFAULT_CONFIG.style`. */
export const DEFAULT_STYLE: StyleName = 'rhea';
/** A style as components.json and the registry folders name it, such as `ui-sdk-rhea`. shadcn's `<base>-<style>`. */
export const styleId = (style: StyleName) => `${BASE}-${style}`;
/** The folder of a style's items under `r/`. */
export const styleFolder = (style: StyleName) => `styles/${styleId(style)}`;
export const styleOf = (tree: Pick<SourceTree, 'style'>): StyleName => tree.style ?? DEFAULT_STYLE;
/** The library of the flat items and of each style's own folder: shadcn's `DEFAULT_CONFIG.iconLibrary`, and what the sources draw. */
export const DEFAULT_ICON_LIBRARY: IconLibrary = 'lucide';
export const iconLibraryOf = (tree: Pick<SourceTree, 'iconLibrary'>): IconLibrary => tree.iconLibrary ?? DEFAULT_ICON_LIBRARY;
/** The folder under `r/` of a style's items in an icon library. Lucide's is the folder of the style. */
export const libraryFolder = (style: StyleName, library: IconLibrary = DEFAULT_ICON_LIBRARY) =>
  library === DEFAULT_ICON_LIBRARY ? styleFolder(style) : `${styleFolder(style)}/${library}`;
/** A style as a person reads it, such as `Rhea`. */
export const styleLabel = (style: StyleName) => `${style[0]!.toUpperCase()}${style.slice(1)}`;
export { STYLES, type StyleName };

/**
 * Where a component is written, and the path its registry item names for each of its files. The
 * content of an item is the file in the look of the build's style, not the file at this path:
 * see `shippedText`. The folder of a generated tree is in no item.
 */
export const UI_DIR = SOURCE_UI_DIR;
export const LIB_DIR = 'projects/registry/src/lib';
export const COMPONENTS_DIR = 'projects/registry/src/components';
export const EXAMPLES_DIR = 'projects/registry/src/examples';
export const BLOCKS_DIR = 'projects/registry/src/blocks';
export const STYLES_DIR = 'projects/registry/src/styles';
export const GENERATED_DIR = 'scripts/.generated';
export const AGENT_GUIDE = 'projects/registry/src/agent/guide.md';
/** One demo per component. The docs app renders it and the agent guide quotes its template. */
export const DEMOS_DIR = 'projects/docs/src/app/examples';
/** The CLI version every printed command pins. `scripts/check-install.ts` installs with it. */
export const SHADCN_VERSION = '4.24.1';

/** Where init puts things in the user's app. components.json's aliases must agree. */
export const APP_LAYOUT = {
  css: 'src/styles.css',
  stylesDir: 'src/styles',
  aliases: {
    components: '@/app/components',
    ui: '@/app/components/ui',
    lib: '@/app/lib',
    hooks: '@/app/hooks',
    utils: '@/app/lib/utils',
  },
  libDir: 'src/app/lib',
} as const;

/** Every Angular app already has these. Listing them would make the CLI reinstall them. */
const PROVIDED = /^(@angular\/|rxjs$|tslib$)/;

const IMPORT_FORMS = '@/components/ui/<name>/<name>, @/components/<name>, @/lib/<name> or, in a block, @/blocks/<file>';

export function parseImports(source: string): string[] {
  return ts.preProcessFile(source, true, true).importedFiles.map((f) => f.fileName);
}

export type ImportRef =
  | { readonly kind: 'npm'; readonly packages: readonly string[] }
  | { readonly kind: 'registry'; readonly item: string }
  /** A file directly under the blocks folder that several blocks share. Each block that imports it ships it. */
  | { readonly kind: 'shared'; readonly path: string }
  | { readonly kind: 'none' };

export function classifyImport(specifier: string, file: string): ImportRef {
  if (specifier.startsWith('./')) return { kind: 'none' };
  if (specifier.startsWith('.')) {
    throw new Error(
      `${file}: "${specifier}" leaves the component folder. Import ${IMPORT_FORMS}.`,
    );
  }
  const ui = /^@\/components\/ui\/([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(specifier);
  if (ui && ui[1] === ui[2]) return { kind: 'registry', item: ui[1] };
  const lib = /^@\/lib\/([a-z0-9-]+)$/.exec(specifier);
  if (lib) return { kind: 'registry', item: lib[1] };
  const component = /^@\/components\/([a-z0-9-]+)$/.exec(specifier);
  if (component) return { kind: 'registry', item: component[1] };
  const shared = /^@\/blocks\/([a-z0-9-]+)$/.exec(specifier);
  if (shared) return { kind: 'shared', path: `${BLOCKS_DIR}/${shared[1]}.ts` };
  if (specifier.startsWith('@/')) {
    throw new Error(`${file}: "${specifier}" is not a form the shadcn CLI rewrites. Use ${IMPORT_FORMS}.`);
  }
  const pkg = packageName(specifier);
  if (PROVIDED.test(pkg)) return { kind: 'none' };
  if (pkg === '@ui-sdk/angular') return { kind: 'npm', packages: ['@ui-sdk/angular', '@ui-sdk/core'] };
  return { kind: 'npm', packages: [pkg] };
}

/** The file a relative import in the file at `from` names. */
function fileOf(specifier: string, from: string): string {
  const path = posix.join(posix.dirname(from), specifier);
  return posix.extname(path) === '' ? `${path}.ts` : path;
}

function packageName(specifier: string): string {
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

export interface Dependencies {
  readonly dependencies: string[];
  readonly registryDependencies?: string[];
}

/**
 * `known` holds every item name that exists, so a typo in an import fails here, not on install.
 * `files` is every file the item ships: an import of another file next to one of them would be
 * missing in the app that installs the item.
 */
export function deriveDependencies(
  files: readonly { readonly path: string; readonly content: string }[],
  self: string,
  tree: Pick<SourceTree, 'url' | 'versions' | 'style' | 'folder' | 'iconLibrary'>,
  known: ReadonlySet<string>,
): Dependencies {
  const npm = new Set<string>();
  const registry = new Set<string>();
  for (const file of files) {
    if (!file.path.endsWith('.ts')) continue;
    for (const specifier of parseImports(file.content)) {
      const ref = classifyImport(specifier, file.path);
      if (specifier.startsWith('./')) {
        const path = fileOf(specifier, file.path);
        if (!files.some((f) => f.path === path)) {
          const module = /\/([a-z0-9-]+)\.ts$/.exec(path)?.[1];
          const how = path.startsWith(`${LIB_DIR}/`) && module ? ` Import ${path} as @/lib/${module}.` : '';
          throw new Error(`${file.path}: imports "${specifier}", which "${self}" does not ship.${how}`);
        }
      }
      if (ref.kind === 'npm') ref.packages.forEach((p) => npm.add(p));
      if (ref.kind === 'shared' && !files.some((f) => f.path === ref.path)) {
        throw new Error(`${file.path}: imports ${ref.path}, which "${self}" does not ship. Only a block ships a shared block file.`);
      }
      if (ref.kind === 'registry' && ref.item !== self) {
        if (!known.has(ref.item)) {
          throw new Error(`${file.path}: imports registry item "${ref.item}", which does not exist.`);
        }
        registry.add(ref.item);
      }
    }
  }
  const registryDependencies = [...registry].sort().map((name) => itemUrl(tree, name));
  return {
    dependencies: [...npm].sort().map((pkg) => {
      const version = tree.versions[pkg] ?? iconPackageVersion(pkg);
      if (!version) {
        throw new Error(`${self}: imports "${pkg}", which is not in the root package.json dependencies.`);
      }
      return `${pkg}@${version}`;
    }),
    ...(registryDependencies.length > 0 && { registryDependencies }),
  };
}

/** Where the item `name` of this build is served. An item names its dependencies by this address, so they are of its own style and icon library. */
export const itemUrl = (tree: Pick<SourceTree, 'url' | 'style' | 'folder' | 'iconLibrary'>, name: string) =>
  tree.folder === 'style' ? `${tree.url}/r/${libraryFolder(styleOf(tree), iconLibraryOf(tree))}/${name}.json` : `${tree.url}/r/${name}.json`;

const HERE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = 'projects/registry/src';
export const ICON_MAP = 'projects/registry/icon-map.json';

/**
 * The version an item asks of the package of an icon library: the installed one, whose files the
 * names of icon-map.json were checked against, and later ones of its major.
 */
function iconPackageVersion(pkg: string): string | undefined {
  const isIconData = (Object.values(ICON_PACKAGES) as string[]).includes(pkg) && pkg !== ICON_PACKAGES.lucide;
  return isIconData ? `^${packageVersion(HERE, pkg)}` : undefined;
}

const iconMaps = new Map<string, IconMap>();
function iconMapOf(root: string): IconMap {
  let map = iconMaps.get(root);
  if (!map) {
    if (!existsSync(join(root, ICON_MAP))) throw new Error(`${ICON_MAP} is missing, and it names the icons of each library. Run scripts/gen-icon-map.ts.`);
    iconMaps.set(root, (map = JSON.parse(readFileSync(join(root, ICON_MAP), 'utf8')) as IconMap));
  }
  return map;
}

/**
 * `text`, the text of the file at `path`, with its icons in the library of the build. A file
 * outside the folders that draw icons, and any file of a Lucide build, is returned as it is.
 */
export function withIcons(text: string, path: string, tree: Pick<SourceTree, 'root' | 'iconLibrary'>): string {
  const library = iconLibraryOf(tree);
  if (!isDataLibrary(library) || !path.endsWith('.ts') || path.endsWith('.d.ts')) return text;
  if (![UI_DIR, BLOCKS_DIR, EXAMPLES_DIR, COMPONENTS_DIR].some((dir) => path.startsWith(`${dir}/`))) return text;
  // The packages are read where this script is installed, also for a tree of files a test wrote somewhere else.
  return transformIcons(text, path.slice(SRC_DIR.length + 1), iconMapOf(tree.root), { kind: 'library', library, root: HERE });
}

const META_SUFFIX = '.meta.json';

/** `path` is `<folder>/<name>.meta.json`, next to the code it describes. It is never shipped. */
function readMeta(root: string, path: string): Meta {
  if (!existsSync(join(root, path))) {
    throw new Error(`${path} is missing. Create it with {"title": "...", "description": "..."}.`);
  }
  const { title, description } = JSON.parse(readFileSync(join(root, path), 'utf8')) as Partial<Meta>;
  if (typeof title !== 'string' || typeof description !== 'string') {
    throw new Error(`${path} needs a string "title" and a string "description".`);
  }
  return { title, description };
}

const isSpec = (file: string) => file.endsWith('.spec.ts');
const isShipped = (file: string) => !isSpec(file) && !file.endsWith(META_SUFFIX);

const listDir = (dir: string) => (existsSync(dir) ? readdirSync(dir).sort() : []);

function componentNames(root: string): string[] {
  return listDir(join(root, UI_DIR)).filter((n) => statSync(join(root, UI_DIR, n)).isDirectory());
}

/** Every shipped `.ts` file directly in `dir`, without the extension. A `.d.ts` file is no module: the item that needs it ships it. */
function moduleNames(root: string, dir: string): string[] {
  return listDir(join(root, dir))
    .filter((f) => f.endsWith('.ts') && !f.endsWith('.d.ts') && !isSpec(f))
    .map((f) => f.slice(0, -'.ts'.length));
}

const libNames = (root: string) => moduleNames(root, LIB_DIR);

/** A block is a folder. A `.ts` file next to the folders is shared by the blocks that import it. */
function blockNames(root: string): string[] {
  return listDir(join(root, BLOCKS_DIR)).filter((n) => statSync(join(root, BLOCKS_DIR, n)).isDirectory());
}

/** Every shipped file under `dir`, at any depth, as a path from the repo root. */
function shippedUnder(root: string, dir: string): string[] {
  return listDir(join(root, dir)).flatMap((entry) => {
    const path = `${dir}/${entry}`;
    if (statSync(join(root, path)).isDirectory()) return shippedUnder(root, path);
    return isShipped(entry) ? [path] : [];
  });
}

/** A source file as the build reads it for what it imports: with its icons in the library of the build. */
function read(tree: Pick<SourceTree, 'root' | 'iconLibrary'>, path: string) {
  return { path, content: withIcons(readFileSync(join(tree.root, path), 'utf8'), path, tree) };
}

/** Files an item of the lib folder ships beside its module. `icon` imports an SVG file as text, which `svg.d.ts` types. */
const LIB_FILES: Readonly<Record<string, readonly string[]>> = { icon: ['svg.d.ts'] };

export function componentItems(tree: SourceTree, known: ReadonlySet<string>): RegistryItem[] {
  return componentNames(tree.root).map((name) => {
    const { title, description } = readMeta(tree.root, `${UI_DIR}/${name}/${name}${META_SUFFIX}`);
    const dir = join(tree.root, UI_DIR, name);
    const files = readdirSync(dir)
      .filter((f) => isShipped(f) && statSync(join(dir, f)).isFile())
      .sort()
      .map((f) => read(tree, `${UI_DIR}/${name}/${f}`));
    if (files.length === 0) throw new Error(`${UI_DIR}/${name} has no files.`);
    return {
      name,
      type: 'registry:ui',
      title,
      description,
      ...deriveDependencies(files, name, tree, known),
      files: files.map((f) => ({
        path: f.path,
        type: 'registry:ui',
        target: `@ui/${name}/${f.path.slice(`${UI_DIR}/${name}/`.length)}`,
      })),
    };
  });
}

export function libItems(tree: SourceTree, known: ReadonlySet<string>): RegistryItem[] {
  return libNames(tree.root).map((name) => {
    const { title, description } = readMeta(tree.root, `${LIB_DIR}/${name}${META_SUFFIX}`);
    const files = [`${name}.ts`, ...(LIB_FILES[name] ?? [])].map((file) => read(tree, `${LIB_DIR}/${file}`));
    return {
      name,
      // shadcn's name for a hook starts with `use-`. The file stays in lib, where its importers look for it.
      type: name.startsWith('use-') ? 'registry:hook' : 'registry:lib',
      title,
      description,
      ...deriveDependencies(files, name, tree, known),
      files: files.map(({ path }) => ({ path, type: 'registry:lib', target: `@lib/${path.slice(`${LIB_DIR}/`.length)}` })),
    };
  });
}

/** One file per item: `<dir>/<name>.ts`, installed under the components alias. */
function moduleItems(
  tree: SourceTree,
  known: ReadonlySet<string>,
  dir: string,
  type: 'registry:component' | 'registry:example',
): RegistryItem[] {
  return moduleNames(tree.root, dir).map((name) => {
    const { title, description } = readMeta(tree.root, `${dir}/${name}${META_SUFFIX}`);
    const file = read(tree, `${dir}/${name}.ts`);
    return {
      name,
      type,
      title,
      description,
      ...deriveDependencies([file], name, tree, known),
      files: [{ path: file.path, type, target: `@components/${name}.ts` }],
    };
  });
}

export const exampleFrameItems = (tree: SourceTree, known: ReadonlySet<string>) =>
  moduleItems(tree, known, COMPONENTS_DIR, 'registry:component');

export const exampleItems = (tree: SourceTree, known: ReadonlySet<string>) =>
  moduleItems(tree, known, EXAMPLES_DIR, 'registry:example');

type SourceFile = ReturnType<typeof read>;

/**
 * The block's own files plus every shared file they import, and what those import in turn. A
 * relative import must name a file the block ships, so a card that was deleted or left out fails
 * here and not in the app that installs the block.
 */
function blockFiles(tree: SourceTree, name: string): SourceFile[] {
  const dir = `${BLOCKS_DIR}/${name}`;
  const files = new Map<string, SourceFile>();
  const queue = shippedUnder(tree.root, dir);
  for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
    if (files.has(path)) continue;
    if (!existsSync(join(tree.root, path))) throw new Error(`The ${name} block imports ${path}, which does not exist.`);
    const file = read(tree, path);
    files.set(path, file);
    if (!path.endsWith('.ts')) continue;
    for (const specifier of parseImports(file.content)) {
      const ref = classifyImport(specifier, path);
      if (ref.kind === 'shared') queue.push(ref.path);
      if (specifier.startsWith('./')) queue.push(fileOf(specifier, path));
    }
  }
  if (!files.has(`${dir}/index.ts`)) throw new Error(`${dir} has no index.ts.`);
  return [...files.values()].sort((a, b) => a.path.localeCompare(b.path));
}

/**
 * `index.ts`, every card and every shared file, with the dependencies of all of them. The CLI rewrites
 * an import of `@/blocks/<file>` to the place the file was installed, so the targets keep the folder shape.
 */
export function blockItems(tree: SourceTree, known: ReadonlySet<string>): RegistryItem[] {
  return blockNames(tree.root).map((name) => {
    const { title, description } = readMeta(tree.root, `${BLOCKS_DIR}/${name}/${name}${META_SUFFIX}`);
    const files = blockFiles(tree, name);
    return {
      name,
      type: 'registry:block',
      title,
      description,
      ...deriveDependencies(files, name, tree, known),
      files: files.map((f) => ({
        path: f.path,
        type: 'registry:block',
        target: `@components/${f.path.slice(`${BLOCKS_DIR}/`.length)}`,
      })),
    };
  });
}

/**
 * The CLI writes `light` to `:root`, `dark` to `.dark`, and `theme` into `@theme inline`. The
 * rest of the stylesheet `themeToCss` renders (radius scale, color-scheme, base layer, motion
 * level) travels as `css`. Every item states its motion level, the default one included.
 */
export function themeCss(preset: ThemePreset): { cssVars: CssVars; css: CssTree } {
  const compiled = compileTheme(preset);
  const sheet = postcss.parse(themeToCss(compiled));
  const theme: Record<string, string> = { ...compiled.theme };
  const css: Record<string, CssTree> = {};
  sheet.each((node) => {
    if (node.type === 'atrule' && node.name === 'theme') {
      node.walkDecls((d) => {
        const name = d.prop.slice(2);
        if (!d.prop.startsWith('--color-') && !(name in theme)) theme[name] = d.value;
      });
    } else if (node.type === 'rule' && (node.selector === ':root' || node.selector === '.dark')) {
      node.walkDecls((d) => {
        if (!d.prop.startsWith('--')) css[node.selector] = { ...css[node.selector], [d.prop]: d.value };
      });
    } else if (node.type === 'rule' || (node.type === 'atrule' && node.name === 'layer')) {
      const key = node.type === 'rule' ? node.selector : `@layer ${node.params}`;
      css[key] = toTree(node);
    }
  });
  if (Object.keys(compiled.motion).length > 0 && !(MOTION_LEVEL_SELECTOR in css)) {
    throw new Error(`themeToCss did not render the motion level under ${MOTION_LEVEL_SELECTOR}.`);
  }
  // The CLI merges blocks by selector and never removes one. An item that left the default
  // level out would keep the level of whichever theme was installed before it.
  css[MOTION_LEVEL_SELECTOR] ??= { ...motionLevelVars(preset.motion) };
  return { cssVars: { theme, light: compiled.light, dark: compiled.dark }, css };
}

function toTree(node: Rule | AtRule): CssTree {
  const out: Record<string, string | CssTree> = {};
  node.each((child) => {
    if (child.type === 'decl') out[child.prop] = child.value;
    if (child.type === 'rule') out[child.selector] = toTree(child);
    if (child.type === 'atrule') out[`@${child.name} ${child.params}`] = toTree(child);
  });
  return out;
}

const titleCase = (s: string) =>
  s.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

/** The default theme of the style, one per base color, one per accent over the default base, one per motion level. */
export function themeItems(style: StyleName = DEFAULT_STYLE): RegistryItem[] {
  const base = presetOf(style);
  const item = (name: string, title: string, description: string, preset: ThemePreset): RegistryItem => ({
    name,
    type: 'registry:theme',
    title,
    description,
    ...themeCss(preset),
  });
  return [
    item('theme', 'Default theme', 'The default t0 theme: neutral colors, default radius, shadows and motion.', base),
    ...BASE_COLORS.filter((b) => b !== base.baseColor).map((baseColor) =>
      item(`theme-${baseColor}`, `${titleCase(baseColor)} theme`, `The default theme on the ${baseColor} base color.`, {
        ...base,
        baseColor,
      }),
    ),
    ...ACCENTS.filter((a) => a !== base.accent).map((accent) =>
      // The charts of a theme item are the theme's own, as shadcn's `theme-<name>` items hold them.
      item(`theme-${accent}`, `${titleCase(accent)} theme`, `The default theme with ${accent} as the primary color.`, {
        ...base,
        accent,
        chartColor: accent,
      }),
    ),
    ...MOTION_LEVELS.filter((m) => m !== base.motion).map((motion) =>
      item(
        `theme-motion-${motion}`,
        `${titleCase(motion)} motion theme`,
        `The default theme with the ${motion} motion level. An explicit data-motion attribute still wins.`,
        { ...base, motion },
      ),
    ),
  ];
}

/**
 * shadcn's font items, apps/v4/registry/fonts.ts: `font-<name>` sets the font's own variable, and
 * `font-heading-<name>` sets `--font-heading`. An app that is not on Next.js gets the fontsource
 * package of `dependency`, its `@import`, and the variable set to `family`.
 */
export function fontItems(): RegistryItem[] {
  const fonts = Object.entries(FONT_DEFINITIONS);
  const item = ([name, definition]: (typeof fonts)[number], role: 'body' | 'heading'): RegistryItem => ({
    name: role === 'body' ? `font-${name}` : `font-heading-${name}`,
    title: role === 'body' ? definition.title : `${definition.title} (Heading)`,
    type: 'registry:font',
    font: {
      family: definition.stack,
      provider: 'google',
      variable: role === 'body' ? definition.variable : '--font-heading',
      ...(definition.weight ? { weight: [...definition.weight] } : {}),
      subsets: ['latin'],
      import: definition.import,
      dependency: definition.package,
    },
  });
  return [...fonts.map((font) => item(font, 'body')), ...fonts.map((font) => item(font, 'heading'))];
}

const STYLESHEETS = ['motion', 'typeset'] as const;

const stylesheetFile = (name: string): RegistryFile => ({
  path: `${STYLES_DIR}/${name}.css`,
  type: 'registry:file',
  target: `~/${APP_LAYOUT.stylesDir}/${name}.css`,
});

/**
 * The CLI dedupes an `@import` only when its text matches exactly, so init writes the same string.
 * It appends imports after the existing ones, so it cannot put layer.css first. Init does that.
 */
const stylesheetImport = (name: string) => `@import "./styles/${name}.css"`;

/**
 * Universal items: every file is `registry:file` with a `~/` target, so `shadcn add` copies them
 * verbatim, with or without components.json. Re-adding one with `--overwrite` updates the copy.
 */
export function stylesheetItems(): RegistryItem[] {
  const item = (name: (typeof STYLESHEETS)[number], title: string, description: string): RegistryItem => ({
    name,
    type: 'registry:item',
    title,
    description,
    files: [stylesheetFile(name)],
    css: { [stylesheetImport(name)]: {} },
    docs: `Without components.json the CLI skips the import. Add ${stylesheetImport(name)}; to src/styles.css after tailwindcss.`,
  });
  return [
    item('motion', 'Motion', 'Motion tokens, the motion-* Tailwind utilities, and the animate-caret-blink, shimmer, scroll-fade, scroll-fade-* and no-scrollbar utilities of shadcn.'),
    item('typeset', 'Typeset', 'Prose styles for long-form text under a .typeset class.'),
  ];
}

/**
 * The `@t0` namespace of an app. The CLI writes the app's `style` for `{style}`, so `@t0/button`
 * is the button of the style components.json names, and changing that one value changes the style
 * of everything installed afterwards.
 */
export const namespaceUrl = (url: string, library: IconLibrary = DEFAULT_ICON_LIBRARY) =>
  library === DEFAULT_ICON_LIBRARY ? `${url}/r/styles/{style}/{name}.json` : `${url}/r/styles/{style}/${library}/{name}.json`;

/**
 * `style` is shadcn's name of the base and the style, such as `ui-sdk-rhea`, as in a shadcn project.
 * `iconLibrary` is shadcn's key too. The CLI reads it to rewrite the icons of a React file and
 * leaves an Angular file as it is, so the `@t0` namespace names the folder of the library as well.
 */
export function componentsJson(url: string, style: StyleName = DEFAULT_STYLE, library: IconLibrary = DEFAULT_ICON_LIBRARY): string {
  // shadcn's `registry:base` item gives components.json the menu color and the menu accent of its
  // preset (buildRegistryBase of apps/v4/registry/config.ts), and so does the init here.
  const { menuColor, menuAccent } = presetOf(style);
  return `${JSON.stringify(
    {
      $schema: 'https://ui.shadcn.com/schema.json',
      style: styleId(style),
      rsc: false,
      tsx: true,
      tailwind: { config: '', css: APP_LAYOUT.css, baseColor: 'neutral', cssVariables: true },
      aliases: APP_LAYOUT.aliases,
      iconLibrary: library,
      menuColor,
      menuAccent,
      registries: { '@t0': namespaceUrl(url, library) },
    },
    null,
    2,
  )}\n`;
}

/**
 * HOOK (styles, phase 2): the theme an app gets when it runs the init of `style`. shadcn gives
 * each style a preset in `PRESETS` of apps/v4/registry/config.ts: nova's font is Geist, lyra and
 * sera have no radius, sera's base color is taupe. Here every style still gets DEFAULT_PRESET, as
 * before the styles. When packages/theme has a preset per style, return it here: `init`, the
 * `theme` item and the `theme-*` items of that style's folder all read this one function.
 */
export function presetOf(_style: StyleName): ThemePreset {
  return DEFAULT_PRESET;
}

/**
 * The fontsource packages of a preset's fonts: what shadcn's `registry:base` item installs through
 * its `font-<name>` and `font-heading-<name>` dependencies. A heading font that is the body font
 * is the body font's, as `buildRegistryBase` of apps/v4/registry/config.ts reads it.
 */
export function fontPackages(preset: ThemePreset): string[] {
  const heading = preset.fontHeading === 'inherit' ? [] : [FONT_DEFINITIONS[preset.fontHeading].package];
  return [...new Set([FONT_DEFINITIONS[preset.font].package, ...heading])];
}

/**
 * `@ui-sdk/core/layer.css` declares the layer order, so it must come before Tailwind. The fonts are
 * imported after the other imports, where the CLI puts the `@import` of a font item.
 */
export function initStylesheet(style: StyleName = DEFAULT_STYLE): string {
  return [
    `@import "@ui-sdk/core/layer.css";`,
    `@import "tailwindcss";`,
    ...STYLESHEETS.map((s) => `${stylesheetImport(s)};`),
    ...fontPackages(presetOf(style)).map((name) => `@import "${name}";`),
    '',
    themeToCss(compileTheme(presetOf(style))),
  ].join('\n');
}

const SKILL_FILE = `${GENERATED_DIR}/skill/SKILL.md`;

/** What an agent needs to build with the installed components. Served as /llms.txt too. */
export function agentGuide(registry: Registry, tree: SourceTree): string {
  return renderAgentGuide({
    template: read(tree, AGENT_GUIDE).content,
    url: tree.url,
    shadcnVersion: SHADCN_VERSION,
    styles: STYLES,
    defaultStyle: DEFAULT_STYLE,
    base: BASE,
    components: registry.items
      .filter((item) => item.type === 'registry:ui')
      .map(({ name, description }) => {
        const demo = `${DEMOS_DIR}/${name}-demo.ts`;
        if (!existsSync(join(tree.root, demo))) {
          throw new Error(`${UI_DIR}/${name} has no demo. Add ${demo}; the agent guide quotes its template.`);
        }
        return {
          name,
          description,
          parts: componentParts(read(tree, `${UI_DIR}/${name}/${name}.ts`).content),
          example: demoTemplate(read(tree, demo).content, demo),
        };
      }),
    items: registry.items.map(({ name, type, title, description }) => ({ name, type, description: description ?? title })),
  });
}

/** Whether the file is a component's code, which an item ships written out in a style and formatted. */
export const isStyled = (path: string) => path.startsWith(`${UI_DIR}/`) && path.endsWith('.ts');

let prettierOptions: Promise<Options> | undefined;

/**
 * The text an item ships for the file it names at `path`: a generated file, a component in the
 * look of the build's style, or the file as it is on disk. `generated` is `generatedFiles()` of
 * the same build.
 *
 * A component is formatted with the repo's Prettier options, because the inliner writes each
 * `cn-*` name out where it stood and leaves a line as long as the classes of the style. So is a
 * file whose icons were written for another library than Lucide, which leaves long lines too. No
 * other file is touched, so a helper, and an example and a block of a Lucide build, ship as they
 * are written.
 */
export async function shippedText(path: string, tree: SourceTree, generated: readonly GeneratedFile[]): Promise<string> {
  const made = generated.find((file) => file.path === path);
  if (made) return made.content;
  const source = readFileSync(join(tree.root, path), 'utf8');
  const text = withIcons(isStyled(path) ? styledSource(styleOf(tree), path.slice(UI_DIR.length + 1), tree.root, UI_DIR) : source, path, tree);
  if (!isStyled(path) && text === source) return source;
  // The options of this repo, also for a tree of files a test wrote somewhere else.
  prettierOptions ??= resolveConfig(join(HERE, UI_DIR, 'x.ts')).then((options) => options ?? {});
  return format(text, { ...(await prettierOptions), filepath: path });
}

export function generatedFiles(registry: Registry, tree: SourceTree): GeneratedFile[] {
  return [
    { path: `${GENERATED_DIR}/init/components.json`, content: componentsJson(tree.url, styleOf(tree), iconLibraryOf(tree)) },
    { path: `${GENERATED_DIR}/init/styles.css`, content: initStylesheet(styleOf(tree)) },
    { path: SKILL_FILE, content: renderSkill(agentGuide(registry, tree)) },
  ];
}

/**
 * The item shadcn calls a style's index: `styles/<base>-<style>/index.json`, of type
 * `registry:style`. It says which style a folder holds and installs what every component of the
 * style needs. An app is still set up with `init`, which also writes components.json.
 */
export function styleIndexItem(tree: SourceTree): RegistryItem {
  const style = styleOf(tree);
  const utils = read(tree, `${LIB_DIR}/utils.ts`);
  const { dependencies } = deriveDependencies([utils], 'utils', tree, new Set());
  return {
    name: 'index',
    type: 'registry:style',
    extends: 'none',
    title: styleId(style),
    description: `The ${styleLabel(style)} style of t0 on ui-sdk. \`style\` in components.json names it as ${styleId(style)}.`,
    dependencies: [...new Set([`@ui-sdk/core@${tree.versions['@ui-sdk/core']}`, ...dependencies])].sort(),
    registryDependencies: ['motion', 'typeset', 'utils'].map((name) => itemUrl(tree, name)),
  };
}

/** Universal, so it installs into any repo. `.agents/skills` is where this repo keeps the ui-sdk skill. */
export function skillItem(): RegistryItem {
  return {
    name: 'skill',
    type: 'registry:item',
    title: 'Agent skill',
    description: 'A skill file that tells a coding agent how to build with t0-ui in this app.',
    files: [{ path: SKILL_FILE, type: 'registry:file', target: '~/.agents/skills/t0-ui/SKILL.md' }],
    docs: 'The skill is at .agents/skills/t0-ui/SKILL.md. If your agent reads skills from another folder, such as .claude/skills, link or copy the t0-ui folder there.',
  };
}

const INIT_DOCS = `t0 is set up. Add components with: npx shadcn@${SHADCN_VERSION} add @t0/button
Switch themes with: npx shadcn@${SHADCN_VERSION} add @t0/theme-blue
Teach your coding agent the conventions with: npx shadcn@${SHADCN_VERSION} add @t0/skill`;

/**
 * Universal, because a non-universal item needs components.json to exist first, and init is what
 * writes it. Universal items cannot carry cssVars, so the default theme is inlined in styles.css,
 * in the same shape the CLI writes, so later theme installs edit it in place.
 */
export function initItem(tree: SourceTree): RegistryItem {
  const utils = read(tree, `${LIB_DIR}/utils.ts`);
  const { dependencies } = deriveDependencies([utils], 'utils', tree, new Set());
  const core = `@ui-sdk/core@${tree.versions['@ui-sdk/core']}`;
  return {
    name: 'init',
    type: 'registry:item',
    title: 'Init',
    description:
      'Sets up a new Angular app: components.json, src/styles.css with the default theme and its fonts, motion and typeset, and the cn helper.',
    dependencies: [...new Set([core, ...dependencies, ...fontPackages(presetOf(styleOf(tree)))])].sort(),
    files: [
      { path: `${GENERATED_DIR}/init/components.json`, type: 'registry:file', target: '~/components.json' },
      { path: `${GENERATED_DIR}/init/styles.css`, type: 'registry:file', target: `~/${APP_LAYOUT.css}` },
      ...STYLESHEETS.map(stylesheetFile),
      { path: utils.path, type: 'registry:file', target: `~/${APP_LAYOUT.libDir}/utils.ts` },
    ],
    docs: INIT_DOCS,
  };
}

export function buildRegistry(tree: SourceTree): Registry {
  const known = new Set([
    ...componentNames(tree.root),
    ...libNames(tree.root),
    ...moduleNames(tree.root, COMPONENTS_DIR),
  ]);
  const items = [
    styleIndexItem(tree),
    initItem(tree),
    skillItem(),
    ...libItems(tree, known),
    ...stylesheetItems(),
    ...themeItems(styleOf(tree)),
    ...fontItems(),
    ...componentItems(tree, known),
    ...exampleFrameItems(tree, known),
    ...exampleItems(tree, known),
    ...blockItems(tree, known),
  ];
  const seen = new Set<string>();
  for (const { name } of items) {
    if (seen.has(name)) throw new Error(`Two registry items are named "${name}".`);
    seen.add(name);
  }
  return {
    $schema: 'https://ui.shadcn.com/schema/registry.json',
    name: 't0',
    homepage: tree.url,
    items,
  };
}
