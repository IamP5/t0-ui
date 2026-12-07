import { cn } from '@/lib/utils';

export const siteConfig = {
  name: 't0-ui',
  description:
    'Angular components in the shadcn style. Behavior and accessibility come from ui-sdk. You copy each component into your app and own the code from then on.',
  links: {
    // The repository has no public address yet. Set it here, and the header and footer follow.
    github: 'https://github.com/',
    uiSdk: 'https://ui-sdk.dev',
    shadcn: 'https://ui.shadcn.com',
  },
  navItems: [
    { href: '/', label: 'Home' },
    { href: '/docs/installation', label: 'Docs' },
    { href: '/docs/components', label: 'Components' },
    { href: '/blocks', label: 'Blocks' },
    { href: '/charts/area', label: 'Charts' },
    { href: '/docs/directory', label: 'Directory' },
    { href: '/typeset', label: 'Typeset' },
    { href: '/create', label: 'Create' },
  ],
} as const;

// The chrome is drawn in upstream's new-york-v4 style, whose buttons have a 6px radius and no border.
export const CHROME_BUTTON = cn('rounded-md border-0');
