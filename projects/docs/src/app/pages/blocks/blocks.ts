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
  {
    name: 'data-table-01',
    description: 'A table of orders that people sort, search, select and rearrange, with a floating bar of actions.',
    categories: ['application'],
    upstream: false,
  },
  {
    name: 'filters-01',
    description: 'A list with a search, chips, a price range and a bar that floats up while a filter is on.',
    categories: ['application'],
    upstream: false,
  },
  { name: 'notifications-01', description: 'A notification list with rows to swipe, tabs and an undo.', categories: ['application'], height: 720, upstream: false },
  {
    name: 'comments-01',
    description: 'A comment thread with replies, reactions and long comments cut to a few lines.',
    categories: ['application'],
    upstream: false,
  },
  {
    name: 'onboarding-01',
    description: 'A three-step setup for a new workspace: a profile, first goals and invites.',
    categories: ['application'],
    upstream: false,
  },
  {
    name: 'file-upload-01',
    description: 'A card with a drop zone and a list of uploads that show their progress.',
    categories: ['application'],
    upstream: false,
  },
  {
    name: 'user-menu-01',
    description: 'A site header with a theme switch and an account menu that holds the profile, the plan and a status.',
    categories: ['application'],
    height: 560,
    upstream: false,
  },
  {
    name: 'page-header-01',
    description: 'A page header with a breadcrumb, a title, actions and tabs.',
    categories: ['application'],
    upstream: false,
  },
  {
    name: 'cookie-consent-01',
    description: 'A cookie card that comes in from the bottom, with a switch for each kind of cookie.',
    categories: ['application'],
    upstream: false,
  },
  {
    name: 'hero-01',
    description: 'A hero with an announcement bar, a headline, two buttons and a product preview.',
    categories: ['marketing'],
    upstream: false,
  },
  {
    name: 'cta-01',
    description: 'A call-to-action band whose headline and buttons enter as it scrolls into view.',
    categories: ['marketing'],
    height: 360,
    upstream: false,
  },
  {
    name: 'pricing-01',
    description: 'Three plans with a switch between monthly and yearly prices.',
    categories: ['marketing'],
    height: 800,
    upstream: false,
  },
  {
    name: 'comparison-01',
    description: 'A feature comparison table with a sticky header and a switch that keeps only the differences.',
    categories: ['marketing'],
    upstream: false,
  },
  {
    name: 'logo-cloud-01',
    description: 'A strip of customer logos that moves, with a button that pauses it.',
    categories: ['marketing'],
    height: 240,
    upstream: false,
  },
  {
    name: 'stats-01',
    description: 'Four metric cards with a number that counts up, its trend and a sparkline.',
    categories: ['marketing'],
    upstream: false,
  },
  { name: 'faq-01', description: 'Frequently asked questions in an accordion, with a way to ask your own.', categories: ['marketing'], upstream: false },
  {
    name: 'blog-01',
    description: 'A grid of posts with a large one on top. Cards lift on hover and come in as you scroll.',
    categories: ['marketing'],
    upstream: false,
  },
  {
    name: 'changelog-01',
    description: 'Releases on a timeline that draws as you scroll, with a badge for each kind of change.',
    categories: ['marketing'],
    upstream: false,
  },
  {
    name: 'contact-01',
    description: 'A contact form beside the other ways to reach you, with a button that says when the message is sent.',
    categories: ['marketing'],
    height: 860,
    upstream: false,
  },
  {
    name: 'newsletter-01',
    description: 'An email field with its button inside, and a line below that says where the confirmation went.',
    categories: ['marketing'],
    height: 520,
    upstream: false,
  },
  {
    name: 'chart-brush-01',
    description: 'An area chart with a brush that selects the days it shows.',
    categories: ['charts'],
    height: 660,
    upstream: false,
  },
  {
    name: 'chart-waffle-01',
    description: 'A waffle chart of 100 squares that shows the shares of a total, with the numbers in a table.',
    categories: ['charts'],
    upstream: false,
  },
  {
    name: 'chart-slope-01',
    description: 'A slope chart that compares several values between two periods, with one line in focus.',
    categories: ['charts'],
    upstream: false,
  },
  {
    name: 'header-01',
    description: 'A sticky site header with a navigation menu, a theme switch and a sheet for phones.',
    categories: ['navigation'],
    upstream: false,
  },
  {
    name: 'footer-01',
    description: 'A site footer with link columns, a newsletter field and the legal links.',
    categories: ['navigation'],
    height: 720,
    upstream: false,
  },
  {
    name: 'chat-01',
    description: 'A chat with an assistant: messages that enter, dots while it writes, an answer that streams and a field with mentions.',
    categories: ['ai'],
    height: 720,
    upstream: false,
  },
];

export interface BlockCategory {
  readonly name: string;
  /** The route `/blocks/<slug>` that lists the category. */
  readonly slug: string;
}

/**
 * Upstream's categories with a link in the nav, in its order, and then those of the registry's own blocks. Upstream's
 * hidden ones, dashboard and authentication, have none.
 */
export const BLOCK_CATEGORIES: readonly BlockCategory[] = [
  { name: 'Sidebar', slug: 'sidebar' },
  { name: 'Login', slug: 'login' },
  { name: 'Signup', slug: 'signup' },
  { name: 'Application', slug: 'application' },
  { name: 'Marketing', slug: 'marketing' },
  { name: 'Chart', slug: 'charts' },
  { name: 'Navigation', slug: 'navigation' },
  { name: 'AI', slug: 'ai' },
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
