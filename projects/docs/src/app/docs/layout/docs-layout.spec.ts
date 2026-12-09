// The docs layout as a reader and an agent meet it: the sidebar, the title block, the body, the
// previous and next links and the table of contents, around a fixture page and around real content.
import '../../../testing/jsdom';
import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { checkAgentReady, probeBridge, type AgentReadyMeta } from '../../../../../registry/testing/agent';
import { routes } from '../../app.routes';
import { docsTree } from '../content';
import type { DocLink, DocPage as DocPageData, DocSection } from '../content/types';
import { docPages } from '../generated';
import { DocsLayout } from './docs-layout';
import { DocsArticle, DocsPage, resolveDocView, type DocView } from './docs-page';
import { scaled } from '../../../../../registry/testing/timeouts';

// Each test pays for its lazy imports, which take over 5s when other suites run beside it.
const TIMEOUT_MS = scaled(20_000);

// One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
const bridge = probeBridge();

const page: DocPageData = {
  slug: 'fixture',
  url: '/docs/fixture',
  title: 'Fixture',
  description: 'A page with every kind of node.',
  links: { doc: null, api: null },
  nodes: [
    { type: 'html', html: '<p>Lead paragraph.</p><h2 id="usage">Usage</h2><p>Import it.</p><h3 id="sizes">Sizes</h3><p>Three sizes.</p>' },
    {
      type: 'code',
      code: { lang: 'ts', text: 'const answer = 42;', lines: ['const answer = 42;'] },
      title: null,
      lineNumbers: false,
      highlight: [],
      collapsed: false,
      maxLines: null,
      commands: null,
      label: 'code 1',
    },
    { type: 'code-tabs', label: 'Command', tabs: [{ value: 'cli', label: 'Command', nodes: [{ type: 'html', html: '<p>Run it.</p>' }] }] },
    { type: 'steps', steps: [{ title: 'First', id: null, nodes: [{ type: 'html', html: '<p>Do this.</p>' }] }] },
    { type: 'callout', variant: 'info', title: null, className: null, icon: null, nodes: [{ type: 'html', html: '<p>Mind this.</p>' }] },
    { type: 'table', columns: [{ html: 'Prop', align: null }], rows: [['variant']] },
    { type: 'html', html: '<h2 id="api-reference">API Reference</h2><h5 id="deep">Deep</h5>' },
  ],
  headings: [
    { id: 'usage', depth: 2, text: 'Usage' },
    { id: 'sizes', depth: 3, text: 'Sizes' },
    { id: 'api-reference', depth: 2, text: 'API Reference' },
    { id: 'deep', depth: 5, text: 'Deep' },
  ],
  toc: [],
  previous: { slug: 'installation', url: '/docs/installation', title: 'Installation' },
  next: { slug: 'theming', url: '/docs/theming', title: 'Theming' },
  markdown: '# Fixture\n\nA page with every kind of node.\n',
};

@Component({ imports: [DocsArticle], template: `<docs-article [view]="view" />` })
class FixturePage {
  readonly view: DocView = { kind: 'page', page };
}

@Component({ imports: [DocsArticle], template: `<docs-article [view]="view" />` })
class BarePage {
  readonly view: DocView = { kind: 'page', page: { ...page, nodes: [{ type: 'html', html: '<p>Only prose.</p>' }], headings: [], previous: null, next: null } };
}

// The view resolveDocView finds for the route, drawn by the article every docs route draws.
@Component({ imports: [DocsArticle], template: `<docs-article [view]="view" />` })
class ResolvedPage {
  readonly view: DocView = inject(ActivatedRoute).snapshot.data['view'];
}

// A planned page that no page file will ever back: this spec's own tree lists it.
const unwritten = { slug: 'components/unwritten', url: '/docs/components/unwritten', title: 'Unwritten' };
const plannedTree: readonly DocSection[] = [{ id: 'components', title: 'Components', pages: [unwritten] }];

// The routes of the app read the generated content, so a test of them edits it for its own run:
// `edit` changes it and returns what puts it back. The tests then hold whichever pages are written.
async function withContent(edit: () => () => void, run: () => Promise<void>): Promise<void> {
  const undo = edit();
  try {
    await run();
  } finally {
    undo();
  }
}

// The planned page above, listed in the generated tree as a component with no demo and no file.
const planUnwritten = () => {
  const pages = docsTree.find((section) => section.id === 'components')!.pages as DocLink[];
  pages.push(unwritten);
  return () => void pages.splice(pages.indexOf(unwritten), 1);
};

// The button has a demo. With its page file taken away, it is a component with a demo and no file.
const unwriteButton = () => {
  const pages = docPages as Record<string, () => Promise<DocPageData>>;
  const button = pages['components/button']!;
  delete pages['components/button'];
  return () => void (pages['components/button'] = button);
};

async function open(url: string): Promise<{ harness: RouterTestingHarness; root: HTMLElement }> {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        {
          path: 'docs',
          component: DocsLayout,
          resolve: { tree: () => docsTree },
          children: [
            { path: 'fixture', component: FixturePage },
            { path: 'bare', component: BarePage },
            {
              path: unwritten.url.slice('/docs/'.length),
              component: ResolvedPage,
              resolve: { view: () => resolveDocView(unwritten.slug, { tree: plannedTree, pages: {} }) },
            },
            { path: '**', component: DocsPage },
          ],
        },
      ]),
    ],
  });
  const harness = await RouterTestingHarness.create(url);
  await harness.fixture.whenStable();
  harness.detectChanges();
  return { harness, root: harness.fixture.nativeElement as HTMLElement };
}

const text = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, ' ').trim();
const frame = (root: HTMLElement) => root.querySelector('[data-slot="sidebar-wrapper"] [data-slot="docs"]');

describe('the docs layout', () => {
  beforeEach(() => sessionStorage.clear());

  it('is agent-ready: an agent finds every control of the layout by a name of its own', { timeout: TIMEOUT_MS }, async ({ task }) => {
    const { harness } = await open('/docs/fixture');
    const ready = await checkAgentReady(bridge, harness.fixture, 'docs layout');
    const meta: AgentReadyMeta = {
      kind: 'K5',
      proof: false,
      summary:
        `K5 docs layout: ${ready.entries} entries of the bridge, ${ready.probes} steps sent by label, one for each action an entry offers and each refused before it ran, ` +
        `${ready.natives} native interactive elements, and ${ready.claimed} other elements that act as a control. First render in jsdom of the sidebar with the whole page tree ` +
        'around a fixture page that has a title block, every node type, previous and next, and a table of contents. ' +
        (ready.failures.length ? `${ready.failures.length} failed.` : 'Every entry has a name that means it alone, and every one of those elements is a ui-sdk part.'),
      failures: ready.failures,
    };
    (task.meta as { t0?: AgentReadyMeta }).t0 = meta;
    expect(ready.failures, meta.summary).toEqual([]);
    expect(ready.natives).toBeGreaterThan(80);
  });

  it('names its three navigation landmarks', async () => {
    const { root } = await open('/docs/fixture');
    expect([...root.querySelectorAll('nav')].map((nav) => nav.getAttribute('aria-label'))).toEqual(['Docs', 'Previous and next page', 'On This Page']);
  });

  it('puts the sidebar and the page where the parity regions look for them', async () => {
    const { root } = await open('/docs/fixture');
    expect(root.querySelector('[data-slot=sidebar-wrapper]:has([data-slot=docs]) > [data-slot=sidebar]')).not.toBeNull();
    expect(root.querySelector('[data-slot=docs] div:has(> div > .docs-nav) > p')?.textContent).toBe(page.description);
    expect(root.querySelector('[data-slot=docs] > div + div nav')?.getAttribute('aria-label')).toBe('On This Page');
    expect(root.querySelector('.typeset')?.textContent).toContain('Lead paragraph.');
  });

  it('marks the section and the page of the route as active, and moves the mark when the route changes', async () => {
    const { harness, root } = await open('/docs/components/button');
    const active = () => [...root.querySelectorAll('[data-docs-sidebar-content] a[data-active]')].map((link) => [text(link), link.getAttribute('aria-current')]);
    expect(active()).toEqual([
      ['Components', 'page'],
      ['Button', 'page'],
    ]);
    await harness.navigateByUrl('/docs/installation');
    harness.detectChanges();
    expect(active()).toEqual([
      ['Installation', 'page'],
      ['Installation', 'page'],
    ]);
    expect(JSON.parse(sessionStorage.getItem('docs-sidebar-scroll')!)).toEqual({ pathname: '/docs/installation', scrollTop: 0 });
  });

  it('shows a dot on a new page', async () => {
    const { root } = await open('/docs/fixture');
    const marked = [...root.querySelectorAll('[data-docs-sidebar-content] a')].filter((link) => link.querySelector('[title="New"]'));
    expect(marked.map(text)).toEqual(['Code Block', 'Trace']);
  });

  it('links the title block and the bottom of the page to the previous and the next page', async () => {
    const { root } = await open('/docs/fixture');
    const hrefs = (scope: string) => [...root.querySelectorAll(`${scope} a`)].map((link) => [link.getAttribute('aria-label'), link.getAttribute('href')]);
    expect(text(root.querySelector('h1'))).toBe('Fixture');
    expect(hrefs('.docs-nav')).toEqual([
      ['Previous page', '/docs/installation'],
      ['Next page', '/docs/theming'],
    ]);
    expect(hrefs('nav[aria-label="Previous and next page"]')).toEqual([
      ['Previous: Installation', '/docs/installation'],
      ['Next: Theming', '/docs/theming'],
    ]);
    expect([...root.querySelectorAll('nav[aria-label="Previous and next page"] a')].map(text)).toEqual(['Installation', 'Theming']);
  });

  it('lists the headings down to depth 4 in the table of contents, each linked to its heading', async () => {
    const { root } = await open('/docs/fixture');
    const links = [...root.querySelectorAll('nav[aria-label="On This Page"] a')];
    expect(links.map((link) => [text(link), link.getAttribute('href'), link.getAttribute('data-depth')])).toEqual([
      ['Usage', '/docs/fixture#usage', '2'],
      ['Sizes', '/docs/fixture#sizes', '3'],
      ['API Reference', '/docs/fixture#api-reference', '2'],
    ]);
    for (const link of links) expect(root.querySelector(`#${link.getAttribute('href')!.split('#')[1]}`)).not.toBeNull();
  });

  it('leaves the rail empty and draws no previous or next link for a page with no headings and no neighbours', async () => {
    const { root } = await open('/docs/bare');
    expect(root.querySelector('nav[aria-label="On This Page"]')).toBeNull();
    expect(root.querySelector('[data-slot=docs] > div + div')).not.toBeNull();
    expect(root.querySelectorAll('.docs-nav a, nav[aria-label="Previous and next page"] a').length).toBe(0);
  });

  it('lets an agent copy the page as markdown', async () => {
    const written: string[] = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (value: string) => void written.push(value) } });
    const { harness } = await open('/docs/fixture');
    const result = await bridge.agent.act({ steps: [{ ref: 'Copy Page', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    await harness.fixture.whenStable();
    expect(written).toEqual([page.markdown]);
  });
});

describe('a docs route', () => {
  it('shows a written page with its title block, its body and its table of contents', { timeout: TIMEOUT_MS }, async () => {
    const { root } = await open('/docs/installation');
    await vi.waitFor(() => expect(text(root.querySelector('h1'))).toBe('Installation'));
    expect(frame(root)).not.toBeNull();
    expect(root.querySelector('.typeset h2')?.id).toBe('use-create');
    expect(root.querySelector('.typeset pre')?.textContent).toContain('@angular/cli@22.3.0 new');
    expect(text(root.querySelector('nav[aria-label="On This Page"] a'))).toBe('Use Create');
    expect(root.querySelector('a[aria-label="Previous page"]')?.getAttribute('href')).toBe('/docs');
    expect(root.querySelector('a[aria-label="Next page"]')?.getAttribute('href')).toBe('/docs/components-json');
    expect(root.textContent).not.toContain('"type"');
  });

  it('starts the docs at /docs: its previous arrow is disabled, and the next one goes on to Installation', { timeout: TIMEOUT_MS }, async () => {
    const { root } = await open('/docs');
    await vi.waitFor(() => expect(text(root.querySelector('h1'))).toBe('Introduction'));
    expect(root.querySelectorAll('a[aria-label="Previous page"], a[aria-label^="Previous:"]').length).toBe(0);
    expect(root.querySelector<HTMLButtonElement>('button[aria-label="Previous page"]')?.disabled).toBe(true);
    expect(root.querySelector('a[aria-label="Next page"]')?.getAttribute('href')).toBe('/docs/installation');
    expect(root.querySelector('a[aria-label="Next: Installation"]')?.getAttribute('href')).toBe('/docs/installation');
  });

  it('says that a planned page is not written yet', { timeout: TIMEOUT_MS }, async () => {
    const { root } = await open(unwritten.url);
    await vi.waitFor(() => expect(text(root.querySelector('h1'))).toBe('Unwritten'));
    expect(frame(root)?.textContent).toContain('This page is not written yet.');
    expect(root.querySelector('nav[aria-label="On This Page"]')).toBeNull();
  });

  it('says that nothing is at an unknown path, inside the layout', { timeout: TIMEOUT_MS }, async () => {
    const { root } = await open('/docs/no/such-page');
    await vi.waitFor(() => expect(text(root.querySelector('h1'))).toBe('Page not found'));
    expect(frame(root)?.textContent).toContain('No docs page is at /docs/no/such-page.');
    expect(root.querySelector('[data-slot=docs] a')?.getAttribute('href')).toBe('/docs/installation');
    expect(root.querySelector('[data-docs-sidebar-content] a')).not.toBeNull();
  });

  it('sends a planned component that has no example yet to the not-written page, in the routes of the app', { timeout: TIMEOUT_MS }, () =>
    withContent(planUnwritten, async () => {
      TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
      const harness = await RouterTestingHarness.create(unwritten.url);
      const root = harness.fixture.nativeElement as HTMLElement;
      await vi.waitFor(() => expect(text(root.querySelector('[data-slot=docs] h1'))).toBe('Unwritten'));
      expect(frame(root)?.textContent).toContain('This page is not written yet.');
      expect(root.querySelector('[data-docs-sidebar-content] a[data-active][aria-label="Open the Unwritten page"]')).not.toBeNull();
    }));

  const openInApp = async (url: string): Promise<HTMLElement> => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const harness = await RouterTestingHarness.create(url);
    return harness.fixture.nativeElement as HTMLElement;
  };

  it('draws a component that has a page file as a docs page, with the base row over its first preview', { timeout: TIMEOUT_MS }, async () => {
    const root = await openInApp('/docs/components/button');
    await vi.waitFor(() => expect(root.querySelector('.typeset > [data-slot=component-preview]')).not.toBeNull());
    expect(text(root.querySelector('[data-slot=docs] h1'))).toBe('Button');
    expect(root.querySelector('[data-slot=docs] h1')?.closest('[docsTitleBlock]')?.textContent).toContain('Displays a button or a component that looks like a button.');
    const base = root.querySelector('.typeset > .not-typeset:first-child > a[data-active="true"]');
    expect(text(base)).toBe('UI SDK');
    expect(base?.getAttribute('href')).toBe('/docs/components/button');
    expect(root.querySelector('.typeset h2')?.id).toBe('installation');
    expect(text(root.querySelector('nav[aria-label="On This Page"] a'))).toBe('Installation');
    // The lab belongs to the example page.
    expect(root.querySelector('#lab-heading')).toBeNull();
  });

  it('keeps the example page for a component that has a demo and no page file', { timeout: TIMEOUT_MS }, () =>
    withContent(unwriteButton, async () => {
      const root = await openInApp('/docs/components/button');
      await vi.waitFor(() => expect(root.querySelector('#lab-heading')).not.toBeNull());
      expect(text(root.querySelector('[data-slot=docs] h1'))).toBe('Button');
    }));

  it('draws no page for a variant demo, which is an example and not a component', { timeout: TIMEOUT_MS }, async () => {
    const root = await openInApp('/docs/components/button-outline');
    await vi.waitFor(() => expect(text(root.querySelector('[data-slot=docs] h1'))).toBe('Component not found'));
    expect(root.querySelector('[data-slot=component-preview]')).toBeNull();
  });

  it('leaves the base row off a page that is not a component', { timeout: TIMEOUT_MS }, async () => {
    const { root } = await open('/docs/installation');
    await vi.waitFor(() => expect(text(root.querySelector('h1'))).toBe('Installation'));
    expect(root.querySelector('.typeset a[data-active]')).toBeNull();
  });
});
