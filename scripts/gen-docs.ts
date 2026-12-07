// Compiles the markdown under projects/docs/content into page data under
// projects/docs/src/app/docs/generated, which git ignores. Usage: tsx scripts/gen-docs.ts [--check].
//
//   content/meta.json          the sections in sidebar order, each with every planned slug in page order
//   content/<slug>.md          the page at /docs/<slug>
//   content/<slug>/index.md    the same page, for a slug that also has pages under it
//   content/index.md           the page at /docs, slug `index`
//
// A slug in meta.json with no file yet compiles to no page, so a new page is one new file. The tree
// still lists it, under a title made from its slug, so the sidebar shows every planned page, and the
// pages beside it link to it as previous and next. A file
// whose slug is not in meta.json is an error. A page starts with YAML frontmatter: `title`, `description`, and
// optionally `links` with `doc` and `api`. The body is markdown plus these directives, each on a
// line of its own:
//
//   ::preview name="button" [align="start|center|end"] [hideCode]
//   ::source name="button" [title="..."] [showLineNumbers]
//   :::callout [variant="info|warning"] [title="..."]     closed by :::
//   :::code-tabs, holding :::tab value="cli" label="Command" blocks, each closed by :::
//   :::steps, holding one `::step Title` line before the content of each step
//
// A fence takes `title="..."` and `showLineNumbers` after its language.
import { type Dirent, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked, type Token, type Tokens } from 'marked';
import { parse as parseYaml } from 'yaml';

import type {
  CodeNode,
  CodeTab,
  DocHeading,
  DocLink,
  DocNode,
  DocPage,
  DocSection,
  PreviewNode,
  Step,
  TocItem,
} from '../projects/docs/src/app/docs/content/types';

export const CONTENT_DIR = 'projects/docs/content';
export const META_FILE = `${CONTENT_DIR}/meta.json`;
export const GENERATED_DIR = 'projects/docs/src/app/docs/generated';

export interface DocFile {
  /** Path from the content folder, with forward slashes, such as `installation/index.md`. */
  readonly path: string;
  readonly text: string;
}

export interface DocsMeta {
  readonly sections: readonly { readonly id: string; readonly title: string; readonly pages: readonly string[] }[];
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
  if (!isRecord(data) || !Array.isArray(data['sections'])) bad('expected { "sections": [{ "id", "title", "pages" }] }.');
  const ids = new Set<string>();
  const slugs = new Set<string>();
  const sections = ((data as Record<string, unknown>)['sections'] as unknown[]).map((section) => {
    if (!isRecord(section)) return bad('a section is an object with "id", "title" and "pages".');
    const { id, title, pages } = section;
    if (typeof id !== 'string' || !new RegExp(`^${SEGMENT}$`).test(id)) return bad(`a section needs an "id" of lower-case words joined by hyphens, got ${JSON.stringify(id)}.`);
    if (ids.has(id)) bad(`the section id "${id}" is used twice.`);
    ids.add(id);
    if (typeof title !== 'string' || !title) return bad(`the section "${id}" needs a "title".`);
    if (!Array.isArray(pages)) return bad(`the section "${id}" needs "pages", a list of slugs.`);
    for (const slug of pages) {
      if (typeof slug !== 'string' || !SLUG.test(slug)) bad(`the section "${id}" lists ${JSON.stringify(slug)}, which is not a slug such as components/button.`);
      if (slugs.has(slug)) bad(`the slug "${slug}" is listed twice.`);
      slugs.add(slug);
    }
    return { id, title, pages: pages as string[] };
  });
  return { sections };
}

interface Frontmatter {
  readonly title: string;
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
  unknown(data, ['title', 'description', 'links'], 'the frontmatter');
  const links = data['links'] ?? {};
  if (!isRecord(links)) return fail(file.path, 'the frontmatter "links" is a mapping with "doc" and "api".');
  unknown(links, ['doc', 'api'], 'the frontmatter "links"');
  return {
    title: textOf(data, 'title'),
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
  | { readonly kind: 'leaf'; readonly name: string; readonly rest: string; readonly line: number }
  | { readonly kind: 'container'; readonly name: string; readonly rest: string; readonly line: number; readonly children: Block[] };

function parseBlocks(path: string, body: string, firstLine: number): Block[] {
  const root: Block[] = [];
  const open: { readonly line: number; readonly children: Block[] }[] = [{ line: 0, children: root }];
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
    if (directive) {
      flush();
      const [, colons, name, rest = ''] = directive;
      if (colons === '::') {
        open.at(-1)!.children.push({ kind: 'leaf', name, rest, line });
      } else {
        const children: Block[] = [];
        open.at(-1)!.children.push({ kind: 'container', name, rest, line, children });
        open.push({ line, children });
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

function compileBody(path: string, body: string, firstLine: number): { nodes: DocNode[]; headings: DocHeading[] } {
  const headings: DocHeading[] = [];
  const ids = new Set<string>();
  const markdown = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const text = plainText(tokens);
        const base = slugify(text);
        let id = base;
        for (let n = 1; ids.has(id); n++) id = `${base}-${n}`;
        ids.add(id);
        headings.push({ id, depth: depth as DocHeading['depth'], text });
        return `<h${depth} id="${id}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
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
        const given = parseAttributes(path, undefined, `the fence \`\`\`${lang}`, lang.slice(name.length), ['title'], ['showLineNumbers']);
        nodes.push(codeNode({ kind: 'inline', lang: name || 'text', code }, given));
      } else if (token.type === 'table') {
        flush();
        const { header, rows } = token as Tokens.Table;
        nodes.push({
          type: 'table',
          columns: header.map((cell) => ({ html: markdown.Parser.parseInline(cell.tokens), align: cell.align })),
          rows: rows.map((row) => row.map((cell) => markdown.Parser.parseInline(cell.tokens))),
        });
      } else {
        prose.push(token);
      }
    }
    flush();
    return nodes;
  };

  const codeNode = (source: CodeNode['source'], given: Attributes): CodeNode => ({
    type: 'code',
    source,
    title: (given.get('title') as string | undefined) ?? null,
    lineNumbers: given.has('showLineNumbers'),
  });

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
        const given = attributes(['name', 'align'], ['hideCode']);
        const align: PreviewNode['align'] = oneOf(given, 'align', ['center', 'start', 'end'], what, line);
        return [{ type: 'preview', name: required(given, 'name', what, line), align, hideCode: given.has('hideCode') }];
      }
      if (name === 'source') {
        const given = attributes(['name', 'title'], ['showLineNumbers']);
        return [codeNode({ kind: 'registry', name: required(given, 'name', what, line) }, given)];
      }
      if (name === 'step') return fail(path, '::step belongs inside :::steps.', line);
      return fail(path, `unknown directive ${what}. The one-line directives are ::preview, ::source and ::step.`, line);
    }
    if (name === 'callout') {
      const given = attributes(['variant', 'title']);
      const variant = oneOf(given, 'variant', ['default', 'info', 'warning'], what, line);
      return [{ type: 'callout', variant, title: (given.get('title') as string | undefined) ?? null, nodes: fromBlocks(block.children) }];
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
      return [{ type: 'code-tabs', tabs: nonEmpty(tabs, path, line, ':::code-tabs needs at least one :::tab.') }];
    }
    if (name === 'steps') {
      attributes([]);
      const steps: { title: string; blocks: Block[] }[] = [];
      for (const child of block.children) {
        if (child.kind === 'leaf' && child.name === 'step') {
          if (!child.rest) fail(path, '::step needs a title after it.', child.line);
          steps.push({ title: markdown.parseInline(child.rest) as string, blocks: [] });
        } else if (steps.length) {
          steps.at(-1)!.blocks.push(child);
        } else {
          fail(path, ':::steps starts with a ::step Title line.', line);
        }
      }
      const compiled = steps.map(({ title, blocks }): Step => ({ title, nodes: fromBlocks(blocks) }));
      return [{ type: 'steps', steps: nonEmpty(compiled, path, line, ':::steps needs at least one ::step.') }];
    }
    if (name === 'tab') return fail(path, ':::tab belongs inside :::code-tabs.', line);
    return fail(path, `unknown block ${what}. The blocks are :::callout, :::code-tabs and :::steps.`, line);
  };

  return { nodes: fromBlocks(parseBlocks(path, body, firstLine)), headings };
}

/** Compiles every file whose slug meta.json names, and links each page to its neighbours. */
export function buildDocs(meta: DocsMeta, files: readonly DocFile[]): Docs {
  const planned = new Set(meta.sections.flatMap((section) => section.pages));
  const bySlug = new Map<string, DocFile>();
  for (const file of [...files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))) {
    const slug = slugOfFile(file.path);
    if (!planned.has(slug)) fail(file.path, `the slug "${slug}" is not in ${META_FILE}. Add it to a section there.`);
    if (bySlug.has(slug)) fail(file.path, `${CONTENT_DIR}/${bySlug.get(slug)!.path} is already the page "${slug}".`);
    bySlug.set(slug, file);
  }

  const order = [...planned];
  const compiled = order.flatMap((slug) => {
    const file = bySlug.get(slug);
    if (!file) return [];
    const { title, description, links, body, bodyLine } = parseFrontmatter(file);
    const { nodes, headings } = compileBody(file.path, body, bodyLine);
    const link: DocLink = { slug, url: docUrl(slug), title };
    return [{ link, description, links, nodes, headings, markdown: `# ${title}\n\n${description}\n${body ? `\n${body}\n` : ''}` }];
  });

  const links = new Map(compiled.map(({ link }) => [link.slug, link]));
  const linkOf = (slug: string): DocLink => links.get(slug) ?? { slug, url: docUrl(slug), title: plannedTitle(slug) };
  const neighbour = (slug: string, step: number): DocLink | null => {
    const other = order[order.indexOf(slug) + step];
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

/** Makes the generated folder under `root` hold exactly `files`. Returns the paths that differed, and writes nothing under `check`. */
export function syncGenerated(root: string, files: ReadonlyMap<string, string>, check = false): string[] {
  const dir = join(root, GENERATED_DIR);
  const existing = existsSync(dir)
    ? (readdirSync(dir, { recursive: true, withFileTypes: true }) as Dirent[])
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name).slice(dir.length + 1).split('\\').join('/'))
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

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const check = process.argv.includes('--check');
  let differed: string[];
  try {
    differed = syncGenerated(root, renderDocs(buildDocs(readMeta(root), docFiles(root))), check);
  } catch (error) {
    console.error((error as Error).message);
    process.exit(1);
  }
  if (check && differed.length) {
    console.error(`${GENERATED_DIR} is out of date. Run tsx scripts/gen-docs.ts.`);
    process.exit(1);
  }
  if (differed.length) console.log(`wrote ${differed.length} file(s) under ${GENERATED_DIR}`);
}
