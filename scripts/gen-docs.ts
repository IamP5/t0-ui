// Compiles the markdown under projects/docs/content into page data under
// projects/docs/src/app/docs/generated, which git ignores. Usage: tsx scripts/gen-docs.ts [--check].
//
//   content/meta.json          the sections in sidebar order, each with every planned slug in page order,
//                              and under "unlisted" the slugs of the pages that no section lists
//   content/<slug>.md          the page at /docs/<slug>
//   content/<slug>/index.md    the same page, for a slug that also has pages under it
//   content/index.md           the page at /docs, slug `index`
//
// A slug in meta.json with no file yet compiles to no page, so a new page is one new file. The tree
// still lists it, under a title made from its slug, so the sidebar shows every planned page, and the
// pages beside it link to it as previous and next. An unlisted page is in no section, so the sidebar and the
// previous and next links leave it out, and until it has a file it compiles to a page that says it is not written. A file
// whose slug is not in meta.json is an error. A page starts with YAML frontmatter: `title`, `description`, and
// optionally `links` with `doc` and `api`, and `navTitle`, the name the sidebar and the previous and next links give
// the page when it differs from its title, as upstream's `[CLI](/docs/cli)` in its meta.json names the page titled shadcn. The body is markdown plus these directives, each on a
// line of its own:
//
//   ::preview name="button" [align="start|center|end"] [direction="rtl"] [previewClass="h-[450px]"] [style="rhea|new-york-v4"] [caption="..."] [type="block" [picture="name"]] [hideCode]
//   ::source name="button" [title="..."] [maxLines="3"] [expanded]
//   :::callout [variant="info|warning"] [title="..."] [class="mt-4"] [icon="info"] [iconClass="..."]     closed by :::
//   :::code-tabs, holding :::tab value="cli" label="Command" blocks, each closed by :::
//   :::steps, holding one `### Title` or `::step Title` line before the content of each step. `### Title` is
//                              upstream's `###` in its Steps: a heading with an id, in the table of contents.
//                              `::step Title` is upstream's `<Step>`: a plain h3, as on the component pages
//   ::image src="/images/theme.png" alt="..." width="1432" height="960"
//   :::linked-cards, holding one `::linked-card href="/docs/installation" title="Installation" [icon="angular"] [description="..."]` line for each
//                              card. `icon` names a logo in CARD_ICONS of docs/prose/html.ts. `description` is a line under the title
//   ::components-list [variant="all|new"]                 a link to every page of the Components section
//
// `<registry-url>` anywhere in a page is replaced with the address the registry was built for: the
// `homepage` of projects/docs/public/r/registry.json, which `T0_REGISTRY_URL` sets in `pnpm registry:build`,
// else `http://localhost:4200`, the default of that build. So the pages show the address the build serves.
//
// A heading links to itself, and `<kbd>Ctrl</kbd>` in the markdown is drawn as the registry's Kbd part.
// `previewClass` is upstream's `previewClassName`: classes for the preview area of the frame, which win
// over its own, so `h-[450px]` fits a demo taller than the frame's 288 px. Tailwind compiles them because
// projects/docs/src/content.css names the generated tailwind/markup.html as a source. The example's host element stands between the area
// and the example's root, so upstream's `*:data-[slot=accordion]:max-w-sm` is `*:*:data-[slot=accordion]:max-w-sm` here.
// `style="rhea"` is upstream's `styleName="base-rhea"`: the frame draws the example in shadcn's rhea style, from a copy
// of the demo that scripts/create-preview.ts writes. `style="new-york-v4"` draws the demo itself under the new-york-v4 layer
// of pages/style-new-york-v4.ts, as upstream draws a demo whose source imports registry/new-york-v4. Without either the
// example is drawn in nova, the docs app's own style.
// `type="block"` is upstream's ComponentPreview of a block, which only the sidebar page uses: the frame takes the block's
// margins, shows no code, and its caption sits under it as that page's figure draws it. `picture="sidebar-demo"` names
// upstream's stored picture of the block, which that frame shows in place of the block below `md`.
// A callout's `class` is upstream's `className` on its Callout, merged over the callout's own classes and compiled the same way.
// Its `icon` is upstream's `icon`: a lucide icon by a name in CALLOUT_ICONS of docs/content/types.ts, drawn before the text,
// and `iconClass` is the `className` upstream gives that icon.
//
// A fence takes `title="..."`, `showLineNumbers` and the lines to mark, such as `{2,4-6}`, after its language.
//
// Code is highlighted here, with Shiki and its github-light and github-dark themes, so the docs app
// ships no highlighter. `::source` reads projects/registry/src/ui/<name>/<name>.ts, numbers its lines
// and starts collapsed unless it has `expanded`. A fence that holds one `npm` or `npx` command also
// carries the command of each package manager.
import { ensureTrees } from './style-trees';
import { UI_DIR } from '../verification/ui-dir';
import { type Dirent, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked, type Token, type Tokens } from 'marked';
import { parse as parseYaml } from 'yaml';

import {
  CALLOUT_ICONS,
  PACKAGE_MANAGERS,
  type CodeNode,
  type CodeTab,
  type DocHeading,
  type DocLink,
  type DocNode,
  type DocPage,
  type DocSection,
  type LinkedCard,
  type PackageManager,
  type PreviewNode,
  type Step,
  type TocItem,
} from '../projects/docs/src/app/docs/content/types';
import { DEFAULT_REGISTRY_URL } from './registry-url';
import { CARD_ICONS, KBD_OPEN, escapeHtml, headingAnchor, imageHtml } from '../projects/docs/src/app/docs/prose/html';

export const CONTENT_DIR = 'projects/docs/content';
export const META_FILE = `${CONTENT_DIR}/meta.json`;
export const GENERATED_DIR = 'projects/docs/src/app/docs/generated';
/** The components as the registry ships them, which `::source` quotes. */
export const REGISTRY_UI_DIR = UI_DIR;

export interface DocFile {
  /** Path from the content folder, with forward slashes, such as `installation/index.md`. */
  readonly path: string;
  readonly text: string;
}

export interface DocsMeta {
  readonly sections: readonly { readonly id: string; readonly title: string; readonly pages: readonly string[] }[];
  /** The pages that no section lists, such as one that only the header links to. */
  readonly unlisted: readonly string[];
}

/** What compiling the code of a page needs beyond its markdown. */
export interface CodeEnv {
  /** The lines of `code` as HTML, one string for each. Throws on a language it does not know. */
  readonly highlight: (code: string, lang: string) => string[];
  /** The source file of a registry item, by the name of the item. */
  readonly source: (name: string) => { readonly path: string; readonly text: string } | undefined;
  /** The address the registry was built for, with no trailing slash. It replaces `<registry-url>` in every page. */
  readonly registryUrl: string;
}

export const REGISTRY_URL_TOKEN = '<registry-url>';
const SERVED_REGISTRY = 'projects/docs/public/r/registry.json';

/** The `homepage` of the registry the docs app serves, else the default of `pnpm registry:build`. */
export function servedRegistryUrl(root: string): string {
  const file = join(root, SERVED_REGISTRY);
  if (!existsSync(file)) return DEFAULT_REGISTRY_URL;
  const homepage: unknown = JSON.parse(readFileSync(file, 'utf8')).homepage;
  if (typeof homepage !== 'string' || !/^https?:\/\/[^/]+$/.test(homepage)) throw new Error(`${SERVED_REGISTRY} has no homepage that is an origin: ${String(homepage)}`);
  return homepage;
}

export interface Docs {
  /** The pages that have a file, in the order of meta.json. */
  readonly pages: readonly DocPage[];
  /** Every section with every slug meta.json plans, written or not. */
  readonly tree: readonly DocSection[];
}

const SEGMENT = '[a-z0-9]+(?:-[a-z0-9]+)*';
const SLUG = new RegExp(`^${SEGMENT}(?:/${SEGMENT})*$`);

const fail = (path: string, message: string, line?: number): never => {
  throw new Error(`${CONTENT_DIR}/${path}${line === undefined ? '' : `:${line}`}: ${message}`);
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

export const docUrl = (slug: string) => (slug === 'index' ? '/docs' : `/docs/${slug}`);

/** `installation/index.md` and `installation.md` are both the slug `installation`. */
export function slugOfFile(path: string): string {
  const slug = path.replace(/\.md$/, '').replace(/(^|\/)index$/, '') || 'index';
  if (!SLUG.test(slug) || (slug !== 'index' && slug.split('/').includes('index'))) {
    fail(path, 'a page path is lower-case words joined by hyphens, such as components/button-group.md.');
  }
  return slug;
}

const PLANNED_TITLES: Readonly<Record<string, string>> = {
  index: 'Introduction',
  cli: 'CLI',
  rtl: 'RTL',
  faq: 'FAQ',
  'input-otp': 'Input OTP',
  'components-json': 'components.json',
  'registry-json': 'registry.json',
  'registry-item-json': 'registry-item.json',
};

/** The title of a planned page until its file gives one: the last segment of the slug in title case. */
export function plannedTitle(slug: string): string {
  const name = slug.split('/').at(-1)!;
  return PLANNED_TITLES[name] ?? name.replace(/(^|-)([a-z0-9])/g, (_, dash: string, letter: string) => (dash ? ' ' : '') + letter.toUpperCase());
}

export function parseMeta(text: string): DocsMeta {
  const bad = (message: string): never => fail('meta.json', message);
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (error) {
    bad(`not valid JSON: ${(error as Error).message}`);
  }
  if (!isRecord(data) || !Array.isArray(data['sections'])) bad('expected { "sections": [{ "id", "title", "pages" }], "unlisted": [] }.');
  const ids = new Set<string>();
  const slugs = new Set<string>();
  const slugOf = (slug: unknown, where: string): string => {
    if (typeof slug !== 'string' || !SLUG.test(slug)) return bad(`${where} lists ${JSON.stringify(slug)}, which is not a slug such as components/button.`);
    if (slugs.has(slug)) bad(`the slug "${slug}" is listed twice.`);
    slugs.add(slug);
    return slug;
  };
  const sections = ((data as Record<string, unknown>)['sections'] as unknown[]).map((section) => {
    if (!isRecord(section)) return bad('a section is an object with "id", "title" and "pages".');
    const { id, title, pages } = section;
    if (typeof id !== 'string' || !new RegExp(`^${SEGMENT}$`).test(id)) return bad(`a section needs an "id" of lower-case words joined by hyphens, got ${JSON.stringify(id)}.`);
    if (ids.has(id)) bad(`the section id "${id}" is used twice.`);
    ids.add(id);
    if (typeof title !== 'string' || !title) return bad(`the section "${id}" needs a "title".`);
    if (!Array.isArray(pages)) return bad(`the section "${id}" needs "pages", a list of slugs.`);
    return { id, title, pages: pages.map((slug) => slugOf(slug, `the section "${id}"`)) };
  });
  const unlisted = (data as Record<string, unknown>)['unlisted'] ?? [];
  if (!Array.isArray(unlisted)) return bad('"unlisted" is a list of slugs.');
  return { sections, unlisted: unlisted.map((slug) => slugOf(slug, '"unlisted"')) };
}

interface Frontmatter {
  readonly title: string;
  /** The title of the page where another page or the sidebar links to it. */
  readonly navTitle: string;
  readonly description: string;
  readonly links: DocPage['links'];
  readonly body: string;
  /** The line of the file that the body starts on. */
  readonly bodyLine: number;
}

function parseFrontmatter(file: DocFile): Frontmatter {
  const text = file.text.replace(/\r\n/g, '\n');
  const match = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(text);
  if (!match) return fail(file.path, 'expected the file to start with frontmatter between two --- lines.');
  let data: unknown;
  try {
    data = parseYaml(match[1]);
  } catch (error) {
    fail(file.path, `the frontmatter is not valid YAML: ${(error as Error).message.split('\n')[0]}`);
  }
  if (!isRecord(data)) return fail(file.path, 'the frontmatter needs a title and a description.');
  const textOf = (owner: Record<string, unknown>, key: string, name = key): string => {
    const value = owner[key];
    if (typeof value !== 'string' || !value.trim()) return fail(file.path, `the frontmatter needs "${name}" as text, got ${JSON.stringify(value)}.`);
    return value.trim();
  };
  const unknown = (owner: Record<string, unknown>, allowed: readonly string[], where: string) => {
    const key = Object.keys(owner).find((name) => !allowed.includes(name));
    if (key) fail(file.path, `unknown key "${key}" in ${where}. The keys are ${allowed.join(', ')}.`);
  };
  const rest = text.slice(match[0].length);
  unknown(data, ['title', 'description', 'links', 'navTitle'], 'the frontmatter');
  const links = data['links'] ?? {};
  if (!isRecord(links)) return fail(file.path, 'the frontmatter "links" is a mapping with "doc" and "api".');
  unknown(links, ['doc', 'api'], 'the frontmatter "links"');
  const title = textOf(data, 'title');
  return {
    title,
    navTitle: 'navTitle' in data ? textOf(data, 'navTitle') : title,
    description: textOf(data, 'description'),
    links: {
      doc: 'doc' in links ? textOf(links, 'doc', 'links.doc') : null,
      api: 'api' in links ? textOf(links, 'api', 'links.api') : null,
    },
    body: rest.trim(),
    bodyLine: text.slice(0, text.length - rest.trimStart().length).split('\n').length,
  };
}

// The directive layer. It runs before marked, and a fence hides its lines from it.

type Block =
  | { readonly kind: 'markdown'; readonly text: string }
  | { readonly kind: 'leaf'; readonly name: string; readonly rest: string; readonly line: number; readonly heading?: true }
  | { readonly kind: 'container'; readonly name: string; readonly rest: string; readonly line: number; readonly children: Block[] };

function parseBlocks(path: string, body: string, firstLine: number): Block[] {
  const root: Block[] = [];
  const open: { readonly name: string; readonly line: number; readonly children: Block[] }[] = [{ name: '', line: 0, children: root }];
  let markdown: string[] = [];
  let fence: { readonly char: string; readonly length: number } | undefined;
  const flush = () => {
    if (markdown.some((line) => line.trim())) open.at(-1)!.children.push({ kind: 'markdown', text: markdown.join('\n') });
    markdown = [];
  };
  body.split('\n').forEach((text, index) => {
    const line = firstLine + index;
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(text);
    if (fence) {
      if (marker && marker[1][0] === fence.char && marker[1].length >= fence.length && !marker[2].trim()) fence = undefined;
      markdown.push(text);
      return;
    }
    if (marker) {
      fence = { char: marker[1][0], length: marker[1].length };
      markdown.push(text);
      return;
    }
    const directive = /^(:::?)([a-z][a-z-]*)(?:[ \t]+(.*?))?[ \t]*$/.exec(text);
    const stepHeading = open.at(-1)!.name === 'steps' ? /^###[ \t]+(.+?)[ \t]*$/.exec(text) : null;
    if (stepHeading) {
      flush();
      open.at(-1)!.children.push({ kind: 'leaf', name: 'step', rest: stepHeading[1], line, heading: true });
    } else if (directive) {
      flush();
      const [, colons, name, rest = ''] = directive;
      if (colons === '::') {
        open.at(-1)!.children.push({ kind: 'leaf', name, rest, line });
      } else {
        const children: Block[] = [];
        open.at(-1)!.children.push({ kind: 'container', name, rest, line, children });
        open.push({ name, line, children });
      }
    } else if (/^:::[ \t]*$/.test(text)) {
      flush();
      if (open.length === 1) fail(path, 'this ::: closes nothing.', line);
      open.pop();
    } else {
      markdown.push(text);
    }
  });
  flush();
  if (open.length > 1) fail(path, 'this block is never closed. Close it with a line of :::.', open.at(-1)!.line);
  return root;
}

type Attributes = ReadonlyMap<string, string | true>;

function parseAttributes(path: string, line: number | undefined, what: string, text: string, strings: readonly string[], flags: readonly string[]): Attributes {
  const found = new Map<string, string | true>();
  const pattern = /\s*([A-Za-z][\w-]*)(?:="([^"]*)")?/y;
  let end = 0;
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    const [, key, value] = match;
    end = pattern.lastIndex;
    if (strings.includes(key) ? value === undefined : !flags.includes(key) || value !== undefined) {
      const known = [...strings.map((name) => `${name}="..."`), ...flags].join(', ') || 'none';
      fail(path, `${what} does not take ${JSON.stringify(match[0].trim())}. Its attributes: ${known}.`, line);
    }
    found.set(key, value ?? true);
  }
  if (text.slice(end).trim()) fail(path, `cannot read ${JSON.stringify(text.slice(end).trim())} on ${what}. Write attributes as name="value".`, line);
  return found;
}

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .trim()
    .replace(/\s+/g, '-') || 'section';

const plainText = (tokens: readonly Token[]): string =>
  tokens.map((token) => ('tokens' in token && token.tokens ? plainText(token.tokens) : token.type === 'html' ? '' : 'text' in token ? String(token.text) : '')).join('');

function tableOfContents(headings: readonly DocHeading[]): TocItem[] {
  const root: TocItem[] = [];
  const open: { readonly depth: number; readonly items: TocItem[] }[] = [{ depth: 1, items: root }];
  for (const { id, depth, text } of headings) {
    while (open.at(-1)!.depth >= depth) open.pop();
    const items: TocItem[] = [];
    open.at(-1)!.items.push({ id, text, items });
    open.push({ depth, items });
  }
  return root;
}

const nonEmpty = <T>(items: T[], path: string, line: number, message: string): [T, ...T[]] => (items.length ? (items as [T, ...T[]]) : fail(path, message, line));

const GRAMMARS = ['angular-html', 'angular-ts', 'bash', 'css', 'diff', 'html', 'javascript', 'json', 'jsx', 'markdown', 'tsx', 'typescript', 'yaml'] as const;
const PLAIN_LANGUAGES: readonly string[] = ['text', 'plaintext', 'txt'];

/** Loads Shiki once. The function it resolves to is synchronous, and the same code always gives the same HTML. */
export async function createHighlight(): Promise<CodeEnv['highlight']> {
  const { createHighlighter } = await import('shiki');
  const shiki = await createHighlighter({ themes: ['github-light', 'github-dark'], langs: [...GRAMMARS] });
  const known = shiki.getLoadedLanguages();
  return (code, lang) => {
    if (PLAIN_LANGUAGES.includes(lang)) return code.split('\n').map(escapeHtml);
    if (!known.includes(lang)) {
      throw new Error(`no highlighter is loaded for the language "${lang}". Use text, or one of ${[...known].sort().join(', ')}.`);
    }
    const { tokens } = shiki.codeToTokens(code, { lang: lang as (typeof GRAMMARS)[number], themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: false });
    return tokens.map((line) =>
      line
        .map(({ content, htmlStyle }) => {
          const style = Object.entries(htmlStyle ?? {})
            .map(([property, value]) => `${property}:${value}`)
            .join(';');
          return style && content.trim() ? `<span style="${escapeHtml(style)}">${escapeHtml(content)}</span>` : escapeHtml(content);
        })
        .join(''),
    );
  };
}

/** The file of a registry item under the repo at `root`: `button` is projects/registry/src/ui/button/button.ts. */
export function registrySource(root: string): CodeEnv['source'] {
  return (name) => {
    const path = `${REGISTRY_UI_DIR}/${name}/${name}.ts`;
    return SLUG.test(name) && !name.includes('/') && existsSync(join(root, path)) ? { path, text: readFileSync(join(root, path), 'utf8') } : undefined;
  };
}

// Upstream's lib/highlight-code.ts: the first matching prefix decides, so `npx create-` comes before `npx`.
const COMMAND_PREFIXES: readonly (readonly [npm: string, others: Readonly<Record<Exclude<PackageManager, 'npm'>, string>>])[] = [
  ['npm install', { pnpm: 'pnpm add', yarn: 'yarn add', bun: 'bun add' }],
  ['npx create-', { pnpm: 'pnpm create ', yarn: 'yarn create ', bun: 'bunx --bun create-' }],
  ['npm create', { pnpm: 'pnpm create', yarn: 'yarn create', bun: 'bun create' }],
  ['npx', { pnpm: 'pnpm dlx', yarn: 'yarn dlx', bun: 'bunx --bun' }],
  ['npm run', { pnpm: 'pnpm', yarn: 'yarn', bun: 'bun' }],
];

/** The command of each package manager for a one-line `npm` or `npx` command, and null for any other code. */
export function packageCommands(code: string): CodeNode['commands'] {
  const match = code.includes('\n') ? undefined : COMMAND_PREFIXES.find(([npm]) => code.startsWith(npm));
  if (!match) return null;
  const [npm, others] = match;
  const rest = code.slice(npm.length);
  const commands: Record<PackageManager, string> = { pnpm: others.pnpm + rest, npm: code, yarn: others.yarn + rest, bun: others.bun + rest };
  return Object.fromEntries(PACKAGE_MANAGERS.map((manager) => [manager, commands[manager]])) as CodeNode['commands'];
}

/** `{2,4-6}` is the lines 2, 4, 5 and 6. Returns undefined for anything else. */
function parseLineRanges(text: string): number[] | undefined {
  const lines = new Set<number>();
  for (const part of text.split(',')) {
    const range = /^\s*([1-9]\d*)(?:\s*-\s*([1-9]\d*))?\s*$/.exec(part);
    if (!range) return undefined;
    const from = Number(range[1]);
    const to = Number(range[2] ?? range[1]);
    if (to < from) return undefined;
    for (let line = from; line <= to; line++) lines.add(line);
  }
  return [...lines].sort((a, b) => a - b);
}

const countBlocks = (blocks: readonly Block[], name: string): number =>
  blocks.reduce((count, block) => count + (block.kind === 'container' ? Number(block.name === name) + countBlocks(block.children, name) : 0), 0);

function compileBody(path: string, url: string, body: string, firstLine: number, env: CodeEnv): { nodes: DocNode[]; headings: DocHeading[] } {
  const blocks = parseBlocks(path, body, firstLine);
  const tabBlocks = countBlocks(blocks, 'code-tabs');
  let codeBlocks = 0;
  let previews = 0;
  let tabBlocksSeen = 0;
  const headings: DocHeading[] = [];
  const ids = new Set<string>();
  /** Records a heading in page order and returns its id, unique in the page. */
  const addHeading = (depth: number, tokens: readonly Token[]): string => {
    const text = plainText(tokens);
    const base = slugify(text);
    let id = base;
    for (let n = 1; ids.has(id); n++) id = `${base}-${n}`;
    ids.add(id);
    headings.push({ id, depth: depth as DocHeading['depth'], text });
    return id;
  };
  const markdown = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const id = addHeading(depth, tokens);
        return `<h${depth} id="${id}">${headingAnchor(`${url}#${id}`, this.parser.parseInline(tokens))}</h${depth}>\n`;
      },
      html({ text }) {
        return text.replaceAll('<kbd>', KBD_OPEN);
      },
    },
  });

  const fromMarkdown = (text: string): DocNode[] => {
    const tokens = markdown.lexer(text);
    markdown.walkTokens(tokens, (token) => {
      if (token.type === 'heading' && token.depth === 1) fail(path, `the title comes from the frontmatter, so "# ${token.text}" must be a ## heading or deeper.`);
    });
    const nodes: DocNode[] = [];
    let prose: Token[] = [];
    const flush = () => {
      const html = markdown.parser(prose).trim();
      if (html) nodes.push({ type: 'html', html });
      prose = [];
    };
    for (const token of tokens) {
      if (token.type === 'code') {
        flush();
        const { lang = '', text: code } = token as Tokens.Code;
        const [name = ''] = lang.split(/\s/);
        const what = `the fence \`\`\`${lang}`;
        const marked = /\{([^}]*)\}/.exec(lang.slice(name.length));
        const highlight = marked ? parseLineRanges(marked[1]) : [];
        if (!highlight) fail(path, `${what} marks lines with numbers and ranges, such as {2,4-6}, got ${marked![0]}.`);
        const given = parseAttributes(path, undefined, what, lang.slice(name.length).replace(marked?.[0] ?? '', ' '), ['title'], ['showLineNumbers']);
        nodes.push(
          codeNode(what, undefined, name || 'text', name || 'text', code, {
            title: (given.get('title') as string | undefined) ?? null,
            lineNumbers: given.has('showLineNumbers'),
            highlight: highlight!,
            collapsed: false,
            maxLines: null,
          }),
        );
      } else if (token.type === 'table') {
        flush();
        const { header, rows } = token as Tokens.Table;
        nodes.push({
          type: 'table',
          columns: header.map((cell) => ({ html: markdown.Parser.parseInline(cell.tokens, markdown.defaults), align: cell.align })),
          rows: rows.map((row) => row.map((cell) => markdown.Parser.parseInline(cell.tokens, markdown.defaults))),
        });
      } else {
        prose.push(token);
      }
    }
    flush();
    return nodes;
  };

  // `lang` is what the page shows and `grammar` is what colors the code: a registry file is `ts` with Angular templates in it.
  const codeNode = (
    what: string,
    line: number | undefined,
    lang: string,
    grammar: string,
    source: string,
    options: Pick<CodeNode, 'title' | 'lineNumbers' | 'highlight' | 'collapsed' | 'maxLines'>,
  ): CodeNode => {
    const text = source.replace(/\r\n/g, '\n').replace(/\n+$/, '');
    let lines: string[];
    try {
      lines = env.highlight(text, grammar);
    } catch (error) {
      return fail(path, `${what}: ${(error as Error).message}`, line);
    }
    const beyond = options.highlight.find((marked) => marked > lines.length);
    if (beyond) fail(path, `${what} marks line ${beyond}, and the code has ${lines.length} lines.`, line);
    const ordinal = `code ${++codeBlocks}`;
    return {
      type: 'code',
      code: { lang, text, lines },
      ...options,
      commands: packageCommands(text),
      // Every block gets a number, because one title can hold the words of another, and then neither names one block.
      label: options.title ? `${ordinal}, ${options.title}` : ordinal,
    };
  };

  const required = (given: Attributes, key: string, what: string, line: number): string => {
    const value = given.get(key);
    return typeof value === 'string' && value ? value : fail(path, `${what} needs ${key}="...".`, line);
  };

  const oneOf = <T extends string>(given: Attributes, key: string, values: readonly [T, ...T[]], what: string, line: number): T => {
    const value = given.get(key) ?? values[0];
    return values.includes(value as T) ? (value as T) : fail(path, `${what} takes ${key}="${values.join('" or "')}", got "${value}".`, line);
  };

  const fromBlocks = (blocks: readonly Block[]): DocNode[] => blocks.flatMap(fromBlock);

  const fromBlock = (block: Block): DocNode[] => {
    if (block.kind === 'markdown') return fromMarkdown(block.text);
    const { name, rest, line } = block;
    const what = `${block.kind === 'leaf' ? '::' : ':::'}${name}`;
    const attributes = (strings: readonly string[], flags: readonly string[] = []) => parseAttributes(path, line, what, rest, strings, flags);
    if (block.kind === 'leaf') {
      if (name === 'preview') {
        const given = attributes(['name', 'align', 'direction', 'previewClass', 'style', 'caption', 'type', 'picture'], ['hideCode']);
        const align: PreviewNode['align'] = oneOf(given, 'align', ['center', 'start', 'end'], what, line);
        const block = oneOf(given, 'type', ['component', 'block'], what, line) === 'block';
        const direction: PreviewNode['direction'] = oneOf(given, 'direction', ['ltr', 'rtl'], what, line);
        const previewClass = given.has('previewClass') ? required(given, 'previewClass', what, line) : null;
        const caption = given.has('caption') ? required(given, 'caption', what, line) : null;
        const style = oneOf(given, 'style', ['nova', 'rhea', 'new-york-v4'], what, line);
        const picture = given.has('picture') ? required(given, 'picture', what, line) : null;
        if (picture !== null && !block) fail(path, `${what} takes picture only with type="block".`, line);
        // The example's name is a poor label: a demo of the button often holds a button named "Button".
        // A block shows no code, as upstream's block preview has none.
        return [{ type: 'preview', name: required(given, 'name', what, line), align, hideCode: block || given.has('hideCode'), direction, previewClass, ...(style === 'nova' ? {} : { style }), caption, block, ...(picture === null ? {} : { picture }), label: `preview ${++previews}` }];
      }
      if (name === 'source') {
        const given = attributes(['name', 'title', 'maxLines'], ['expanded']);
        const name = required(given, 'name', what, line);
        const file = env.source(name) ?? fail(path, `${what} names "${name}", and ${REGISTRY_UI_DIR}/${name}/${name}.ts does not exist.`, line);
        const maxLines = given.get('maxLines') as string | undefined;
        if (maxLines !== undefined && !/^[1-9]\d*$/.test(maxLines)) fail(path, `${what} takes maxLines as a whole number above 0, got "${maxLines}".`, line);
        return [
          codeNode(what, line, 'ts', 'angular-ts', file.text, {
            title: (given.get('title') as string | undefined) ?? null,
            lineNumbers: true,
            highlight: [],
            collapsed: !given.has('expanded'),
            maxLines: maxLines === undefined ? null : Number(maxLines),
          }),
        ];
      }
      if (name === 'image') {
        const given = attributes(['src', 'alt', 'width', 'height']);
        const size = (key: 'width' | 'height'): number => {
          const value = required(given, key, what, line);
          return /^[1-9]\d*$/.test(value) ? Number(value) : fail(path, `${what} takes ${key} as a whole number of pixels above 0, got "${value}".`, line);
        };
        const image = { src: required(given, 'src', what, line), alt: required(given, 'alt', what, line), width: size('width'), height: size('height') };
        return [{ type: 'html', html: imageHtml(image) }];
      }
      if (name === 'components-list') return [{ type: 'components-list', variant: oneOf(attributes(['variant']), 'variant', ['all', 'new'], what, line) }];
      if (name === 'step') return fail(path, '::step belongs inside :::steps.', line);
      if (name === 'linked-card') return fail(path, '::linked-card belongs inside :::linked-cards.', line);
      return fail(path, `unknown directive ${what}. The one-line directives are ::preview, ::source, ::image, ::components-list, ::step and ::linked-card.`, line);
    }
    if (name === 'callout') {
      const given = attributes(['variant', 'title', 'class', 'icon', 'iconClass']);
      const variant = oneOf(given, 'variant', ['default', 'info', 'warning'], what, line);
      const className = given.has('class') ? required(given, 'class', what, line) : null;
      if (given.has('iconClass') && !given.has('icon')) fail(path, `${what} has iconClass="..." but no icon="...".`, line);
      const icon = given.has('icon')
        ? { name: oneOf(given, 'icon', CALLOUT_ICONS, what, line), className: given.has('iconClass') ? required(given, 'iconClass', what, line) : null }
        : null;
      return [{ type: 'callout', variant, title: (given.get('title') as string | undefined) ?? null, className, icon, nodes: fromBlocks(block.children) }];
    }
    if (name === 'code-tabs') {
      attributes([]);
      const values = new Set<string>();
      const tabs = block.children.map((child): CodeTab => {
        if (child.kind !== 'container' || child.name !== 'tab') {
          return fail(path, ':::code-tabs holds only :::tab blocks.', child.kind === 'markdown' ? line : child.line);
        }
        const given = parseAttributes(path, child.line, ':::tab', child.rest, ['value', 'label'], []);
        const value = required(given, 'value', ':::tab', child.line);
        if (values.has(value)) fail(path, `two tabs have value="${value}".`, child.line);
        values.add(value);
        return { value, label: required(given, 'label', ':::tab', child.line), nodes: fromBlocks(child.children) };
      });
      const names = tabs.map((tab) => tab.label).join(' or ');
      const ordinal = ++tabBlocksSeen;
      return [
        {
          type: 'code-tabs',
          tabs: nonEmpty(tabs, path, line, ':::code-tabs needs at least one :::tab.'),
          // On a page with several, every one gets a number, so the name of none holds the words of another.
          label: tabBlocks > 1 ? `${names}, tabs ${ordinal}` : names,
        },
      ];
    }
    if (name === 'steps') {
      attributes([]);
      const steps: { title: string; heading: boolean; blocks: Block[] }[] = [];
      for (const child of block.children) {
        if (child.kind === 'leaf' && child.name === 'step') {
          if (!child.rest) fail(path, '::step needs a title after it.', child.line);
          steps.push({ title: child.rest, heading: child.heading === true, blocks: [] });
        } else if (steps.length) {
          steps.at(-1)!.blocks.push(child);
        } else {
          fail(path, ':::steps starts with a ### Title or ::step Title line.', line);
        }
      }
      // Each title is read before the content of its step, so the headings stay in page order.
      const compiled = steps.map(({ title, heading, blocks }): Step => {
        const html = markdown.parseInline(title) as string;
        const id = heading ? addHeading(3, (markdown.lexer(`### ${title}`)[0] as Tokens.Heading).tokens) : null;
        return { title: id ? headingAnchor(`${url}#${id}`, html) : html, id, nodes: fromBlocks(blocks) };
      });
      return [{ type: 'steps', steps: nonEmpty(compiled, path, line, ':::steps needs at least one ::step.') }];
    }
    if (name === 'linked-cards') {
      attributes([]);
      const cards = block.children.map((child): LinkedCard => {
        if (child.kind !== 'leaf' || child.name !== 'linked-card') {
          return fail(path, ':::linked-cards holds only ::linked-card lines.', child.kind === 'markdown' ? line : child.line);
        }
        const given = parseAttributes(path, child.line, '::linked-card', child.rest, ['href', 'title', 'icon', 'description'], []);
        const icon = given.has('icon') ? required(given, 'icon', '::linked-card', child.line) : null;
        if (icon !== null && !Object.hasOwn(CARD_ICONS, icon)) fail(path, `::linked-card has no icon "${icon}". The icons: ${Object.keys(CARD_ICONS).join(', ')}.`, child.line);
        return {
          href: required(given, 'href', '::linked-card', child.line),
          title: required(given, 'title', '::linked-card', child.line),
          icon: icon === null ? null : CARD_ICONS[icon]!,
          ...(given.has('description') ? { description: required(given, 'description', '::linked-card', child.line) } : {}),
        };
      });
      return [{ type: 'linked-cards', cards: nonEmpty(cards, path, line, ':::linked-cards needs at least one ::linked-card.') }];
    }
    if (name === 'tab') return fail(path, ':::tab belongs inside :::code-tabs.', line);
    return fail(path, `unknown block ${what}. The blocks are :::callout, :::code-tabs, :::steps and :::linked-cards.`, line);
  };

  return { nodes: fromBlocks(blocks), headings };
}

/** The page of an unlisted slug with no file. No sidebar link stands for it, so the page itself says that it is not written. */
function unwritten(slug: string) {
  const title = plannedTitle(slug);
  const description = 'This page is not written yet.';
  return {
    link: { slug, url: docUrl(slug), title } satisfies DocLink,
    navLink: { slug, url: docUrl(slug), title } satisfies DocLink,
    description,
    links: { doc: null, api: null },
    nodes: [{ type: 'html', html: '<p>The page is planned. Its content has not been written.</p>' }] satisfies DocNode[],
    headings: [] satisfies DocHeading[],
    markdown: `# ${title}\n\n${description}\n`,
  };
}

/** Compiles every file whose slug meta.json names, and links each listed page to its neighbours. */
export function buildDocs(meta: DocsMeta, files: readonly DocFile[], env: CodeEnv): Docs {
  const listed = meta.sections.flatMap((section) => section.pages);
  const planned = new Set([...listed, ...meta.unlisted]);
  const bySlug = new Map<string, DocFile>();
  for (const file of [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))) {
    const slug = slugOfFile(file.path);
    if (!planned.has(slug)) fail(file.path, `the slug "${slug}" is not in ${META_FILE}. Add it to a section there.`);
    if (bySlug.has(slug)) fail(file.path, `${CONTENT_DIR}/${bySlug.get(slug)!.path} is already the page "${slug}".`);
    bySlug.set(slug, file);
  }

  const compiled = [...planned].flatMap((slug) => {
    const file = bySlug.get(slug);
    if (!file) return meta.unlisted.includes(slug) ? [unwritten(slug)] : [];
    const { title, navTitle, description, links, body, bodyLine } = parseFrontmatter({ ...file, text: file.text.replaceAll(REGISTRY_URL_TOKEN, env.registryUrl) });
    const link: DocLink = { slug, url: docUrl(slug), title };
    const { nodes, headings } = compileBody(file.path, link.url, body, bodyLine, env);
    return [{ link, navLink: { ...link, title: navTitle }, description, links, nodes, headings, markdown: `# ${title}\n\n${description}\n${body ? `\n${body}\n` : ''}` }];
  });

  const links = new Map(compiled.map(({ navLink }) => [navLink.slug, navLink]));
  const linkOf = (slug: string): DocLink => links.get(slug) ?? { slug, url: docUrl(slug), title: plannedTitle(slug) };
  const neighbour = (slug: string, step: number): DocLink | null => {
    const at = listed.indexOf(slug);
    const other = at < 0 ? undefined : listed[at + step];
    return other === undefined ? null : linkOf(other);
  };
  const pages = compiled.map(
    ({ link, description, links: pageLinks, nodes, headings, markdown }): DocPage => ({
      ...link,
      description,
      links: pageLinks,
      nodes,
      headings,
      toc: tableOfContents(headings),
      previous: neighbour(link.slug, -1),
      next: neighbour(link.slug, 1),
      markdown,
    }),
  );
  const tree = meta.sections.map(({ id, title, pages: slugs }): DocSection => ({ id, title, pages: slugs.map(linkOf) }));
  return { pages, tree };
}

const HEADER = '// Generated by scripts/gen-docs.ts from projects/docs/content. Do not edit. Git ignores it.';

/**
 * The file of the generated folder that projects/docs/src/content.css names as a Tailwind source, in place of the markdown.
 * Tailwind makes a rule for every class-like word it reads, so reading the markdown put a rule in the initial stylesheet
 * for each class a page only writes about or shows in a code sample. The file has a folder of its own: naming a file
 * makes Tailwind read every file of its folder, so beside the page modules it would bring their text back.
 */
export const MARKUP_FILE = 'tailwind/markup.html';

const TAG = /<[a-zA-Z][^\s>]*(?:\s+[^\s=>]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*\s*\/?>/g;
const STYLED = /\s(?:class\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)|style\s*=\s*(?:"[^"]*var\(--[^"]*"|'[^']*var\(--[^']*'))/gi;
const ENTITIES: Readonly<Record<string, string>> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
const ENTITY = /&(?:amp|lt|gt|quot|#39);/g;
/** The fields that hold a page as its author wrote it. The app shows them as text and copies them, and draws no element from them. */
const AS_WRITTEN: ReadonlySet<string> = new Set(['markdown', 'text']);
/** The fields that hold classes a directive passes, which the app writes on an element. */
const CLASS_FIELDS: ReadonlySet<string> = new Set(['previewClass', 'className']);

/**
 * What Tailwind has to read of the compiled pages: the `class` of every element they draw, and each `style` that reads a
 * variable, since Tailwind writes a theme variable only where it reads its name. Each is one tag that holds that attribute
 * as the browser reads it, so `&amp;` in it is `&`. Code is escaped by then, so a tag in a code sample is text and is not here.
 */
export function drawnMarkup(pages: readonly DocPage[]): string[] {
  const tags = new Set<string>();
  const visit = (value: unknown, key: string): void => {
    if (typeof value === 'string') {
      if (CLASS_FIELDS.has(key)) tags.add(`<i class="${value}">`);
      else if (!AS_WRITTEN.has(key)) for (const tag of value.match(TAG) ?? []) for (const [attribute] of tag.matchAll(STYLED)) tags.add(`<i${attribute.replace(ENTITY, (entity) => ENTITIES[entity]!)}>`);
    } else if (Array.isArray(value)) {
      for (const item of value) visit(item, key);
    } else if (value !== null && typeof value === 'object') {
      for (const [name, item] of Object.entries(value)) visit(item, name);
    }
  };
  visit(pages, '');
  return [...tags].sort();
}

const pageModule = (slug: string) => `pages/${slug.replaceAll('/', '.')}`;

/** The files of the generated folder, by path from it. Each page is its own module, so each is its own chunk. */
export function renderDocs({ pages, tree }: Docs): Map<string, string> {
  const files = new Map<string, string>();
  for (const page of pages) {
    files.set(
      `${pageModule(page.slug)}.ts`,
      `${HEADER}\nimport type { DocPage } from '../../content/types';\n\nexport const page: DocPage = ${JSON.stringify(page, null, 2)};\n`,
    );
  }
  const loaders = pages.map(({ slug }) => `  '${slug}': () => import('./${pageModule(slug)}').then((m) => m.page),`);
  files.set(
    'index.ts',
    `${HEADER}
import type { DocPage, DocSection } from '../content/types';

/** The sidebar: every section with every planned page in order. A page with no file yet has a title made from its slug. */
export const docsTree: readonly DocSection[] = ${JSON.stringify(tree, null, 2)};

/** One dynamic import for each page, by slug. */
export const docPages: Readonly<Record<string, () => Promise<DocPage>>> = {
${loaders.join('\n')}
};
`,
  );
  files.set(MARKUP_FILE, `<!-- ${HEADER.slice(3)} -->\n${drawnMarkup(pages).join('\n')}\n`);
  return files;
}

/** The markdown files under the content folder of the repo at `root`. */
export function docFiles(root: string): DocFile[] {
  const dir = join(root, CONTENT_DIR);
  if (!existsSync(dir)) return [];
  return (readdirSync(dir, { recursive: true }) as string[])
    .map((path) => path.split('\\').join('/'))
    .filter((path) => path.endsWith('.md'))
    .sort()
    .map((path) => ({ path, text: readFileSync(join(dir, path), 'utf8') }));
}

export function readMeta(root: string): DocsMeta {
  return parseMeta(readFileSync(join(root, META_FILE), 'utf8'));
}

/** The folder under the generated one that scripts/gen-examples.ts fills with the highlighted source of each demo. */
export const EXAMPLE_SOURCES_DIR = `${GENERATED_DIR}/examples`;

/**
 * Makes `dir` hold exactly `files`. Returns the paths that differed, and writes nothing under `check`.
 * A path that `foreign` accepts belongs to another generator and stays as it is.
 */
export function syncFolder(dir: string, files: ReadonlyMap<string, string>, check = false, foreign: (path: string) => boolean = () => false): string[] {
  const existing = existsSync(dir)
    ? (readdirSync(dir, { recursive: true, withFileTypes: true }) as Dirent[])
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name).slice(dir.length + 1).split('\\').join('/'))
        .filter((path) => !foreign(path))
    : [];
  const stale = existing.filter((path) => !files.has(path));
  const changed = [...files].filter(([path, text]) => !existing.includes(path) || readFileSync(join(dir, path), 'utf8') !== text).map(([path]) => path);
  if (!check) {
    for (const path of stale) rmSync(join(dir, path));
    for (const path of changed) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), files.get(path)!);
    }
  }
  return [...stale, ...changed].sort();
}

/** Makes the generated folder under `root` hold exactly `files`, beside the demo sources of scripts/gen-examples.ts. */
export function syncGenerated(root: string, files: ReadonlyMap<string, string>, check = false): string[] {
  const examples = `${EXAMPLE_SOURCES_DIR.slice(GENERATED_DIR.length + 1)}/`;
  return syncFolder(join(root, GENERATED_DIR), files, check, (path) => path.startsWith(examples));
}

async function main(): Promise<void> {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const check = process.argv.includes('--check');
  const env: CodeEnv = { highlight: await createHighlight(), source: registrySource(root), registryUrl: servedRegistryUrl(root) };
  const differed = syncGenerated(root, renderDocs(buildDocs(readMeta(root), docFiles(root), env)), check);
  if (check && differed.length) throw new Error(`${GENERATED_DIR} is out of date. Run tsx scripts/gen-docs.ts.`);
  if (differed.length) console.log(`wrote ${differed.length} file(s) under ${GENERATED_DIR}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // `::source` quotes a component as the registry ships it, and `pnpm gen` runs this script before gen-style-trees.ts.
  Promise.resolve()
    .then(ensureTrees)
    .then(main)
    .catch((error: Error) => {
    console.error(error.message);
    process.exit(1);
  });
}
