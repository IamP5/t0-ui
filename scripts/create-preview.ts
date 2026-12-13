// What the preview of the create page draws with: projects/docs/src/app/create/generated, which
// git ignores. ui.shadcn.com's create page previews an item in a frame that renders the authored
// components, with their `cn-*` names, under a stylesheet that holds every style, and puts
// `style-<name>` on the frame's body. This writes the same two things for the docs app:
//
//   ui, blocks, examples, components   The authored files of projects/registry/src, names kept, each import
//                                      of another of them pointing into this tree. The docs app's
//                                      `@/components/ui/*` is the nova tree, where the names are gone.
//   views.ts                           pages/preview/views.ts over this tree.
//   styles/style-<name>.css            projects/registry/src/styles/style-<name>.css compiled by Tailwind
//                                      into `@layer base`, as apps/v4/app/style-registry.css imports it:
//                                      every literal utility of a component still beats its style.
//
// The docs app loads one stylesheet as text when its style is chosen: create/preview-style.ts.
// scripts/gen-create-preview.ts writes the folder, and `pnpm gen` runs it.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { THEME_VARS } from '../packages/theme/src/theme/compile';
import { STYLES, STYLE_CSS_DIR, createStyleMap, styleCssPath, type StyleName } from './styles';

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

/** The authored files and views.ts, each by its path under the preview folder. */
export function previewSources(root: string = ROOT): Map<string, string> {
  const files = new Map<string, string>();
  for (const folder of COPIED) {
    for (const file of walk(join(root, REGISTRY_SRC, folder)).sort()) {
      const path = `${folder}/${file}`;
      if (!isCopied(file) || path.replace(/\.ts$/, '') in SHARED) continue;
      files.set(path, pointed(readFileSync(join(root, REGISTRY_SRC, path), 'utf8'), path));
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
const tailwindVersion = (root: string) => (JSON.parse(readFileSync(join(root, 'node_modules/tailwindcss/package.json'), 'utf8')) as { version: string }).version;

/**
 * A name whose element carries a second name on ui.shadcn.com, because shadcn's part renders
 * another of its components there and a t0 part is an attribute on the element itself. shadcn's
 * FieldLabel renders its Label, so the `<label>` has `cn-label` and `cn-field-label`, and the
 * later rule of the style file, Label's `leading-none`, decides the line: 14px, where the files
 * shadcn builds from it draw 19.25px (field.meta.json). The preview draws what that preview draws,
 * so the rule of the second name is written again for the first, after the style file.
 */
export const COMPOSED: Readonly<Record<string, string>> = { 'cn-field-label': 'cn-label' };

/**
 * What Tailwind compiles for one style. shared.css is what both stylesheets of the docs app start
 * with, and it is only read for its theme here. The builder sets the fonts, the shadows and the
 * letter spacing of a preset as variables on the preview, and the registry theme holds them as
 * literal values, so each is named as its own variable for these rules to follow the preset.
 */
export function styleSource(style: StyleName, root: string = ROOT): string {
  const rules = createStyleMap(readFileSync(join(root, styleCssPath(style)), 'utf8'));
  const composed = Object.entries(COMPOSED).flatMap(([name, second]) => {
    const tokens = rules.get(second) ?? [];
    return tokens.length === 0 ? [] : [`  .style-${style} .${name} {`, `    @apply ${tokens.join(' ')};`, `  }`];
  });
  return [
    `@reference './shared.css';`,
    `@theme inline {`,
    ...THEME_VARS.map((name) => `  --${name}: var(--${name});`),
    `}`,
    `@import '${posix.relative(DOCS_SRC, styleCssPath(style))}' layer(base);`,
    ...(composed.length === 0 ? [] : [`@layer base {`, ...composed, `}`]),
    '',
  ].join('\n');
}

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

/** What a compiled stylesheet depends on. The first line of the file holds it, so an unchanged style is not compiled again. */
function inputsOf(style: StyleName, root: string): string {
  const hash = createHash('sha256');
  hash.update(tailwindVersion(root));
  hash.update(styleSource(style, root));
  hash.update(JSON.stringify(FRAMED));
  for (const path of [styleCssPath(style), `${DOCS_SRC}/shared.css`, `${STYLE_CSS_DIR}/theme.css`, `${STYLE_CSS_DIR}/motion.css`]) hash.update(readFileSync(join(root, path)));
  return hash.digest('hex').slice(0, 16);
}

const header = (style: StyleName, inputs: string) => `/* ${styleCssPath(style)} compiled by scripts/create-preview.ts. inputs ${inputs} */\n`;

export async function compileStyle(style: StyleName, root: string = ROOT): Promise<string> {
  const { compile, optimize } = tailwind(root);
  const compiler = await compile(styleSource(style, root), { base: join(root, DOCS_SRC), onDependency: () => undefined });
  return `${header(style, inputsOf(style, root))}${framed(optimize(compiler.build([]), { minify: true }).code, style)}\n`;
}

/** The stylesheet of each style by its path under the preview folder. One on disk whose inputs did not change is read back. */
export async function previewStyleSheets(root: string = ROOT): Promise<Map<string, string>> {
  const files = new Map<string, string>();
  for (const style of STYLES) {
    const path = join(root, PREVIEW_DIR, styleSheetPath(style));
    const current = existsSync(path) ? readFileSync(path, 'utf8') : '';
    files.set(styleSheetPath(style), current.startsWith(header(style, inputsOf(style, root))) ? current : await compileStyle(style, root));
  }
  return files;
}

export async function previewFiles(root: string = ROOT): Promise<Map<string, string>> {
  return new Map([...previewSources(root), ...(await previewStyleSheets(root))]);
}
