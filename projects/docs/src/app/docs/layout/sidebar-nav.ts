import type { DocSection } from '../content/types';

export interface SidebarItem {
  readonly url: string;
  readonly title: string;
  /** The accessible name. No other control of a docs page holds these words, so an agent's step names one link. */
  readonly label: string;
  readonly isNew: boolean;
  /** A section link is active on every page under it. A page link is active on its own page. */
  readonly matches: 'exact' | 'prefix';
}

export interface SidebarGroup {
  readonly id: string;
  readonly title: string;
  readonly items: readonly SidebarItem[];
}

// Upstream's TOP_LEVEL_SECTIONS, by slug. A slug that meta.json does not plan is left out.
const SECTIONS: readonly { readonly name: string; readonly slug: string }[] = [
  { name: 'Introduction', slug: 'index' },
  { name: 'Components', slug: 'components' },
  { name: 'AI Elements', slug: 'ai-elements' },
  { name: 'Installation', slug: 'installation' },
  { name: 'Theming', slug: 'theming' },
  { name: 'CLI', slug: 'cli' },
  { name: 'Typeset', slug: 'typeset' },
  { name: 'Skills', slug: 'skills' },
  { name: 'Registry', slug: 'registry' },
  { name: 'Changelog', slug: 'changelog' },
];
// Upstream's EXCLUDED_SECTIONS and EXCLUDED_PAGES. It also drops the components index and the AI Elements index from their groups.
const EXCLUDED_SECTIONS: readonly string[] = ['installation', 'dark-mode', 'changelog', 'rtl'];
const EXCLUDED_PAGES: readonly string[] = ['index', 'changelog', 'rtl', 'new', 'components', 'ai-elements'];
/** Upstream's PAGES_NEW, for the one base this site has. */
export const NEW_PAGES: readonly string[] = ['components/trace', 'components/code-block'];

// A pattern can share its title with a component, as Message does, so its name says which of the two it opens.
const pageLabel = (section: string, title: string) => (section === 'ai-elements' ? `Open the ${title} pattern page` : `Open the ${title} page`);

/** The Sections group, then one group for each section of the tree that upstream shows. */
export function sidebarGroups(tree: readonly DocSection[]): SidebarGroup[] {
  const planned = new Map(tree.flatMap((section) => section.pages).map((page) => [page.slug, page]));
  const sections: SidebarGroup = {
    id: 'sections',
    title: 'Sections',
    items: SECTIONS.flatMap(({ name, slug }): SidebarItem[] => {
      const page = planned.get(slug);
      if (!page) return [];
      return [{ url: page.url, title: name, label: `${name} section`, isNew: NEW_PAGES.includes(slug), matches: slug === 'index' ? 'exact' : 'prefix' }];
    }),
  };
  const groups = tree
    .filter((section) => !EXCLUDED_SECTIONS.includes(section.id))
    .map(
      (section): SidebarGroup => ({
        id: section.id,
        title: section.title,
        items: section.pages
          .filter((page) => !EXCLUDED_PAGES.includes(page.slug))
          .map((page) => ({ url: page.url, title: page.title, label: pageLabel(section.id, page.title), isNew: NEW_PAGES.includes(page.slug), matches: 'exact' })),
      }),
    )
    .filter((group) => group.items.length);
  return [sections, ...groups];
}

export function isActiveItem(item: SidebarItem, path: string): boolean {
  return item.matches === 'exact' ? path === item.url : path === item.url || path.startsWith(`${item.url}/`);
}
