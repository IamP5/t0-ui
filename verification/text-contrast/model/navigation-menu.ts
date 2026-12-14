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
    find: 'text-popover-foreground ring-foreground/10',
    replace: 'text-popover-foreground/40 ring-foreground/10',
    expect: 'NEW',
  },
  {
    name: 'a hovered NavigationMenuTrigger draws the primary color under its label',
    file: FILE,
    find: 'hover:bg-muted focus:bg-muted data-open:hover:bg-muted',
    replace: 'hover:bg-primary focus:bg-muted data-open:hover:bg-muted',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '85721fa64a97', commit: '55511186' };
