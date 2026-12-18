import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwind from '@tailwindcss/postcss';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';

import type { CodeNode, DocNode, DocPage } from '../projects/docs/src/app/docs/content/types';
import {
  buildDocs,
  CONTENT_DIR,
  REGISTRY_UI_DIR,
  createHighlight,
  docFiles,
  EXAMPLE_SOURCES_DIR,
  GENERATED_DIR,
  MARKUP_FILE,
  packageCommands,
  parseMeta,
  readMeta,
  registrySource,
  renderDocs,
  syncGenerated,
  type CodeEnv,
  type DocFile,
  type Docs,
} from './gen-docs';
import { CARD_ICONS,KBD_OPEN, headingAnchor, imageHtml } from '../projects/docs/src/app/docs/prose/html';
import { scaled } from '../projects/registry/testing/timeouts';
import { styledByTheme, themeRuled } from '../verification/class-tokens/preview-themes';
import upstreamOrder from './gen-docs.upstream-order.json';

const SCRIPTS = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(SCRIPTS, '..');

const meta = readMeta(ROOT);
const env: CodeEnv = { highlight: await createHighlight(), source: registrySource(ROOT), registryUrl: 'https://t0.example' };
const compile = (files: readonly DocFile[]) => buildDocs(meta, files, env);
const fixture = (path: string): DocFile => ({ path, text: readFileSync(join(SCRIPTS, 'gen-docs.fixture', path), 'utf8') });
const installation = fixture('installation/index.md');
const stub = (path: string, title = path): DocFile => ({ path, text: `---\ntitle: ${title}\ndescription: About ${title}.\n---\n` });

/** Every page under projects/docs/content, built on first use and shared by the tests that read it. */
let checkedIn: Docs | undefined;
const checkedInDocs = (): Docs => (checkedIn ??= compile(docFiles(ROOT)));

const samples = [fixture('theming.md'), installation, fixture('components/button.md')];
const docs = compile(samples);
const page = (slug: string): DocPage => docs.pages.find((candidate) => candidate.slug === slug)!;
const types = (nodes: readonly DocNode[]) => nodes.map((node) => node.type);
/** The headings of the button page as the generator writes them: each holds the link to itself. */
const headings = (html: string) =>
  html.replace(/<(h[2-6]) id="([^"]+)">([^<]+)<\/h[2-6]>/g, (_, tag: string, id: string, text: string) => `<${tag} id="${id}">${headingAnchor(`/docs/components/button#${id}`, text)}</${tag}>`);

describe('the three sample pages', () => {
  it('compiles the installation sample page', () => {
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
    expect(steps.type === 'steps' && steps.steps[0].nodes[1]).toMatchObject({
      type: 'code',
      code: { lang: 'json', text: '"paths": { "@/*": ["./src/*"] }' },
      title: 'tsconfig.json',
      lineNumbers: false,
      commands: null,
      label: 'code 1, tsconfig.json',
    });
  });

  it('compiles a component page to every kind of node', () => {
    const { nodes, links } = page('components/button');
    expect(links).toEqual({ doc: 'https://example.com/button', api: null });
    const code = (label: string, lang: string, source: string, rest: Partial<CodeNode> = {}) => ({
      type: 'code',
      code: { lang, text: source, lines: expect.any(Array) },
      title: null,
      lineNumbers: false,
      highlight: [],
      collapsed: false,
      maxLines: null,
      commands: null,
      label,
      ...rest,
    });
    const button = readFileSync(join(ROOT, REGISTRY_UI_DIR, 'button/button.ts'), 'utf8').replace(/\n+$/, '');
    expect(nodes).toEqual([
      { type: 'preview', name: 'button', align: 'center', hideCode: false, direction: 'ltr', previewClass: null, caption: null, block: false, label: 'preview 1' },
      { type: 'html', html: headings('<h2 id="installation">Installation</h2>') },
      {
        type: 'code-tabs',
        label: 'Command or Manual',
        tabs: [
          {
            value: 'cli',
            label: 'Command',
            nodes: [code('code 1', 'bash', 'npx shadcn@latest add @t0/button', { commands: packageCommands('npx shadcn@latest add @t0/button') })],
          },
          {
            value: 'manual',
            label: 'Manual',
            nodes: [
              {
                type: 'steps',
                steps: [
                  {
                    title: 'Install the following dependencies:',
                    id: null,
                    nodes: [code('code 2', 'bash', 'npm install @ui-sdk/angular', { commands: packageCommands('npm install @ui-sdk/angular') })],
                  },
                  {
                    title: 'Copy and paste the following code into your project.',
                    id: null,
                    nodes: [
                      code('code 3, components/ui/button/button.ts', 'ts', button, {
                        title: 'components/ui/button/button.ts',
                        lineNumbers: true,
                        collapsed: true,
                      }),
                    ],
                  },
                  { title: 'Update the import paths to match your project setup.', id: null, nodes: [] },
                ],
              },
            ],
          },
        ],
      },
      { type: 'html', html: headings('<h2 id="usage">Usage</h2>') },
      code('code 4, save-button.ts', 'ts', "import { Button } from '@/components/ui/button/button';", { title: 'save-button.ts', lineNumbers: true }),
      { type: 'html', html: headings('<h2 id="examples">Examples</h2>\n<h3 id="size">Size</h3>') },
      { type: 'preview', name: 'button-size', align: 'start', hideCode: true, direction: 'ltr', previewClass: '*:data-[slot=accordion]:max-w-sm h-[300px]', caption: null, block: false, label: 'preview 2' },
      { type: 'html', html: headings('<h3 id="outline">Outline</h3>') },
      code('code 5', 'html', ':::callout\n<button t0Button variant="outline">Outline</button>'),
      { type: 'html', html: headings('<h2 id="api-reference">API Reference</h2>\n<h3 id="button">Button</h3>') },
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
    for (const { id, depth } of headings) expect(html).toContain(`<h${depth} id="${id}"><a class="group no-underline" href="/docs/theming#${id}">`);
    expect(html).toContain(`<h4 id="deep-nested">${headingAnchor('/docs/theming#deep-nested', 'Deep &amp; <em>nested</em>')}</h4>`);
  });

  it('keeps the slugs of a page when other pages are built with it', () => {
    const alone = compile([fixture('theming.md')]).pages[0];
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

  it('gives a ### step title an id and a place in the table of contents, and leaves a ::step title out of both', () => {
    const text = [
      '---\ntitle: T\ndescription: D\n---',
      '## Set up',
      ':::steps',
      '### Create `app`',
      'One.',
      '```md\n### Not a step\n```',
      '### Add components',
      '#### Option A',
      ':::',
      ':::steps',
      '::step Plain title',
      'Two.',
      '### Add components',
      ':::',
    ].join('\n\n');
    const { headings, toc, nodes } = compile([{ path: 'theming.md', text }]).pages[0];
    expect(headings.map(({ id, depth }) => `${depth} ${id}`)).toEqual(['2 set-up', '3 create-app', '3 add-components', '4 option-a', '3 add-components-1']);
    expect(toc.map((item) => [item.id, item.items.map((child) => child.id)])).toEqual([['set-up', ['create-app', 'add-components', 'add-components-1']]]);
    const steps = nodes.flatMap((node) => (node.type === 'steps' ? [node.steps.map(({ title, id, nodes: inner }) => ({ title, id, inner: types(inner) }))] : []));
    expect(steps).toEqual([
      [
        { title: headingAnchor('/docs/theming#create-app', 'Create <code>app</code>'), id: 'create-app', inner: ['html', 'code'] },
        { title: headingAnchor('/docs/theming#add-components', 'Add components'), id: 'add-components', inner: ['html'] },
      ],
      [
        { title: 'Plain title', id: null, inner: ['html'] },
        { title: headingAnchor('/docs/theming#add-components-1', 'Add components'), id: 'add-components-1', inner: [] },
      ],
    ]);
  });

  it('refuses a # heading, since the title comes from the frontmatter', () => {
    expect(() => compile([{ path: 'theming.md', text: '---\ntitle: T\ndescription: D\n---\n# Again\n' }])).toThrow(
      `${CONTENT_DIR}/theming.md: the title comes from the frontmatter`,
    );
  });
});

describe('neighbours and the page tree', () => {
  it('links each page to the planned pages around it in meta.json, written or not', () => {
    const order = meta.sections.flatMap((section) => section.pages);
    const around = (slug: string) => [order[order.indexOf(slug) - 1] ?? null, slug, order[order.indexOf(slug) + 1] ?? null];
    expect(docs.pages.map((entry) => [entry.previous?.slug ?? null, entry.slug, entry.next?.slug ?? null])).toEqual(
      [...['components/button', 'installation', 'theming'].map(around), [null, 'directory', null], [null, 'known-issues', null]],
    );
    expect(page('installation').previous).toEqual({ slug: 'index', url: '/docs', title: 'Introduction' });
    expect(page('installation').next).toEqual({ slug: 'components-json', url: '/docs/components-json', title: 'components.json' });
  });

  it('names a page by its navTitle in the sidebar and in the links of the pages around it, and by its title on itself', () => {
    const order = meta.sections.flatMap((section) => section.pages);
    const [before, after] = [order[order.indexOf('cli') - 1]!, order[order.indexOf('cli') + 1]!];
    const built = compile([{ path: 'cli.md', text: '---\ntitle: shadcn\nnavTitle: CLI\ndescription: D\n---\n' }, stub(`${before}.md`), stub(`${after}.md`)]);
    const cli = built.pages.find((entry) => entry.slug === 'cli')!;
    expect([cli.title, cli.markdown.split('\n')[0]]).toEqual(['shadcn', '# shadcn']);
    expect(built.tree.flatMap((section) => section.pages).find((entry) => entry.slug === 'cli')).toEqual({ slug: 'cli', url: '/docs/cli', title: 'CLI' });
    const of = (slug: string) => built.pages.find((entry) => entry.slug === slug)!;
    const neighbours = [of(before).next, of(after).previous];
    expect(neighbours).toEqual([{ slug: 'cli', url: '/docs/cli', title: 'CLI' }, { slug: 'cli', url: '/docs/cli', title: 'CLI' }]);
    expect(() => compile([{ path: 'cli.md', text: '---\ntitle: shadcn\nnavTitle: ""\ndescription: D\n---\n' }])).toThrow('the frontmatter needs "navTitle" as text');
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
    const all = compile(planned.map((slug) => stub(`${slug}.md`)));
    const walked: string[] = [];
    const bySlug = new Map(all.pages.map((entry) => [entry.slug, entry]));
    for (let entry = all.pages.find((first) => !first.previous); entry; entry = entry.next ? bySlug.get(entry.next.slug) : undefined) {
      walked.push(entry.url);
    }
    expect(walked).toHaveLength(planned.length);
    expect(walked).not.toContain('/docs/directory');
    // Upstream has one page for each base. The Angular site has one base, so its page sits where the Base UI page does.
    const upstream = upstreamOrder.map((url) => url.replace('/docs/components/base/', '/docs/components/'));
    const shared = upstream.filter((url) => walked.includes(url));
    expect(shared.length).toBeGreaterThan(80);
    expect(walked.filter((url) => upstream.includes(url))).toEqual(shared);
  });

  it('serves the page at /docs from index.md', () => {
    const [index] = compile([stub('index.md', 'Introduction')]).pages;
    expect(index.title).toBe('Introduction');
    expect([index.slug, index.url]).toEqual(['index', '/docs']);
  });
});

describe('errors name the file', () => {
  const build = (path: string, text: string) => () => compile([{ path, text }]);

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
    expect(() => compile([stub('installation.md'), stub('installation/index.md')])).toThrow(`${CONTENT_DIR}/installation/index.md: `);
  });

  it.each([
    [':::callout\nnever closed\n', ':5: this block is never closed'],
    ['text\n:::\n', ':6: this ::: closes nothing'],
    ['::preview align="start"\n', ':5: ::preview needs name="..."'],
    ['::preview name="a" size="lg"\n', ':5: ::preview does not take "size=\\"lg\\""'],
    ['::preview name="a" direction="up"\n', ':5: ::preview takes direction="ltr" or "rtl", got "up"'],
    ['::preview name="a" previewClass=""\n', ':5: ::preview needs previewClass="..."'],
    [':::callout class=""\nA note.\n:::\n', ':5: :::callout needs class="..."'],
    [':::callout icon="alert"\nA note.\n:::\n', ':5: :::callout takes icon="info", got "alert".'],
    [':::callout iconClass="size-5"\nA note.\n:::\n', ':5: :::callout has iconClass="..." but no icon="...".'],
    ['::preview name="a" type="iframe"\n', ':5: ::preview takes type="component" or "block", got "iframe".'],
    ['::preview name="a" previewClass\n', ':5: ::preview does not take "previewClass"'],
    ['::preview name="a" style="rhea"\n', ':5: ::preview does not take "style=\\"rhea\\""'],
    ['::step Alone\n', ':5: ::step belongs inside :::steps'],
    [':::code-tabs\ntext\n:::\n', ':5: :::code-tabs holds only :::tab blocks'],
    [':::steps\n:::\n', ':5: :::steps needs at least one ::step'],
    ['::unknown\n', ':5: unknown directive ::unknown'],
    ['::image src="/a.png" alt="A" width="wide" height="2"\n', ':5: ::image takes width as a whole number of pixels above 0, got "wide"'],
    ['::image src="/a.png" width="1" height="2"\n', ':5: ::image needs alt="..."'],
    ['::linked-card href="/docs" title="Docs"\n', ':5: ::linked-card belongs inside :::linked-cards'],
    [':::linked-cards\n::linked-card href="/docs"\n:::\n', ':6: ::linked-card needs title="..."'],
    [':::linked-cards\ntext\n:::\n', ':5: :::linked-cards holds only ::linked-card lines'],
    [':::linked-cards\n:::\n', ':5: :::linked-cards needs at least one ::linked-card'],
    ['::components-list variant="old"\n', ':5: ::components-list takes variant="all" or "new", got "old"'],
  ])('fails on %j with its line', (body, message) => {
    expect(build('theming.md', `---\ntitle: T\ndescription: D\n---\n${body}`)).toThrow(`${CONTENT_DIR}/theming.md${message}`);
  });

  it('fails on a meta.json that lists a slug twice', () => {
    expect(() => parseMeta('{ "sections": [{ "id": "a", "title": "A", "pages": ["x", "x"] }] }')).toThrow(`${CONTENT_DIR}/meta.json: the slug "x" is listed twice`);
  });
});

describe('the prose directives', () => {
  const nodesOf = (body: string) => compile([{ path: 'theming.md', text: `---\ntitle: T\ndescription: D\n---\n${body}` }]).pages.find((candidate) => candidate.slug === 'theming')!.nodes;

  it('writes `<kbd>` in the markdown as the registry Kbd part, in a paragraph and in a table cell', () => {
    const [prose, table] = nodesOf('Press <kbd>Ctrl</kbd> and <kbd>K</kbd>.\n\n| Key |\n| --- |\n| <kbd>Esc</kbd> |\n');
    expect(prose).toEqual({ type: 'html', html: `<p>Press ${KBD_OPEN}Ctrl</kbd> and ${KBD_OPEN}K</kbd>.</p>` });
    expect(table.type === 'table' && table.rows).toEqual([[`${KBD_OPEN}Esc</kbd>`]]);
  });

  it('compiles ::image to an image in the prose, and :::linked-cards to its cards in order', () => {
    expect(nodesOf('::image src="/images/create.png" alt="The Create page" width="1432" height="960"\n\n:::linked-cards\n::linked-card href="/docs/installation" title="Installation"\n::linked-card href="https://ui.shadcn.com" title="shadcn/ui"\n:::\n')).toEqual([
      { type: 'html', html: imageHtml({ src: '/images/create.png', alt: 'The Create page', width: 1432, height: 960 }) },
      {
        type: 'linked-cards',
        cards: [
          { href: '/docs/installation', title: 'Installation', icon: null },
          { href: 'https://ui.shadcn.com', title: 'shadcn/ui', icon: null },
        ],
      },
    ]);
  });

  it('reads the class of a :::callout, and gives a callout with none a null class', () => {
    expect(nodesOf(':::callout class="mt-4 bg-amber-50"\nA note.\n:::\n\n:::callout\nAnother.\n:::\n')).toMatchObject([
      { type: 'callout', className: 'mt-4 bg-amber-50' },
      { type: 'callout', className: null },
    ]);
  });

  it('reads the icon of a :::callout with its class, and gives a callout with none a null icon', () => {
    expect(nodesOf(':::callout icon="info" iconClass="translate-y-[3px]!"\nA note.\n:::\n\n:::callout icon="info"\nOne.\n:::\n\n:::callout\nAnother.\n:::\n')).toMatchObject([
      { type: 'callout', icon: { name: 'info', className: 'translate-y-[3px]!' } },
      { type: 'callout', icon: { name: 'info', className: null } },
      { type: 'callout', icon: null },
    ]);
  });

  it('reads type="block" of a ::preview as a block with no code, and any other preview as no block', () => {
    expect(nodesOf('::preview name="sidebar" type="block" caption="A sidebar."\n\n::preview name="card"\n')).toMatchObject([
      { type: 'preview', name: 'sidebar', block: true, hideCode: true, caption: 'A sidebar.' },
      { type: 'preview', name: 'card', block: false, hideCode: false },
    ]);
  });

  it('reads the picture of a block ::preview, and refuses one on a preview that is no block', () => {
    expect(nodesOf('::preview name="sidebar" type="block" picture="sidebar-demo"\n\n::preview name="card"\n')).toMatchObject([
      { type: 'preview', name: 'sidebar', block: true, picture: 'sidebar-demo' },
      { type: 'preview', name: 'card', block: false },
    ]);
    expect(nodesOf('::preview name="card"\n')[0]).not.toHaveProperty('picture');
    expect(() => nodesOf('::preview name="card" picture="card"\n')).toThrow('takes picture only with type="block"');
  });

  it('reads the caption of a ::preview, and gives a preview with none a null caption', () => {
    expect(nodesOf('::preview name="card-rtl" caption="A card component in RTL mode." hideCode\n\n::preview name="card"\n')).toMatchObject([
      { type: 'preview', name: 'card-rtl', hideCode: true, caption: 'A card component in RTL mode.' },
      { type: 'preview', name: 'card', caption: null },
    ]);
  });

  it('draws the logo a ::linked-card names, and refuses a name with no logo', () => {
    expect(nodesOf(':::linked-cards\n::linked-card href="/docs/installation/angular" title="Angular" icon="angular"\n:::\n')).toEqual([
      { type: 'linked-cards', cards: [{ href: '/docs/installation/angular', title: 'Angular', icon: CARD_ICONS['angular'] }] },
    ]);
    expect(CARD_ICONS['angular']).toMatch(/^<svg aria-hidden="true" [^>]*class="size-10"/);
    expect(() => nodesOf(':::linked-cards\n::linked-card href="/x" title="X" icon="vue"\n:::\n')).toThrow('::linked-card has no icon "vue". The icons: angular,');
  });
});

describe('::components-list', () => {
  it('compiles to a list of every component, or of the new ones', () => {
    const page = compile([{ path: 'theming.md', text: '---\ntitle: T\ndescription: D\n---\n::components-list variant="new"\n\n::components-list\n' }]).pages.find((candidate) => candidate.slug === 'theming')!;
    expect(page.nodes).toEqual([
      { type: 'components-list', variant: 'new' },
      { type: 'components-list', variant: 'all' },
    ]);
  });
});

describe('the generated folder', () => {
  it('has one module and one dynamic import for each page, and an index that imports no page statically', () => {
    const files = renderDocs(docs);
    expect([...files.keys()].sort()).toEqual(['index.ts', 'pages/components.button.ts', 'pages/directory.ts', 'pages/installation.ts', 'pages/known-issues.ts', 'pages/theming.ts', MARKUP_FILE]);
    const index = files.get('index.ts')!;
    expect(index).toContain(`  'components/button': () => import('./pages/components.button').then((m) => m.page),`);
    expect(index.match(/import\('\.\/pages\//g)).toHaveLength(5);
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
      expect(syncGenerated(root, renderDocs(compile(samples)))).toHaveLength(7);
      const first = read();
      expect(syncGenerated(root, renderDocs(compile([...samples].reverse())))).toEqual([]);
      expect(read()).toEqual(first);

      // The demo sources belong to scripts/gen-examples.ts, so this sync neither counts nor removes them.
      mkdirSync(join(root, EXAMPLE_SOURCES_DIR));
      writeFileSync(join(root, EXAMPLE_SOURCES_DIR, 'button.ts'), '');
      expect(syncGenerated(root, renderDocs(docs))).toEqual([]);
      rmSync(join(root, EXAMPLE_SOURCES_DIR), { recursive: true });

      writeFileSync(join(root, GENERATED_DIR, 'pages/gone.ts'), '');
      expect(syncGenerated(root, renderDocs(docs), true)).toEqual(['pages/gone.ts']);
      expect(syncGenerated(root, renderDocs(docs))).toEqual(['pages/gone.ts']);
      expect(read()).toEqual(first);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  // One build of every checked-in page, which the stylesheet test below reuses. Shiki colors each block
  // in two themes, and that is nearly all of it: 97 pages took 5.0 to 7.6 s wall and 4.5 to 6.6 s CPU
  // at load 16 to 20 on 2026-12-08, and the pages keep growing. Alone it took 6.4 and 6.5 s at load 6 to 10
  // on 2026-12-14, and a fixed 30 s was over once while every package test ran beside other worktrees.
  it('builds from the content that is checked in', () => {
    expect(checkedInDocs().pages.map((entry) => entry.slug)).toContain('installation');
  }, scaled(60_000));
});

describe('the stylesheet of the docs app', () => {
  const STYLES = 'projects/docs/src/content.css';
  const MARKUP_SOURCE = `@source './${GENERATED_DIR.slice('projects/docs/src/'.length)}/${MARKUP_FILE}';`;
  /** `group` and `peer` only mark an element for the `group-*:` and `peer-*:` variants, so Tailwind writes no rule for them. */
  const MARKER = /^(?:group|peer)(?:\/[\w-]+)?$/;
  const CLASS = /\.((?:\\[0-9a-f]{1,6} ?|\\.|[\w-])+)/gi;
  const unescaped = (name: string) => name.replace(/\\([0-9a-f]{1,6}) ?/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16))).replace(/\\(.)/g, '$1');

  /** The classes that have a rule in the stylesheet Tailwind builds from `css`, with the plugin the Angular build runs. */
  async function ruled(css: string): Promise<Set<string>> {
    const built = await postcss([tailwind()]).process(css, { from: join(ROOT, STYLES) });
    const classes = new Set<string>();
    built.root.walkRules((rule) => {
      for (const [, name] of rule.selector.matchAll(CLASS)) classes.add(unescaped(name!));
    });
    return classes;
  }

  /** The HTML a node draws. The switch names every kind of node, so a new kind does not compile until it is placed here. */
  const drawn = (nodes: readonly DocNode[]): string[] =>
    nodes.flatMap((node): string[] => {
      switch (node.type) {
        case 'html':
          return [node.html];
        case 'preview':
          return node.previewClass === null ? [] : [`<i class="${node.previewClass}">`];
        case 'code-tabs':
          return node.tabs.flatMap((tab) => drawn(tab.nodes));
        case 'steps':
          return node.steps.flatMap((step) => [step.title, ...drawn(step.nodes)]);
        case 'callout':
          return [node.title ?? '', ...(node.className === null ? [] : [`<i class="${node.className}">`]), ...drawn(node.nodes)];
        case 'table':
          return [...node.columns.map((column) => column.html), ...node.rows.flat()];
        case 'linked-cards':
          return node.cards.flatMap((card) => (card.icon === null ? [] : [card.icon]));
        case 'code':
        case 'components-list':
          return [];
      }
    });

  /** The classes the pages draw, each with the last page that draws it. */
  function appliedBy(pages: readonly DocPage[]): Map<string, string> {
    const applied = new Map<string, string>();
    for (const { slug, nodes } of pages) {
      for (const html of drawn(nodes)) {
        for (const [, value] of html.matchAll(/\sclass="([^"]*)"/g)) for (const name of value!.replaceAll('&amp;', '&').split(/\s+/).filter(Boolean)) applied.set(name, slug);
      }
    }
    return applied;
  }

  /** The classes of `applied` with no rule in a stylesheet their page loads, each with its page. */
  const unstyled = (applied: ReadonlyMap<string, string>, site: ReadonlySet<string>, themes: ReadonlySet<string>): string[] =>
    [...applied].filter(([name]) => !site.has(name) && !MARKER.test(name) && !styledByTheme(name, themes)).map(([name, slug]) => `${name} (${slug})`);

  it('has a rule for every class a page draws, and no rule that only the pages as text would give it', async () => {
    const real = checkedInDocs();
    syncGenerated(ROOT, renderDocs(real));
    const css = readFileSync(join(ROOT, STYLES), 'utf8');
    expect(css).toContain(MARKUP_SOURCE);
    expect(css).not.toMatch(new RegExp(`@source\\s+['"][^'"]*${CONTENT_DIR.split('/').pop()}['"/]`));

    const applied = appliedBy(real.pages);
    expect(applied.size).toBeGreaterThan(0);

    const withPages = await ruled(css);
    expect(unstyled(applied, withPages, themeRuled(ROOT)), 'a class a docs page draws has no rule in the stylesheet').toEqual([]);

    const withoutPages = await ruled(css.replace(MARKUP_SOURCE, ''));
    const fromText = [...withPages].filter((name) => !withoutPages.has(name) && !applied.has(name));
    expect(fromText, `${MARKUP_FILE} gives the stylesheet a rule for a class no page draws`).toEqual([]);
  }, 60_000);

  it('counts a theme class of a preview as ruled only where the stylesheet its frame loads has a rule for that class', () => {
    const themes = themeRuled(ROOT);
    const page = (previewClass: string) =>
      appliedBy(compile([{ path: 'theming.md', text: `---\ntitle: T\ndescription: D\n---\n::preview name="button" previewClass="${previewClass}"\n` }]).pages);
    const site = new Set(['h-auto']);

    expect(unstyled(page('h-auto theme-blue'), site, themes)).toEqual([]);
    // A typo, a theme that only styles a .theme-container under it, and the container itself.
    expect(unstyled(page('h-auto theme-bleu theme-green theme-container'), site, themes)).toEqual(['theme-bleu (theming)', 'theme-green (theming)', 'theme-container (theming)']);
    expect(unstyled(page('h-auto no-such-class'), site, themes)).toEqual(['no-such-class (theming)']);
    // A rule in that stylesheet does not count for a class the frame would not load it for.
    expect(unstyled(page('blue-theme'), site, new Set(['blue-theme']))).toEqual(['blue-theme (theming)']);
  });
});

describe('code', () => {
  const body = (text: string) => compile([{ path: 'theming.md', text: `---\ntitle: T\ndescription: D\n---\n${text}` }]).pages[0].nodes;
  const blocks = (nodes: readonly DocNode[]): CodeNode[] =>
    nodes.flatMap((node) => {
      if (node.type === 'code') return [node];
      if (node.type === 'code-tabs') return node.tabs.flatMap((tab) => blocks(tab.nodes));
      if (node.type === 'steps') return node.steps.flatMap((step) => blocks(step.nodes));
      return node.type === 'callout' ? blocks(node.nodes) : [];
    });
  const shown = (line: string) =>
    line
      .replace(/<[^>]+>/g, '')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&');
  const fence = (meta: string, code: string) => `\`\`\`${meta}\n${code}\n\`\`\`\n`;

  it('colors every token for the light and the dark theme, one line of HTML for each line of code', () => {
    const [source] = blocks(page('components/button').nodes).filter((block) => block.collapsed);
    const lines = source.code.text.split('\n');
    expect(source.code.lines).toHaveLength(lines.length);
    expect(source.code.lines.map(shown)).toEqual(lines);
    const spans = source.code.lines.join('\n').match(/<span [^>]*>/g)!;
    expect(spans.length).toBeGreaterThan(lines.length);
    for (const span of new Set(spans)) expect(span).toMatch(/^<span style="--shiki-light:#[0-9A-F]{6};--shiki-dark:#[0-9A-F]{6}">$/);
    expect(source.code.lines[0]).toContain('<span style="--shiki-light:#D73A49;--shiki-dark:#F97583">import</span>');
  });

  it('escapes the code, so a tag in it is text', () => {
    const [html, text] = blocks(body(fence('html', '<script>alert("&")</script>') + fence('text', '<b> & "quoted"')));
    expect(html.code.lines.join('')).not.toMatch(/<(?!\/?span)/);
    expect(shown(html.code.lines[0])).toBe('<script>alert("&")</script>');
    expect(text.code.lines).toEqual(['&lt;b&gt; &amp; &quot;quoted&quot;']);
    expect(text.code.text).toBe('<b> & "quoted"');
  });

  it('reads the title, the line numbers and the marked lines of a fence', () => {
    const [marked, bare] = blocks(body(fence('ts {2,4-5} title="a.ts" showLineNumbers', 'a;\nb;\nc;\nd;\ne;') + fence('ts', 'a;')));
    expect(marked).toMatchObject({ title: 'a.ts', lineNumbers: true, highlight: [2, 4, 5], collapsed: false, maxLines: null, label: 'code 1, a.ts' });
    expect(bare).toMatchObject({ title: null, lineNumbers: false, highlight: [], label: 'code 2' });
  });

  it('reads the source of a registry item, with its options', () => {
    const [cut, whole] = blocks(body('::source name="button" title="button.ts" maxLines="3" expanded\n\n::source name="button"\n'));
    expect(cut).toMatchObject({ title: 'button.ts', lineNumbers: true, collapsed: false, maxLines: 3, label: 'code 1, button.ts' });
    expect(whole).toMatchObject({ title: null, collapsed: true, maxLines: null, label: 'code 2' });
    expect(cut.code).toEqual(whole.code);
    expect(cut.code.lines.length).toBeGreaterThan(3);
  });

  it.each([
    ['npm install a b', 'pnpm add a b', 'yarn add a b', 'bun add a b'],
    ['npx create-next-app', 'pnpm create next-app', 'yarn create next-app', 'bunx --bun create-next-app'],
    ['npm create vite', 'pnpm create vite', 'yarn create vite', 'bun create vite'],
    ['npx shadcn@latest init', 'pnpm dlx shadcn@latest init', 'yarn dlx shadcn@latest init', 'bunx --bun shadcn@latest init'],
    ['npm run dev', 'pnpm dev', 'yarn dev', 'bun dev'],
  ])('writes %j for each package manager', (npm, pnpm, yarn, bun) => {
    expect(packageCommands(npm)).toEqual({ pnpm, npm, yarn, bun });
    expect(Object.keys(packageCommands(npm)!)).toEqual(['pnpm', 'npm', 'yarn', 'bun']);
  });

  it('keeps any other code as one block', () => {
    expect(packageCommands('pnpm add a')).toBeNull();
    expect(packageCommands('npm install a\nnpm run dev')).toBeNull();
    expect(blocks(body(fence('bash', 'npm install a')))[0].commands).toEqual(packageCommands('npm install a'));
  });

  it('names every block and every tab list of a page apart', () => {
    const tabs = ':::code-tabs\n\n:::tab value="cli" label="Command"\n\n```bash\nnpx a\n```\n\n:::\n\n:::tab value="manual" label="Manual"\n\n```ts title="a.ts"\na;\n```\n\n:::\n\n:::\n\n';
    const nodes = body(tabs + tabs + fence('ts title="a.ts"', 'b;'));
    expect(blocks(nodes).map((block) => block.label)).toEqual(['code 1', 'code 2, a.ts', 'code 3', 'code 4, a.ts', 'code 5, a.ts']);
    expect(nodes.flatMap((node) => (node.type === 'code-tabs' ? node.label : []))).toEqual(['Command or Manual, tabs 1', 'Command or Manual, tabs 2']);
  });

  it.each([
    [fence('rust', 'fn main() {}'), ': the fence ```rust: no highlighter is loaded for the language "rust"'],
    [fence('ts {0}', 'a;'), ' marks lines with numbers and ranges, such as {2,4-6}, got {0}'],
    [fence('ts {3}', 'a;\nb;'), ' marks line 3, and the code has 2 lines'],
    ['::source name="no-such-item"\n', ':5: ::source names "no-such-item", and projects/registry/styles/ui-sdk-t0/ui/no-such-item/no-such-item.ts does not exist'],
    ['::source name="button" maxLines="0"\n', ':5: ::source takes maxLines as a whole number above 0, got "0"'],
    ['::source title="a.ts"\n', ':5: ::source needs name="..."'],
  ])('fails on %j', (text, message) => {
    expect(() => body(text)).toThrow(message);
    expect(() => body(text)).toThrow(`${CONTENT_DIR}/theming.md`);
  });
});

describe('a page outside the sidebar', () => {
  it('is built from the "unlisted" list of meta.json, with a placeholder until its file exists', () => {
    expect(meta.unlisted).toEqual(['directory', 'known-issues']);
    const directory = page('directory');
    expect([directory.url, directory.title, directory.previous, directory.next]).toEqual(['/docs/directory', 'Directory', null, null]);
    expect(directory.nodes).toEqual([{ type: 'html', html: '<p>The page is planned. Its content has not been written.</p>' }]);
    expect(docs.tree.flatMap((section) => section.pages).map((entry) => entry.slug)).not.toContain('directory');
    expect(docs.pages.flatMap((entry) => [entry.previous?.slug, entry.next?.slug])).not.toContain('directory');
  });

  it('is built from its file once that exists', () => {
    const written = compile([stub('directory.md', 'Registry Directory')]).pages.filter((entry) => entry.slug === 'directory');
    expect(written.map((entry) => [entry.title, entry.description, entry.nodes])).toEqual([['Registry Directory', 'About Registry Directory.', []]]);
  });

  it('refuses a slug that is listed and unlisted, and a list that is not one', () => {
    const sections = '"sections": [{ "id": "a", "title": "A", "pages": ["x"] }]';
    expect(() => parseMeta(`{ ${sections}, "unlisted": ["x"] }`)).toThrow(`${CONTENT_DIR}/meta.json: the slug "x" is listed twice`);
    expect(() => parseMeta(`{ ${sections}, "unlisted": "y" }`)).toThrow('"unlisted" is a list of slugs');
    expect(parseMeta(`{ ${sections} }`).unlisted).toEqual([]);
  });
});

describe('what the generator touches', () => {
  it('writes only under a folder that git ignores', () => {
    const ignored = execFileSync('git', ['check-ignore', `${GENERATED_DIR}/index.ts`, `${GENERATED_DIR}/pages/installation.ts`], { cwd: ROOT, encoding: 'utf8' });
    expect(ignored.trim().split('\n')).toHaveLength(2);
  });

  it('keeps Shiki out of the docs app: the code the docs render imports no highlighter, and a page module imports only its type', () => {
    const DOCS = 'projects/docs/src/app/docs';
    const sources = (readdirSync(join(ROOT, DOCS), { recursive: true }) as string[]).filter(
      (path) => path.endsWith('.ts') && !path.endsWith('.spec.ts') && !path.startsWith('generated'),
    );
    expect(sources).toEqual(expect.arrayContaining(['code/code-figure.ts', 'code/code-command.ts', 'layout/nodes/doc-nodes.ts']));
    const HIGHLIGHTER = /['"](?:shiki(?:\/[^'"]*)?|@shikijs\/[^'"]*|@\/lib\/highlighter|[^'"]*use-highlighted-code)['"]/;
    const importing = sources.filter((path) => HIGHLIGHTER.test(readFileSync(join(ROOT, DOCS, path), 'utf8')));
    expect(importing).toEqual([]);
    for (const [path, text] of renderDocs(docs)) {
      if (!path.startsWith('pages/')) continue;
      const imports = text.split('\n').filter((line) => /^\s*import\b|\bimport\(/.test(line));
      expect(imports, path).toEqual(["import type { DocPage } from '../../content/types';"]);
    }
  });
});
