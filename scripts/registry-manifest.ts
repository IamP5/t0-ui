// Builds the shadcn registry manifest from the source tree. Nothing in it is written by hand
// except the titles and descriptions in ITEM_META.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import postcss, { type AtRule, type Rule } from 'postcss';
import ts from 'typescript';

import {
  ACCENTS,
  BASE_COLORS,
  DEFAULT_PRESET,
  MOTION_LEVELS,
  MOTION_LEVEL_SELECTOR,
  compileTheme,
  motionLevelVars,
  themeToCss,
  type ThemePreset,
} from '../packages/theme/src';
import { componentParts, demoTemplate, renderAgentGuide, renderSkill } from './agent-guide';

export type ItemType = 'registry:ui' | 'registry:lib' | 'registry:theme' | 'registry:item';
export type FileType = 'registry:ui' | 'registry:lib' | 'registry:file';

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

export interface RegistryItem {
  readonly name: string;
  readonly type: ItemType;
  readonly title: string;
  readonly description: string;
  readonly dependencies?: readonly string[];
  readonly registryDependencies?: readonly string[];
  readonly files?: readonly RegistryFile[];
  readonly cssVars?: CssVars;
  readonly css?: CssTree;
  readonly docs?: string;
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

/** One entry per folder in `projects/registry/src/ui/` and per file in `projects/registry/src/lib/`. */
export const ITEM_META: Readonly<Record<string, Meta>> = {
  accordion: {
    title: 'Accordion',
    description: 'Stacked headings that expand and collapse their panels, with animated height.',
  },
  button: {
    title: 'Button',
    description: 'A button with variants and sizes, and press feedback from the motion foundation.',
  },
  dialog: {
    title: 'Dialog',
    description: 'A modal window over the page, with backdrop, title, description and close button.',
  },
  badge: {
    title: 'Badge',
    description: 'A small label for a status, count or category.',
  },
  card: {
    title: 'Card',
    description: 'A surface that groups a header, content and footer.',
  },
  checkbox: {
    title: 'Checkbox',
    description: 'A control that toggles between checked, unchecked and mixed.',
  },
  field: {
    title: 'Field',
    description: 'Wraps a form control with its label, description and error message.',
  },
  'form-touch': {
    title: 'Form touch',
    description: 'Gives a ui-sdk control the touch output Angular forms use to mark a field touched.',
  },
  label: {
    title: 'Label',
    description: 'An accessible label for a form control.',
  },
  menu: {
    title: 'Menu',
    description: 'A list of actions or options that opens from a trigger.',
  },
  popup: {
    title: 'Popup',
    description: 'Shared helpers for popup content parts: open state and lazy content.',
  },
  separator: {
    title: 'Separator',
    description: 'A line that divides content, horizontally or vertically.',
  },
  textarea: {
    title: 'Textarea',
    description: 'A multi-line text field.',
  },
  input: {
    title: 'Input',
    description: 'A single-line text field.',
  },
  popover: {
    title: 'Popover',
    description: 'Floating content anchored to a trigger, for rich content that is not a menu.',
  },
  switch: {
    title: 'Switch',
    description: 'A control that toggles a setting on or off.',
  },
  tabs: {
    title: 'Tabs',
    description: 'Layered panels shown one at a time, with a sliding indicator under the active tab.',
  },
  tooltip: {
    title: 'Tooltip',
    description: 'A short label that appears when a control is hovered or focused.',
  },
  utils: {
    title: 'Utils',
    description: 'The cn helper that merges Tailwind classes.',
  },
};

export interface SourceTree {
  /** Repo root. Paths in the manifest are relative to it. */
  readonly root: string;
  /** Registry URL without a trailing slash, such as `https://t0.dev`. Items live at `<url>/r/<name>.json`. */
  readonly url: string;
  /** Exact versions or ranges of every npm package registry code may import. */
  readonly versions: Readonly<Record<string, string>>;
  readonly meta?: Readonly<Record<string, Meta>>;
}

export const UI_DIR = 'projects/registry/src/ui';
export const LIB_DIR = 'projects/registry/src/lib';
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

export function parseImports(source: string): string[] {
  return ts.preProcessFile(source, true, true).importedFiles.map((f) => f.fileName);
}

export type ImportRef =
  | { readonly kind: 'npm'; readonly packages: readonly string[] }
  | { readonly kind: 'registry'; readonly item: string }
  | { readonly kind: 'none' };

export function classifyImport(specifier: string, file: string): ImportRef {
  if (specifier.startsWith('./')) return { kind: 'none' };
  if (specifier.startsWith('.')) {
    throw new Error(
      `${file}: "${specifier}" leaves the component folder. Import @/components/ui/<name>/<name> or @/lib/<name>.`,
    );
  }
  const ui = /^@\/components\/ui\/([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(specifier);
  if (ui && ui[1] === ui[2]) return { kind: 'registry', item: ui[1] };
  const lib = /^@\/lib\/([a-z0-9-]+)$/.exec(specifier);
  if (lib) return { kind: 'registry', item: lib[1] };
  if (specifier.startsWith('@/')) {
    throw new Error(
      `${file}: "${specifier}" is not a form the shadcn CLI rewrites. Use @/components/ui/<name>/<name> or @/lib/<name>.`,
    );
  }
  const pkg = packageName(specifier);
  if (PROVIDED.test(pkg)) return { kind: 'none' };
  if (pkg === '@ui-sdk/angular') return { kind: 'npm', packages: ['@ui-sdk/angular', '@ui-sdk/core'] };
  return { kind: 'npm', packages: [pkg] };
}

function packageName(specifier: string): string {
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

export interface Dependencies {
  readonly dependencies: string[];
  readonly registryDependencies?: string[];
}

/** `known` holds every item name that exists, so a typo in an import fails here, not on install. */
export function deriveDependencies(
  files: readonly { readonly path: string; readonly content: string }[],
  self: string,
  tree: Pick<SourceTree, 'url' | 'versions'>,
  known: ReadonlySet<string>,
): Dependencies {
  const npm = new Set<string>();
  const registry = new Set<string>();
  for (const file of files) {
    if (!file.path.endsWith('.ts')) continue;
    for (const specifier of parseImports(file.content)) {
      const ref = classifyImport(specifier, file.path);
      if (ref.kind === 'npm') ref.packages.forEach((p) => npm.add(p));
      if (ref.kind === 'registry' && ref.item !== self) {
        if (!known.has(ref.item)) {
          throw new Error(`${file.path}: imports registry item "${ref.item}", which does not exist.`);
        }
        registry.add(ref.item);
      }
    }
  }
  const registryDependencies = [...registry].sort().map((name) => itemUrl(tree.url, name));
  return {
    dependencies: [...npm].sort().map((pkg) => {
      const version = tree.versions[pkg];
      if (!version) {
        throw new Error(`${self}: imports "${pkg}", which is not in the root package.json dependencies.`);
      }
      return `${pkg}@${version}`;
    }),
    ...(registryDependencies.length > 0 && { registryDependencies }),
  };
}

export const itemUrl = (url: string, name: string) => `${url}/r/${name}.json`;

function metaFor(name: string, meta: Readonly<Record<string, Meta>>, where: string): Meta {
  const entry = meta[name];
  if (!entry) {
    throw new Error(
      `${where}/${name} has no entry in ITEM_META (scripts/registry-manifest.ts). Add its title and description.`,
    );
  }
  return entry;
}

const isSpec = (file: string) => file.endsWith('.spec.ts');

const listDir = (dir: string) => (existsSync(dir) ? readdirSync(dir).sort() : []);

function componentNames(root: string): string[] {
  return listDir(join(root, UI_DIR)).filter((n) => statSync(join(root, UI_DIR, n)).isDirectory());
}

function libNames(root: string): string[] {
  return listDir(join(root, LIB_DIR))
    .filter((f) => f.endsWith('.ts') && !isSpec(f))
    .map((f) => f.slice(0, -'.ts'.length));
}

function read(root: string, path: string) {
  return { path, content: readFileSync(join(root, path), 'utf8') };
}

export function componentItems(tree: SourceTree, known: ReadonlySet<string>): RegistryItem[] {
  const meta = tree.meta ?? ITEM_META;
  return componentNames(tree.root).map((name) => {
    const { title, description } = metaFor(name, meta, UI_DIR);
    const dir = join(tree.root, UI_DIR, name);
    const files = readdirSync(dir)
      .filter((f) => !isSpec(f) && statSync(join(dir, f)).isFile())
      .sort()
      .map((f) => read(tree.root, `${UI_DIR}/${name}/${f}`));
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
  const meta = tree.meta ?? ITEM_META;
  return libNames(tree.root).map((name) => {
    const { title, description } = metaFor(name, meta, LIB_DIR);
    const file = read(tree.root, `${LIB_DIR}/${name}.ts`);
    return {
      name,
      type: 'registry:lib',
      title,
      description,
      ...deriveDependencies([file], name, tree, known),
      files: [{ path: file.path, type: 'registry:lib', target: `@lib/${name}.ts` }],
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

/** The default theme, one per base color, one per accent over the default base, one per motion level. */
export function themeItems(): RegistryItem[] {
  const item = (name: string, title: string, description: string, preset: ThemePreset): RegistryItem => ({
    name,
    type: 'registry:theme',
    title,
    description,
    ...themeCss(preset),
  });
  return [
    item('theme', 'Default theme', 'The default t0 theme: neutral colors, default radius, shadows and motion.', DEFAULT_PRESET),
    ...BASE_COLORS.filter((b) => b !== DEFAULT_PRESET.baseColor).map((baseColor) =>
      item(`theme-${baseColor}`, `${titleCase(baseColor)} theme`, `The default theme on the ${baseColor} base color.`, {
        ...DEFAULT_PRESET,
        baseColor,
      }),
    ),
    ...ACCENTS.filter((a) => a !== DEFAULT_PRESET.accent).map((accent) =>
      item(`theme-${accent}`, `${titleCase(accent)} theme`, `The default theme with ${accent} as the primary color.`, {
        ...DEFAULT_PRESET,
        accent,
      }),
    ),
    ...MOTION_LEVELS.filter((m) => m !== DEFAULT_PRESET.motion).map((motion) =>
      item(
        `theme-motion-${motion}`,
        `${titleCase(motion)} motion theme`,
        `The default theme with the ${motion} motion level. An explicit data-motion attribute still wins.`,
        { ...DEFAULT_PRESET, motion },
      ),
    ),
  ];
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
    item('motion', 'Motion', 'Motion tokens and the motion-* Tailwind utilities.'),
    item('typeset', 'Typeset', 'Prose styles for long-form text under a .typeset class.'),
  ];
}

export function componentsJson(url: string): string {
  return `${JSON.stringify(
    {
      $schema: 'https://ui.shadcn.com/schema.json',
      style: 't0',
      rsc: false,
      tsx: true,
      tailwind: { config: '', css: APP_LAYOUT.css, baseColor: 'neutral', cssVariables: true },
      aliases: APP_LAYOUT.aliases,
      registries: { '@t0': `${url}/r/{name}.json` },
    },
    null,
    2,
  )}\n`;
}

/** `@ui-sdk/core/layer.css` declares the layer order, so it must come before Tailwind. */
export function initStylesheet(): string {
  return [
    `@import "@ui-sdk/core/layer.css";`,
    `@import "tailwindcss";`,
    ...STYLESHEETS.map((s) => `${stylesheetImport(s)};`),
    '',
    themeToCss(compileTheme(DEFAULT_PRESET)),
  ].join('\n');
}

const SKILL_FILE = `${GENERATED_DIR}/skill/SKILL.md`;

/** What an agent needs to build with the installed components. Served as /llms.txt too. */
export function agentGuide(registry: Registry, tree: SourceTree): string {
  return renderAgentGuide({
    template: read(tree.root, AGENT_GUIDE).content,
    url: tree.url,
    shadcnVersion: SHADCN_VERSION,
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
          parts: componentParts(read(tree.root, `${UI_DIR}/${name}/${name}.ts`).content),
          example: demoTemplate(read(tree.root, demo).content, demo),
        };
      }),
    items: registry.items.map(({ name, type, description }) => ({ name, type, description })),
  });
}

export function generatedFiles(registry: Registry, tree: SourceTree): GeneratedFile[] {
  return [
    { path: `${GENERATED_DIR}/init/components.json`, content: componentsJson(tree.url) },
    { path: `${GENERATED_DIR}/init/styles.css`, content: initStylesheet() },
    { path: SKILL_FILE, content: renderSkill(agentGuide(registry, tree)) },
  ];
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
  const utils = read(tree.root, `${LIB_DIR}/utils.ts`);
  const { dependencies } = deriveDependencies([utils], 'utils', tree, new Set());
  const core = `@ui-sdk/core@${tree.versions['@ui-sdk/core']}`;
  return {
    name: 'init',
    type: 'registry:item',
    title: 'Init',
    description:
      'Sets up a new Angular app: components.json, src/styles.css with the default theme, motion and typeset, and the cn helper.',
    dependencies: [...new Set([core, ...dependencies])].sort(),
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
  const known = new Set([...componentNames(tree.root), ...libNames(tree.root)]);
  const items = [
    initItem(tree),
    skillItem(),
    ...libItems(tree, known),
    ...stylesheetItems(),
    ...themeItems(),
    ...componentItems(tree, known),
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
