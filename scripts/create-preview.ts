// What the preview of the create page draws with: projects/docs/src/app/create/generated, which
// git ignores. ui.shadcn.com's create page previews an item in a frame that renders the authored
// components, with their `cn-*` names, under a stylesheet that holds every style, and puts
// `style-<name>` on the frame's body. This writes the same two things for the docs app:
//
//   ui, blocks, examples, components   The authored files of projects/registry/src, names kept, each import
//                                      of another of them pointing into this tree. The docs app's
//                                      `@/components/ui/*` is the t0 tree, where the names are gone.
//   views.ts                           pages/preview/views.ts over this tree.
//   styles/style-<name>.css            projects/registry/src/styles/style-<name>.css compiled by Tailwind
//                                      into `@layer base`, as apps/v4/app/style-registry.css imports it:
//                                      every literal utility of a component still beats its style.
//
//   icons/<library>.ts                 The data of every icon the tree draws, in one of the four libraries
//                                      that are not Lucide, from the installed package of the library.
//
// The docs app loads one stylesheet as text when its style is chosen: create/preview-style.ts.
// An icon of the tree is written as a pair, lucide's and the chosen library's, as
// scripts/icon-transform.ts says, and create/preview-icons.ts loads the data of the chosen library.
// Nothing outside the create page draws from this folder: the rest of the docs app draws in its own
// style, the demos ui.shadcn.com draws in rhea in the page and the card grid of its home page included.
// scripts/gen-create-preview.ts writes the folder, and `pnpm gen` runs it.
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { MENU_TRANSLUCENT_CLASS, THEME_VARS } from '../packages/theme/src/theme/compile';
import { DATA_LIBRARIES, iconSource, readIconData, type DataLibrary } from './icon-libraries';
import { transformIcons, type IconMap } from './icon-transform';
import { STYLES, STYLE_CSS_DIR, styleCssPath, type StyleName } from './styles';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export const PREVIEW_DIR = 'projects/docs/src/app/create/generated';
export const REGISTRY_SRC = 'projects/registry/src';
export const VIEWS_SOURCE = 'projects/docs/src/app/pages/preview/views.ts';
const DOCS_SRC = 'projects/docs/src';

/** The folders of the registry the preview draws from. Each is copied whole. */
export const COPIED = ['ui', 'blocks', 'examples', 'components'] as const;
/** An alias of tsconfig.json and the folder of the registry it names. */
const ALIASES: readonly (readonly [string, string])[] = [
  ['@/components/ui/', 'ui/'],
  ['@/components/example', 'components/example'],
  ['@/blocks/', 'blocks/'],
  ['@/examples/', 'examples/'],
];
/**
 * Modules both trees must read from one place: each holds an injection token that a page provides
 * and a block injects, and a copy would be another token.
 */
export const SHARED: Readonly<Record<string, string>> = { 'blocks/preview-context': '@/blocks/preview-context' };

const isCopied = (file: string) => file.endsWith('.ts') && !file.endsWith('.spec.ts') && !file.endsWith('.d.ts');
const IMPORT = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])([^'"\n]+)\2/g;

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(join(dir, entry.name)).map((file) => `${entry.name}/${file}`) : [entry.name]));
}

const relativeTo = (fromFile: string, target: string): string => {
  const path = posix.relative(posix.dirname(fromFile), target);
  return path.startsWith('.') ? path : `./${path}`;
};

/**
 * The text of a file that is written at `to`, a path under the preview folder. `from` is where a
 * relative import of the text is read from: the file's path under projects/registry/src, or null
 * for a file from elsewhere, which may have none.
 */
export function pointed(text: string, to: string, from: string | null = to): string {
  return text.replace(IMPORT, (whole, head: string, quote: string, spec: string) => {
    const alias = ALIASES.find(([prefix]) => spec.startsWith(prefix));
    if (alias) {
      const target = alias[1] + spec.slice(alias[0].length);
      return target in SHARED ? whole : `${head}${quote}${relativeTo(to, target)}${quote}`;
    }
    if (!spec.startsWith('.')) return whole;
    if (from === null) throw new Error(`${to} imports ${spec}. A file from outside ${REGISTRY_SRC} is copied to another folder, so it may import by alias only.`);
    const target = posix.join(posix.dirname(from), spec);
    if (target in SHARED) return `${head}${quote}${SHARED[target]}${quote}`;
    if ((COPIED as readonly string[]).includes(target.split('/')[0]!)) return whole;
    if (target.startsWith('lib/')) return `${head}${quote}@/${target}${quote}`;
    throw new Error(`${REGISTRY_SRC}/${from} imports ${spec}, which the preview of the create page neither copies nor shares. See scripts/create-preview.ts.`);
  });
}

export const ICON_MAP = 'projects/registry/icon-map.json';
/** The file of the create page that draws the chosen library, by its path under the preview folder. */
const PREVIEW_ICONS = '../preview-icons';
export const iconMap = (root: string = ROOT): IconMap => JSON.parse(readFileSync(join(root, ICON_MAP), 'utf8')) as IconMap;

/** The authored files and views.ts, each by its path under the preview folder. */
export function previewSources(root: string = ROOT): Map<string, string> {
  const files = new Map<string, string>();
  const map = iconMap(root);
  for (const folder of COPIED) {
    for (const file of walk(join(root, REGISTRY_SRC, folder)).sort()) {
      const path = `${folder}/${file}`;
      if (!isCopied(file) || path.replace(/\.ts$/, '') in SHARED) continue;
      files.set(path, transformIcons(pointed(readFileSync(join(root, REGISTRY_SRC, path), 'utf8'), path), path, map, { kind: 'preview', helpers: relativeTo(path, PREVIEW_ICONS) }));
    }
  }
  files.set('views.ts', `// ${VIEWS_SOURCE} over the files of this folder. Written by scripts/create-preview.ts.\n${pointed(readFileSync(join(root, VIEWS_SOURCE), 'utf8'), 'views.ts', null)}`);
  return files;
}

export const styleSheetPath = (style: StyleName) => `styles/style-${style}.css`;

interface Tailwind {
  readonly compile: (css: string, options: { base: string; onDependency: (path: string) => void }) => Promise<{ build: (candidates: string[]) => string }>;
  readonly optimize: (css: string, options: { minify: boolean }) => { code: string };
}
/** The compiler @tailwindcss/postcss runs in the docs build. It is that package's dependency and not this repo's. */
const tailwind = (root: string) => createRequire(join(root, 'node_modules/@tailwindcss/postcss/package.json'))('@tailwindcss/node') as Tailwind;

/**
 * What Tailwind compiles for one style. shared.css is what both stylesheets of the docs app start
 * with, and it is only read for its theme here. The builder sets the fonts, the shadows and the
 * letter spacing of a preset as variables on the preview, and the registry theme holds them as
 * literal values, so each is named as its own variable for these rules to follow the preset.
 * The preview keeps the names of a part, so where a part writes two, as FieldLabel writes
 * `cn-label` and `cn-field-label`, the later rule of the style file decides, as in ui.shadcn.com's
 * preview.
 */
export function styleSource(style: StyleName, root: string = ROOT): string {
  return [
    `@reference './shared.css';`,
    `@theme inline {`,
    // The builder never sets `--font-serif` on the preview (`themeStyle` of create/builder.ts).
    ...THEME_VARS.filter((name) => name !== 'font-serif').map((name) => `  --${name}: var(--${name});`),
    `}`,
    `@import '${posix.relative(DOCS_SRC, styleCssPath(style))}' layer(base);`,
    // `@reference` writes no variable of the theme, and a rule of a style computes with some, such as the radius of rhea's card.
    `@layer base { .style-${style} { ${themeScales(root)} } }`,
    '',
  ].join('\n');
}

/** The steps of the radius, the shadow and the tracking, as theme.css writes them for an app. The builder sets its own over them. */
const themeScales = (root: string): string => {
  const [, theme = ''] = /@theme inline \{([^}]*)\}/.exec(readFileSync(join(root, 'projects/registry/src/styles/theme.css'), 'utf8')) ?? [];
  return [...theme.matchAll(/--(?:radius|shadow|tracking)[\w-]*: [^;]+;/g)].map(([line]) => line).join(' ');
};

/**
 * ui.shadcn.com draws the preview in a frame, so a breakpoint of a style rule is measured against
 * the frame there. Here the preview is an element of the page, and the window is wider than it: by
 * 32px below 768px, and by 264px or more from there, where the settings panel is beside it
 * (create/frame.ts does the same for the `md:` classes of the default block). Each breakpoint the
 * style files use is written as the window widths at which the preview is that wide: the preview
 * is 640px wide from a window of 672px to 767px and again from 904px, and 768px wide from 1032px.
 */
export const FRAMED: Readonly<Record<string, string>> = {
  '(min-width:40rem)': '(min-width:672px) and (max-width:767.98px),(min-width:904px)',
  '(min-width:48rem)': '(min-width:1032px)',
};

/** A compiled stylesheet with every breakpoint measured against the preview. One that FRAMED does not hold stops the build. */
export function framed(css: string, style: string): string {
  return css.replace(/@media ([^{]+)\{/g, (whole, query: string) => {
    if (!/width/.test(query)) return whole;
    const window = FRAMED[query.trim()];
    if (window === undefined) throw new Error(`style-${style}.css has a rule under @media ${query.trim()}, and FRAMED in scripts/create-preview.ts does not say which window widths that is in the preview of the create page.`);
    return `@media ${window}{`;
  });
}

/**
 * Every menu part carries `cn-menu-translucent`, and its rule in a style file is what a translucent
 * menu draws. ui.shadcn.com's preview takes the class off each menu while the menu color is not a
 * translucent one (design-system-provider.tsx). Here the rule is written to hold only inside an
 * element that names a translucent menu color, which the preview of the create page does
 * (create-page.html), so a menu of any other page draws as its style says. `:where()` leaves the
 * weight of each selector as it was.
 */
export const TRANSLUCENT_GATE = `:where([data-menu-color$=translucent] *)`;
export const gated = (css: string): string => css.replace(new RegExp(`\\.${MENU_TRANSLUCENT_CLASS}(?![\\w-])`, 'g'), (name) => `${name}${TRANSLUCENT_GATE}`);

const header = (style: StyleName) => `/* ${styleCssPath(style)} compiled by scripts/create-preview.ts. */\n`;

/** A style compiled for the preview of the create page. */
export async function compileStyle(style: StyleName, root: string = ROOT): Promise<string> {
  const { compile, optimize } = tailwind(root);
  const compiler = await compile(styleSource(style, root), { base: join(root, DOCS_SRC), onDependency: () => undefined });
  const css = gated(optimize(compiler.build([]), { minify: true }).code);
  return `${header(style)}${framed(css, style)}\n`;
}

/**
 * The stylesheet of each style by its path under the preview folder. Each is compiled on every run,
 * which takes 50 ms a style. A file on disk is never trusted: it used to hold a hash of its inputs
 * and was kept while the hash was right, and a style file that another script wrote while a sheet
 * was compiling left a sheet with the old rules under the new hash, which no later run replaced.
 */
export async function previewStyleSheets(root: string = ROOT): Promise<Map<string, string>> {
  const files = new Map<string, string>();
  for (const style of STYLES) files.set(styleSheetPath(style), await compileStyle(style, root));
  return files;
}

export const iconSetPath = (library: DataLibrary) => `icons/${library}.ts`;

/**
 * The data of every icon the tree draws, per library, by the name shadcn gives the icon there. The
 * docs app loads the file of a library when the builder chooses it, so none is in another chunk.
 */
export function previewIconSets(root: string = ROOT): Map<string, string> {
  const map = iconMap(root);
  const files = new Map<string, string>();
  for (const library of DATA_LIBRARIES) {
    const names = [...new Set(Object.values(map.uses).flatMap((use) => Object.values(use.icons).map((icon) => icon[library])))].sort();
    const rows = names.map((name) => {
      const source = iconSource(root, library, name);
      if (!source) throw new Error(`${ICON_MAP} names ${name}, which the installed package of ${library} does not have. Run scripts/gen-icon-map.ts.`);
      return `  ${name}: ${JSON.stringify(readIconData(source))},`;
    });
    files.set(
      iconSetPath(library),
      [
        `// Every icon the preview of the create page draws in ${library}, from the installed package. Written by scripts/create-preview.ts.`,
        `import type { IconData } from '@/lib/icon';`,
        ``,
        `export const ICONS: Readonly<Record<string, IconData>> = {`,
        ...rows,
        `};`,
        ``,
      ].join('\n'),
    );
  }
  return files;
}

export async function previewFiles(root: string = ROOT): Promise<Map<string, string>> {
  return new Map([...previewSources(root), ...previewIconSets(root), ...(await previewStyleSheets(root))]);
}
