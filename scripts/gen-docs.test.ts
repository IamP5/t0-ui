import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import type { DocNode, DocPage } from '../projects/docs/src/app/docs/content/types';
import { buildDocs, CONTENT_DIR, docFiles, GENERATED_DIR, parseMeta, readMeta, renderDocs, syncGenerated, type DocFile } from './gen-docs';
import upstreamOrder from './gen-docs.upstream-order.json';

const SCRIPTS = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(SCRIPTS, '..');

const meta = readMeta(ROOT);
const fixture = (path: string): DocFile => ({ path, text: readFileSync(join(SCRIPTS, 'gen-docs.fixture', path), 'utf8') });
const installation: DocFile = { path: 'installation/index.md', text: readFileSync(join(ROOT, CONTENT_DIR, 'installation/index.md'), 'utf8') };
const stub = (path: string, title = path): DocFile => ({ path, text: `---\ntitle: ${title}\ndescription: About ${title}.\n---\n` });

const samples = [fixture('theming.md'), installation, fixture('components/button.md')];
const docs = buildDocs(meta, samples);
const page = (slug: string): DocPage => docs.pages.find((candidate) => candidate.slug === slug)!;
const types = (nodes: readonly DocNode[]) => nodes.map((node) => node.type);

describe('the three sample pages', () => {
  it('compiles the checked-in installation page', () => {
    const { title, url, nodes } = page('installation');
    expect([title, url]).toEqual(['Installation', '/docs/installation']);
    expect(types(nodes)).toEqual(['callout', 'html', 'steps', 'html', 'code', 'html']);
    const [callout, , steps] = nodes;
    expect(callout).toMatchObject({ variant: 'info', title: null, nodes: [{ type: 'html' }] });
    expect(steps.type === 'steps' && steps.steps.map((step) => [step.title, types(step.nodes)])).toEqual([
      ['Add the path alias', ['html', 'code']],
      ['Add the styles and the theme', ['html', 'code']],
      ['Add components', ['html', 'code']],
    ]);
    expect(steps.type === 'steps' && steps.steps[0].nodes[1]).toEqual({
      type: 'code',
      source: { kind: 'inline', lang: 'json', code: '"paths": { "@/*": ["./src/*"] }' },
      title: 'tsconfig.json',
      lineNumbers: false,
    });
  });

  it('compiles a component page to every kind of node', () => {
    const { nodes, links } = page('components/button');
    expect(links).toEqual({ doc: 'https://example.com/button', api: null });
    const bash = (code: string): DocNode => ({ type: 'code', source: { kind: 'inline', lang: 'bash', code }, title: null, lineNumbers: false });
    expect(nodes).toEqual([
      { type: 'preview', name: 'button', align: 'center', hideCode: false },
      { type: 'html', html: '<h2 id="installation">Installation</h2>' },
      {
        type: 'code-tabs',
        tabs: [
          { value: 'cli', label: 'Command', nodes: [bash('npx shadcn@latest add @t0/button')] },
          {
            value: 'manual',
            label: 'Manual',
            nodes: [
              {
                type: 'steps',
                steps: [
                  { title: 'Install the following dependencies:', nodes: [bash('npm install @ui-sdk/angular')] },
                  {
                    title: 'Copy and paste the following code into your project.',
                    nodes: [{ type: 'code', source: { kind: 'registry', name: 'button' }, title: 'components/ui/button/button.ts', lineNumbers: false }],
                  },
                  { title: 'Update the import paths to match your project setup.', nodes: [] },
                ],
              },
            ],
          },
        ],
      },
      { type: 'html', html: '<h2 id="usage">Usage</h2>' },
      {
        type: 'code',
        source: { kind: 'inline', lang: 'ts', code: "import { Button } from '@/components/ui/button/button';" },
        title: 'save-button.ts',
        lineNumbers: true,
      },
      { type: 'html', html: '<h2 id="examples">Examples</h2>\n<h3 id="size">Size</h3>' },
      { type: 'preview', name: 'button-size', align: 'start', hideCode: true },
      { type: 'html', html: '<h3 id="outline">Outline</h3>' },
      { type: 'code', source: { kind: 'inline', lang: 'html', code: ':::callout\n<button t0Button variant="outline">Outline</button>' }, title: null, lineNumbers: false },
      { type: 'html', html: '<h2 id="api-reference">API Reference</h2>\n<h3 id="button">Button</h3>' },
      {
        type: 'table',
        columns: [
          { html: 'Prop', align: null },
          { html: 'Type', align: 'center' },
          { html: 'Default', align: 'right' },
        ],
        rows: [
          ['<code>variant</code>', '<code>&quot;default&quot; | &quot;outline&quot;</code>', '<code>&quot;default&quot;</code>'],
          ['<code>size</code>', '<code>&quot;sm&quot; | &quot;lg&quot;</code>', '—'],
        ],
      },
    ]);
  });

  it('compiles a prose page, with a callout that holds prose and code', () => {
    const { nodes, description, markdown } = page('theming');
    expect(description).toBe('Using CSS variables and color utilities for theming.');
    expect(types(nodes)).toEqual(['html', 'callout', 'html']);
    expect(nodes[0]).toMatchObject({ html: expect.stringContaining('<p>Text with <code>code</code> and a <a href="/docs/installation">link</a>.</p>') });
    expect(nodes[1]).toMatchObject({ variant: 'warning', title: 'Heads up' });
    expect(nodes[1].type === 'callout' && types(nodes[1].nodes)).toEqual(['html', 'code']);
    expect(markdown.startsWith('# Theming\n\nUsing CSS variables and color utilities for theming.\n\nYou can choose')).toBe(true);
    expect(markdown).toContain(':::callout variant="warning" title="Heads up"');
  });
});

describe('headings', () => {
  const { headings, toc, nodes } = page('theming');

  it('gives every heading a slug that is unique in the page and comes from its text alone', () => {
    expect(headings).toEqual([
      { id: 'css-variables', depth: 2, text: 'CSS Variables' },
      { id: 'example', depth: 3, text: 'Example' },
      { id: 'example-1', depth: 3, text: 'Example' },
      { id: 'deep-nested', depth: 4, text: 'Deep & nested' },
      { id: 'convention', depth: 2, text: 'Convention' },
      { id: 'example-2', depth: 3, text: 'Example' },
      { id: '--radius-and-größe', depth: 2, text: '--radius and Größe!' },
    ]);
    const html = nodes.flatMap((node) => (node.type === 'html' ? node.html : [])).join('\n');
    for (const { id, depth } of headings) expect(html).toContain(`<h${depth} id="${id}">`);
  });

  it('keeps the slugs of a page when other pages are built with it', () => {
    const alone = buildDocs(meta, [fixture('theming.md')]).pages[0];
    expect(alone.headings).toEqual(headings);
  });

  it('nests the table of contents as the headings nest', () => {
    const leaf = (id: string, text: string) => ({ id, text, items: [] });
    expect(toc).toEqual([
      {
        id: 'css-variables',
        text: 'CSS Variables',
        items: [leaf('example', 'Example'), { id: 'example-1', text: 'Example', items: [leaf('deep-nested', 'Deep & nested')] }],
      },
      { id: 'convention', text: 'Convention', items: [leaf('example-2', 'Example')] },
      leaf('--radius-and-größe', '--radius and Größe!'),
    ]);
  });

  it('refuses a # heading, since the title comes from the frontmatter', () => {
    expect(() => buildDocs(meta, [{ path: 'theming.md', text: '---\ntitle: T\ndescription: D\n---\n# Again\n' }])).toThrow(
      `${CONTENT_DIR}/theming.md: the title comes from the frontmatter`,
    );
  });
});

describe('neighbours and the page tree', () => {
  it('links each page to the planned pages around it in meta.json, written or not', () => {
    const order = meta.sections.flatMap((section) => section.pages);
    const around = (slug: string) => [order[order.indexOf(slug) - 1] ?? null, slug, order[order.indexOf(slug) + 1] ?? null];
    expect(docs.pages.map((entry) => [entry.previous?.slug ?? null, entry.slug, entry.next?.slug ?? null])).toEqual(
      ['components/button', 'installation', 'theming'].map(around),
    );
    expect(page('installation').previous).toEqual({ slug: 'index', url: '/docs', title: 'Introduction' });
    expect(page('installation').next).toEqual({ slug: 'components-json', url: '/docs/components-json', title: 'components.json' });
  });

  it('lists in the tree every page meta.json plans, with the title of its file or one made from its slug', () => {
    expect(docs.tree.map((section) => [section.id, section.pages.map((entry) => entry.slug)])).toEqual(
      meta.sections.map((section) => [section.id, section.pages]),
    );
    const links = new Map(docs.tree.flatMap((section) => section.pages).map((entry) => [entry.slug, entry]));
    expect(links.get('installation')).toEqual({ slug: 'installation', url: '/docs/installation', title: 'Installation' });
    expect(links.get('index')).toEqual({ slug: 'index', url: '/docs', title: 'Introduction' });
    expect(links.get('components/input-otp')).toEqual({ slug: 'components/input-otp', url: '/docs/components/input-otp', title: 'Input OTP' });
    expect(links.get('components/alert-dialog')!.title).toBe('Alert Dialog');
    expect(links.get('components-json')!.title).toBe('components.json');
    expect(docs.pages.some((entry) => entry.slug === 'components/alert-dialog')).toBe(false);
  });

  it('walks the pages in the upstream order, for the pages both sites have', () => {
    const planned = meta.sections.flatMap((section) => section.pages);
    const all = buildDocs(meta, planned.map((slug) => stub(`${slug}.md`)));
    const walked: string[] = [];
    const bySlug = new Map(all.pages.map((entry) => [entry.slug, entry]));
    for (let entry = all.pages.find((first) => !first.previous); entry; entry = entry.next ? bySlug.get(entry.next.slug) : undefined) {
      walked.push(entry.url);
    }
    expect(walked).toHaveLength(planned.length);
    // Upstream has one page for each base. The Angular site has one base, so its page sits where the Base UI page does.
    const upstream = upstreamOrder.map((url) => url.replace('/docs/components/base/', '/docs/components/'));
    const shared = upstream.filter((url) => walked.includes(url));
    expect(shared.length).toBeGreaterThan(80);
    expect(walked.filter((url) => upstream.includes(url))).toEqual(shared);
  });

  it('serves the page at /docs from index.md', () => {
    const [index] = buildDocs(meta, [stub('index.md', 'Introduction')]).pages;
    expect([index.slug, index.url]).toEqual(['index', '/docs']);
  });
});

describe('errors name the file', () => {
  const build = (path: string, text: string) => () => buildDocs(meta, [{ path, text }]);

  it.each([
    ['no frontmatter', '## Hello\n', 'expected the file to start with frontmatter'],
    ['frontmatter that is not YAML', '---\ntitle: [Theming\n---\n', 'the frontmatter is not valid YAML'],
    ['no title', '---\ndescription: D\n---\n', 'the frontmatter needs "title" as text'],
    ['a description that is not text', '---\ntitle: T\ndescription: 3\n---\n', 'the frontmatter needs "description" as text'],
    ['a misspelled key', '---\ntitle: T\ndescription: D\ndescripton: D\n---\n', 'unknown key "descripton"'],
  ])('fails on %s', (_, text, message) => {
    expect(build('theming.md', text)).toThrow(`${CONTENT_DIR}/theming.md: ${message}`);
  });

  it('fails on a file whose slug meta.json does not name', () => {
    expect(build('components/no-such-thing.md', stub('x').text)).toThrow(
      `${CONTENT_DIR}/components/no-such-thing.md: the slug "components/no-such-thing" is not in ${CONTENT_DIR}/meta.json`,
    );
  });

  it('fails on two files for one slug', () => {
    expect(() => buildDocs(meta, [stub('installation.md'), stub('installation/index.md')])).toThrow(`${CONTENT_DIR}/installation/index.md: `);
  });

  it.each([
    [':::callout\nnever closed\n', ':5: this block is never closed'],
    ['text\n:::\n', ':6: this ::: closes nothing'],
    ['::preview align="start"\n', ':5: ::preview needs name="..."'],
    ['::preview name="a" size="lg"\n', ':5: ::preview does not take "size=\\"lg\\""'],
    ['::step Alone\n', ':5: ::step belongs inside :::steps'],
    [':::code-tabs\ntext\n:::\n', ':5: :::code-tabs holds only :::tab blocks'],
    [':::steps\n:::\n', ':5: :::steps needs at least one ::step'],
    ['::unknown\n', ':5: unknown directive ::unknown'],
  ])('fails on %j with its line', (body, message) => {
    expect(build('theming.md', `---\ntitle: T\ndescription: D\n---\n${body}`)).toThrow(`${CONTENT_DIR}/theming.md${message}`);
  });

  it('fails on a meta.json that lists a slug twice', () => {
    expect(() => parseMeta('{ "sections": [{ "id": "a", "title": "A", "pages": ["x", "x"] }] }')).toThrow(`${CONTENT_DIR}/meta.json: the slug "x" is listed twice`);
  });
});

describe('the generated folder', () => {
  it('has one module and one dynamic import for each page, and an index that imports no page statically', () => {
    const files = renderDocs(docs);
    expect([...files.keys()].sort()).toEqual(['index.ts', 'pages/components.button.ts', 'pages/installation.ts', 'pages/theming.ts']);
    const index = files.get('index.ts')!;
    expect(index).toContain(`  'components/button': () => import('./pages/components.button').then((m) => m.page),`);
    expect(index.match(/import\('\.\/pages\//g)).toHaveLength(3);
    expect(index).not.toMatch(/from '\.\/pages/);
  });

  it('writes the same bytes on a second run, and removes the module of a page that is gone', () => {
    const root = mkdtempSync(join(tmpdir(), 'gen-docs-'));
    try {
      const read = () =>
        (readdirSync(join(root, GENERATED_DIR), { recursive: true }) as string[])
          .filter((path) => path.endsWith('.ts'))
          .sort()
          .map((path) => [path, readFileSync(join(root, GENERATED_DIR, path), 'utf8')]);
      expect(syncGenerated(root, renderDocs(buildDocs(meta, samples)))).toHaveLength(4);
      const first = read();
      expect(syncGenerated(root, renderDocs(buildDocs(meta, [...samples].reverse())))).toEqual([]);
      expect(read()).toEqual(first);

      writeFileSync(join(root, GENERATED_DIR, 'pages/gone.ts'), '');
      expect(syncGenerated(root, renderDocs(docs), true)).toEqual(['pages/gone.ts']);
      expect(syncGenerated(root, renderDocs(docs))).toEqual(['pages/gone.ts']);
      expect(read()).toEqual(first);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('builds from the content that is checked in', () => {
    const real = buildDocs(meta, docFiles(ROOT));
    expect(real.pages.map((entry) => entry.slug)).toContain('installation');
  });
});
