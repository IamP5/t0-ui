import { PAGE, part, type Confirmed, type Mutation, type NoText, type Part, type Root } from '../model';
import { BUTTON } from './button';

const FILE = 'sidebar/sidebar.ts';

// With a highlight in its menu a button drops its own background and sits on the highlight.
const HIGHLIGHT = [{ when: 'data-highlight-target', cls: 'SidebarMenuHighlight', member: 'classes' }] as const;

// What an app puts in the panel. Every one inherits `text-sidebar-foreground` and sits on
// `bg-sidebar`. BUTTON is there because a header or a footer often holds a Button.
const PANEL: readonly Part[] = [
  part(FILE, 'SidebarGroupLabel'),
  part(FILE, 'SidebarGroupAction'),
  part(FILE, 'SidebarMenuButton', { under: HIGHLIGHT }),
  part(FILE, 'SidebarMenuAction'),
  part(FILE, 'SidebarMenuBadge'),
  part(FILE, 'SidebarMenuSubButton', { under: HIGHLIGHT }),
  part(FILE, 'SidebarInput'),
  part(FILE, 'SidebarTrigger'),
  BUTTON,
];

export const roots: readonly Root[] = [
  // The desktop forms. With `collapsible="none"` the host is the panel. Otherwise the host sets the
  // text color and the inner element the background.
  {
    ...part(FILE, 'Sidebar', {
      children: [...PANEL, part(FILE, 'Sidebar', { member: 'innerClasses', children: PANEL })],
    }),
    on: [PAGE],
  },
  // The sheet a narrow viewport gets.
  { ...part(FILE, 'Sidebar', { member: 'sheetClasses', children: PANEL }), on: [PAGE] },
  { ...part(FILE, 'SidebarInset', { children: [part(FILE, 'SidebarTrigger')] }), on: [PAGE] },
];

export const noText: readonly NoText[] = [
  {
    file: FILE,
    cls: 'SidebarProvider',
    member: 'classes',
    why: 'the frame around an inset panel. The panel and the inset each draw their own background over it',
  },
  { file: FILE, cls: 'Sidebar', member: 'gapClasses', why: 'an empty spacer that keeps the width of the fixed panel' },
  { file: FILE, cls: 'SidebarRail', member: 'classes', why: 'a pointer strip along the edge that holds no text' },
  { file: FILE, cls: 'SidebarSeparator', member: 'classes', why: 'a 1px line' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'SidebarMenuBadge text at 50% opacity',
    file: FILE,
    find: 'text-sidebar-foreground peer-hover/menu-button:text-sidebar-accent-foreground',
    replace: 'text-sidebar-foreground/50 peer-hover/menu-button:text-sidebar-accent-foreground',
    expect: 'NEW',
  },
  {
    name: 'the active SidebarMenuSubButton draws its label in the accent color itself',
    file: FILE,
    find: 'data-active:text-sidebar-accent-foreground h-7',
    replace:
      'data-active:text-sidebar-accent h-7',
    expect: 'NEW',
  },
  {
    name: 'SidebarGroupLabel names a text color that is not a theme token',
    file: FILE,
    find: 'text-sidebar-foreground/70',
    replace: 'text-brand',
    expect: 'OUT OF STEP',
  },
  {
    name: 'the SidebarMenuHighlight is drawn in the color of the label on it',
    file: FILE,
    find: "'-z-10 bg-sidebar-accent has",
    replace: "'-z-10 bg-sidebar-accent-foreground has",
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '240e6692e069', commit: '55511186' };
