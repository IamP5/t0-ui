export interface Block {
  /** The registry item, and the name `/view/<name>` draws. */
  readonly name: string;
  /** The item's description in its `<name>.meta.json`. A spec holds the two together. */
  readonly description: string;
  /** The slugs of the categories it is listed under, as upstream's `_registry.ts` gives them. A block of the registry's own has one. */
  readonly categories: readonly string[];
  /** The height of its preview frame in px, upstream's `meta.iframeHeight`. 930 when absent. */
  readonly height?: number;
  /** True when `public/images/blocks` holds upstream's picture of it, which a screen under `lg` shows in place of a frame. */
  readonly picture?: boolean;
  /**
   * False for a block that is the registry's own. ui.shadcn.com has no picture to match, so `/view/<name>` draws it in
   * the stock preset and not in new-york-v4, and `scripts/gen-style-new-york-v4.ts` does not read its classes.
   */
  readonly upstream?: false;
}

/** Upstream's stored picture of a block: 2880 by 1800, from `public/r/styles/new-york/` of shadcn-ui/ui. */
export const picturePath = (name: string, scheme: 'light' | 'dark') => `/images/blocks/${name}-${scheme}.png`;

/** The blocks the page shows, in order. */
export const BLOCKS: readonly Block[] = [
  {
    name: 'dashboard-01',
    description: 'A dashboard with sidebar, charts and data table.',
    categories: ['dashboard'],
    height: 1000,
    picture: true,
  },
  {
    name: 'preview',
    description: 'A wall of cards that shows the components together: forms, charts, dialogs, menus and empty states.',
    categories: [],
  },
  {
    name: 'preview-02',
    description: 'A second wall of cards: finance, music and smart-home screens built from the components.',
    categories: [],
  },
  { name: 'sidebar-01', description: 'A simple sidebar with navigation grouped by section.', categories: ['sidebar', 'dashboard'], picture: true },
  { name: 'sidebar-02', description: 'A sidebar with collapsible sections.', categories: ['sidebar', 'dashboard'], picture: true },
  { name: 'sidebar-03', description: 'A sidebar with submenus.', categories: ['sidebar', 'dashboard'], picture: true },
  { name: 'sidebar-04', description: 'A floating sidebar with submenus.', categories: ['sidebar', 'dashboard'], picture: true },
  { name: 'sidebar-05', description: 'A sidebar with collapsible submenus.', categories: ['sidebar', 'dashboard'], picture: true },
  { name: 'sidebar-06', description: 'A sidebar with submenus as dropdowns.', categories: ['sidebar', 'dashboard'], picture: true },
  { name: 'sidebar-07', description: 'A sidebar that collapses to icons.', categories: ['sidebar', 'dashboard'], picture: true },
  { name: 'sidebar-08', description: 'An inset sidebar with secondary navigation.', categories: ['sidebar', 'dashboard'], picture: true },
  { name: 'sidebar-09', description: 'Collapsible nested sidebars.', categories: ['sidebar', 'dashboard'], picture: true },
  { name: 'sidebar-10', description: 'A sidebar in a popover.', categories: ['sidebar', 'dashboard'], picture: true },
  { name: 'sidebar-11', description: 'A sidebar with a collapsible file tree.', categories: ['sidebar', 'dashboard'], picture: true },
  { name: 'sidebar-12', description: 'A sidebar with a calendar.', categories: ['sidebar', 'dashboard'], picture: true },
  { name: 'sidebar-13', description: 'A sidebar in a dialog.', categories: ['sidebar', 'dashboard'], picture: true },
  { name: 'sidebar-14', description: 'A sidebar on the right.', categories: ['sidebar', 'dashboard'], picture: true },
  { name: 'sidebar-15', description: 'A left and right sidebar.', categories: ['sidebar', 'dashboard'], picture: true },
  { name: 'sidebar-16', description: 'A sidebar with a sticky site header.', categories: ['sidebar', 'dashboard'], picture: true },
  { name: 'login-01', description: 'A simple login form.', categories: ['authentication', 'login'], picture: true },
  { name: 'login-02', description: 'A two column login page with a cover image.', categories: ['authentication', 'login'], picture: true },
  { name: 'login-03', description: 'A login page with a muted background color.', categories: ['authentication', 'login'], picture: true },
  { name: 'login-04', description: 'A login page with form and image.', categories: ['authentication', 'login'], picture: true },
  { name: 'login-05', description: 'A simple email-only login page.', categories: ['authentication', 'login'], picture: true },
  { name: 'signup-01', description: 'A simple signup form.', categories: ['authentication', 'signup'] },
  { name: 'signup-02', description: 'A two column signup page with a cover image.', categories: ['authentication', 'signup'] },
  { name: 'signup-03', description: 'A signup page with a muted background color.', categories: ['authentication', 'signup'] },
  { name: 'signup-04', description: 'A signup page with form and image.', categories: ['authentication', 'signup'] },
  { name: 'signup-05', description: 'A simple signup form with social providers.', categories: ['authentication', 'signup'] },
];

export interface BlockCategory {
  readonly name: string;
  /** The route `/blocks/<slug>` that lists the category. */
  readonly slug: string;
}

/** Upstream's categories with a link in the nav, in its order. Its hidden ones, dashboard and authentication, have none. */
export const BLOCK_CATEGORIES: readonly BlockCategory[] = [
  { name: 'Sidebar', slug: 'sidebar' },
  { name: 'Login', slug: 'login' },
  { name: 'Signup', slug: 'signup' },
];

export const findCategory = (slug: string): BlockCategory | undefined => BLOCK_CATEGORIES.find((category) => category.slug === slug);

/** Upstream's FEATURED_BLOCKS, in its order: what `/blocks` shows. */
export const FEATURED_BLOCKS: readonly string[] = ['dashboard-01', 'sidebar-07', 'sidebar-03', 'login-03', 'login-04'];

/** The featured blocks this port has, so the page draws before every one of them is ported. */
export const featuredBlocks = (): Block[] =>
  FEATURED_BLOCKS.flatMap((name) => BLOCKS.filter((block) => block.name === name));

/** The blocks of a category, in the order of `BLOCKS`. */
export const blocksIn = (slug: string): Block[] => BLOCKS.filter((block) => block.categories.includes(slug));

/** The CLI version every printed command pins, as scripts/registry-manifest.ts has it. */
const SHADCN_VERSION = '4.24.1';

export const installCommand = (name: string) => `npx shadcn@${SHADCN_VERSION} add @t0/${name}`;
