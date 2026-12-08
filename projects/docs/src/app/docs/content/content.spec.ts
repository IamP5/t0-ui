import { docSlug, docsTree, findDocLink, loadDocPage } from './index';
import type { DocSection } from './types';

// A planned page that no page file will ever back: the spec's own tree lists it.
const unwritten = { slug: 'components/unwritten', url: '/docs/components/unwritten', title: 'Unwritten' };
const tree: readonly DocSection[] = [{ id: 'components', title: 'Components', pages: [unwritten] }];

describe('docs content', () => {
  it('reads the slug from the route segments under /docs', () => {
    expect(docSlug([])).toBe('index');
    expect(docSlug([{ path: 'components' }, { path: 'button' }])).toBe('components/button');
  });

  it('loads a page that the tree lists', async () => {
    const link = docsTree.flatMap((section) => section.pages).find((page) => page.slug === 'installation');
    expect(link).toEqual({ slug: 'installation', url: '/docs/installation', title: 'Installation' });
    const page = await loadDocPage('installation');
    expect(page).toMatchObject(link!);
    expect(page!.nodes.length).toBeGreaterThan(0);
  });

  it('lists a planned page that has no file yet, and loads no page for it', async () => {
    expect(findDocLink(unwritten.slug, tree)).toEqual(unwritten);
    expect(await loadDocPage(unwritten.slug)).toBeNull();
    expect(findDocLink('no-such-page', tree)).toBeUndefined();
    expect(findDocLink('no-such-page')).toBeUndefined();
  });

  it('resolves to null for a slug with no page', async () => {
    expect(await loadDocPage('no-such-page')).toBeNull();
    expect(await loadDocPage('constructor')).toBeNull();
  });
});
