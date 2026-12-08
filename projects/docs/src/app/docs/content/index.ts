// The runtime side of the docs content: the page tree and a lookup from a route to its page.
// Import this file with a dynamic import() from a route, so the tree loads with the docs and not with the shell.
import { docPages, docsTree } from '../generated';
import type { DocLink, DocPage, DocSection } from './types';

export type * from './types';
export { docsTree };

/** The slug of the route under `/docs`: `[]` is `index`, and `components`, `button` is `components/button`. */
export function docSlug(segments: readonly { readonly path: string }[]): string {
  return segments.map((segment) => segment.path).join('/') || 'index';
}

/** The written pages by slug, each loaded in its own chunk. A spec passes its own to these functions. */
export type DocPages = Readonly<Record<string, () => Promise<DocPage>>>;

/** Loads the data of one page in its own chunk. Resolves to null when no page has the slug. */
export async function loadDocPage(slug: string, pages: DocPages = docPages): Promise<DocPage | null> {
  return Object.hasOwn(pages, slug) ? pages[slug]() : null;
}

/** The link of a page that meta.json plans, written or not. */
export function findDocLink(slug: string, tree: readonly DocSection[] = docsTree): DocLink | undefined {
  return tree.flatMap((section) => section.pages).find((page) => page.slug === slug);
}
