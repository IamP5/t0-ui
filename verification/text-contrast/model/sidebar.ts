import { PAGE, part, type Confirmed, type Mutation, type NoText, type Part, type Root } from '../model';
import { BUTTON } from './button';

const FILE = 'sidebar/sidebar.ts';

// What an app puts in the panel. Every one inherits `text-sidebar-foreground` and sits on
// `bg-sidebar`. BUTTON is there because a header or a footer often holds a Button.
const PANEL: readonly Part[] = [
  part(FILE, 'SidebarGroupLabel'),
  part(FILE, 'SidebarGroupAction'),
  part(FILE, 'SidebarMenuButton'),
  part(FILE, 'SidebarMenuAction'),
  part(FILE, 'SidebarMenuBadge'),
  part(FILE, 'SidebarMenuSubButton'),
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
    find: 'rounded-md px-1 text-xs font-medium text-sidebar-foreground tabular-nums',
    replace: 'rounded-md px-1 text-xs font-medium text-sidebar-foreground/50 tabular-nums',
    expect: 'NEW',
  },
  {
    name: 'the active SidebarMenuSubButton draws its label in the accent color itself',
    file: FILE,
    find: 'data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 data-[size=md]:text-sm',
    replace:
      'data-active:bg-sidebar-accent data-active:text-sidebar-accent data-disabled:pointer-events-none data-disabled:opacity-50 data-[size=md]:text-sm',
    expect: 'NEW',
  },
  {
    name: 'SidebarGroupLabel names a text color that is not a theme token',
    file: FILE,
    find: 'px-2 text-xs font-medium text-sidebar-foreground/70 ring-sidebar-ring',
    replace: 'px-2 text-xs font-medium text-brand ring-sidebar-ring',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'cb35ef2677df', commit: '4f8baa2' };
