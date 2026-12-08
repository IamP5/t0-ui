import type { DocSection } from '../../docs/content/types';
import { NEW_PAGES } from '../../docs/layout/sidebar-nav';

export interface MobileNavLink {
  readonly url: string;
  readonly title: string;
  readonly isNew: boolean;
}

export interface MobileNavGroup {
  readonly id: string;
  readonly title: string;
  readonly links: readonly MobileNavLink[];
}

export interface MobileNavGroups {
  readonly menu: MobileNavGroup;
  readonly sections: MobileNavGroup;
  readonly tree: readonly MobileNavGroup[];
}

// Upstream mobile-nav.tsx's TOP_LEVEL_SECTIONS, by slug. It differs from the sidebar's list. A slug that meta.json does not plan is left out.
const SECTIONS: readonly { readonly name: string; readonly slug: string }[] = [
  { name: 'Introduction', slug: 'index' },
  { name: 'Components', slug: 'components' },
  { name: 'AI Elements', slug: 'ai-elements' },
  { name: 'Installation', slug: 'installation' },
  { name: 'Theming', slug: 'theming' },
  { name: 'CLI', slug: 'cli' },
  { name: 'RTL', slug: 'rtl' },
  { name: 'Skills', slug: 'skills' },
  { name: 'MCP Server', slug: 'mcp' },
  { name: 'Registry', slug: 'registry' },
  { name: 'Forms', slug: 'forms' },
  { name: 'Changelog', slug: 'changelog' },
];

/** The Menu group, the Sections group, then every section of the tree. Upstream's getPagesFromFolder drops only the components index. */
export function mobileNavGroups(tree: readonly DocSection[], navItems: readonly { readonly href: string; readonly label: string }[]): MobileNavGroups {
  const planned = new Map(tree.flatMap((section) => section.pages).map((page) => [page.slug, page]));
  return {
    menu: { id: 'menu', title: 'Menu', links: navItems.map((item) => ({ url: item.href, title: item.label, isNew: false })) },
    sections: {
      id: 'sections',
      title: 'Sections',
      links: SECTIONS.flatMap(({ name, slug }) => {
        const page = planned.get(slug);
        return page ? [{ url: page.url, title: name, isNew: NEW_PAGES.includes(slug) }] : [];
      }),
    },
    tree: tree.map((section) => ({
      id: section.id,
      title: section.title,
      links: section.pages
        .filter((page) => page.slug !== 'components')
        .map((page) => ({ url: page.url, title: page.title, isNew: NEW_PAGES.includes(page.slug) })),
    })),
  };
}
