import {
  PAGE,
  part,
  type Confirmed,
  type Mutation,
  type NoText,
  type Part,
  type Root,
} from '../model';

const FILE = 'context-menu/context-menu.ts';

const items: readonly Part[] = [
  part(FILE, 'ContextMenuItem', { children: [part(FILE, 'ContextMenuShortcut')] }),
  part(FILE, 'ContextMenuCheckboxItem'),
  part(FILE, 'ContextMenuRadioItem'),
  part(FILE, 'ContextMenuSubTrigger'),
  part(FILE, 'ContextMenuLabel'),
];

export const roots: readonly Root[] = [
  { ...part(FILE, 'ContextMenuContent', { children: items }), on: [PAGE] },
  { ...part(FILE, 'ContextMenuSubContent', { children: items }), on: [PAGE] },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'ContextMenuSeparator', member: 'classes', why: 'a 1px line' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'ContextMenuShortcut keeps its muted text on a highlighted item',
    file: FILE,
    find: ' group-focus/context-menu-item:text-accent-foreground',
    replace: '',
    expect: 'NEW',
  },
  {
    // shadcn's class. It is why the highlighted destructive text differs from shadcn here.
    name: 'a highlighted destructive ContextMenuItem keeps plain text-destructive, as shadcn writes it',
    file: FILE,
    find: 'data-[variant=destructive]:focus:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)]',
    replace: 'data-[variant=destructive]:focus:text-destructive',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '7d0c1aa7ff84', commit: 'a4a3000' };
