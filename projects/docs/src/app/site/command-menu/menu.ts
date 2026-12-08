import { docsTree } from '../../docs/generated';
import { siteConfig } from '../config';
import { PALETTES } from './colors';

/** What a command does when it runs: go to a page, or copy a color. */
export type MenuItem =
  | {
      readonly kind: 'page' | 'component';
      /** What filtering matches with the keywords, and what the command reports when it runs. Unique in the menu. */
      readonly value: string;
      readonly label: string;
      readonly keywords: string[];
      readonly href: string;
      /** What Cmd+C copies while the command is highlighted, or '' for nothing. */
      readonly copy: string;
    }
  | {
      readonly kind: 'color';
      readonly value: string;
      readonly label: string;
      readonly keywords: string[];
      readonly oklch: string;
      readonly copy: string;
    };

export interface MenuGroup {
  readonly heading: string;
  /** Upstream pads the headings of its color groups less at the bottom. */
  readonly colors: boolean;
  readonly items: readonly MenuItem[];
}

function page(group: string, label: string, href: string): MenuItem {
  const component = href.includes('/components/');
  return {
    kind: component ? 'component' : 'page',
    value: `${group} ${label}`,
    label,
    keywords: component ? ['component'] : [],
    href,
    copy: component ? `pnpm dlx shadcn@latest add @t0/${href.split('/').pop()}` : '',
  };
}

const capitalize = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);

// Upstream's order: the nav, then each docs section, then each color palette.
export const MENU: readonly MenuGroup[] = [
  {
    heading: 'Pages',
    colors: false,
    items: siteConfig.navItems.map(
      ({ href, label }): MenuItem => ({
        kind: 'page',
        value: `Navigation ${label}`,
        label,
        keywords: ['nav', 'navigation', label.toLowerCase()],
        href,
        copy: '',
      }),
    ),
  },
  ...docsTree.map((section) => ({
    heading: section.title,
    colors: false,
    items: section.pages.filter((link) => link.url !== '/docs/components').map((link) => page(section.title, link.title, link.url)),
  })),
  ...PALETTES.map(([name, colors]) => ({
    heading: capitalize(name),
    colors: true,
    items: colors.map(([scale, lch]): MenuItem => {
      const className = `${name}-${scale}`;
      return { kind: 'color', value: className, label: className, keywords: ['color', name, className], oklch: `oklch(${lch})`, copy: className };
    }),
  })),
].filter((group) => group.items.length > 0);

export const MENU_ITEMS: ReadonlyMap<string, MenuItem> = new Map(MENU.flatMap((group) => group.items).map((item) => [item.value, item]));

/** Upstream's filter: the text appears in the value or a keyword, in any case. */
export function matches(item: { readonly value: string; readonly keywords?: readonly string[] }, query: string): boolean {
  return `${item.value} ${item.keywords?.join(' ') ?? ''}`.toLowerCase().includes(query.toLowerCase());
}
