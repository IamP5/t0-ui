import { ANYWHERE, part, type Confirmed, type Mutation, type Root, type TemplateNoText } from '../model';

const FILE = 'navigation-menu/navigation-menu.ts';

const link = part(FILE, 'NavigationMenuLink');
// A content shows in the viewport. With `data-viewport="false"` on the menu it draws its own surface.
const content = part(FILE, 'NavigationMenuContent', { slot: 'navigation-menu-content', children: [link] });

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'NavigationMenu', {
      children: [
        part(FILE, 'NavigationMenuTrigger'),
        link,
        content,
        part(FILE, 'NavigationMenuViewport', { children: [content] }),
      ],
    }),
    on: ANYWHERE,
  },
];

export const templateNoText: readonly TemplateNoText[] = [
  { file: FILE, cls: 'NavigationMenuIndicator', raw: 'bg-border', why: 'the arrow under the open trigger, a shape with no text' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'NavigationMenuViewport text at 40% opacity',
    file: FILE,
    find: 'bg-popover text-popover-foreground shadow ring-1',
    replace: 'bg-popover text-popover-foreground/40 shadow ring-1',
    expect: 'NEW',
  },
  {
    name: 'a hovered NavigationMenuTrigger draws the primary color under its label',
    file: FILE,
    find: 'transition-all outline-none hover:bg-muted focus:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-1 data-disabled:pointer-events-none',
    replace: 'transition-all outline-none hover:bg-primary focus:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-1 data-disabled:pointer-events-none',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'cacbd383de9b', commit: '2d63d02' };
