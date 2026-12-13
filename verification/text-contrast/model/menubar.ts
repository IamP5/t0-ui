import {
  ANYWHERE,
  PAGE,
  part,
  type Confirmed,
  type Mutation,
  type NoText,
  type Part,
  type Root,
} from '../model';

const FILE = 'menubar/menubar.ts';

const items: readonly Part[] = [
  part(FILE, 'MenubarItem', { children: [part(FILE, 'MenubarShortcut')] }),
  part(FILE, 'MenubarCheckboxItem'),
  part(FILE, 'MenubarRadioItem'),
  part(FILE, 'MenubarSubTrigger'),
  part(FILE, 'MenubarLabel'),
];

export const roots: readonly Root[] = [
  { ...part(FILE, 'Menubar', { children: [part(FILE, 'MenubarTrigger')] }), on: ANYWHERE },
  { ...part(FILE, 'MenubarContent', { children: items }), on: [PAGE] },
  { ...part(FILE, 'MenubarSubContent', { children: items }), on: [PAGE] },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'MenubarSeparator', member: 'classes', why: 'a 1px line' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'MenubarShortcut keeps its muted text on a highlighted item',
    file: FILE,
    find: 'text-muted-foreground group-focus/menubar-item:text-accent-foreground text-xs tracking-widest ms-auto group-focus/dropdown-menu-item:text-accent-foreground',
    replace: 'text-muted-foreground text-xs tracking-widest ms-auto',
    expect: 'NEW',
  },
  {
    // shadcn's class. It is why the highlighted destructive text differs from shadcn here.
    name: 'a highlighted destructive MenubarItem keeps plain text-destructive, as shadcn writes it',
    file: FILE,
    find: 'data-[variant=destructive]:focus:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)]',
    replace: 'data-[variant=destructive]:focus:text-destructive',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'c7e6ae577b6d', commit: 'abfe07d' };
