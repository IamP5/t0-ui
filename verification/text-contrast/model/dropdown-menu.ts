import {
  PAGE,
  part,
  type Confirmed,
  type Mutation,
  type NoText,
  type Part,
  type Root,
} from '../model';

const FILE = 'dropdown-menu/dropdown-menu.ts';

const items: readonly Part[] = [
  part(FILE, 'MenuItem', { children: [part(FILE, 'MenuShortcut')] }),
  part(FILE, 'MenuCheckboxItem'),
  part(FILE, 'MenuRadioItem'),
  part(FILE, 'MenuSubTrigger'),
  part(FILE, 'MenuGroupLabel'),
];

export const roots: readonly Root[] = [
  { ...part(FILE, 'MenuContent', { children: items }), on: [PAGE] },
  { ...part(FILE, 'MenuSubContent', { children: items }), on: [PAGE] },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'MenuSeparator', member: 'classes', why: 'a 1px line' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'MenuShortcut keeps its muted text on a highlighted item',
    file: FILE,
    find: ' group-focus/dropdown-menu-item:text-accent-foreground',
    replace: '',
    expect: 'NEW',
  },
  {
    // shadcn's class. It is why the highlighted destructive text differs from shadcn here.
    name: 'a highlighted destructive MenuItem keeps plain text-destructive, as shadcn writes it',
    file: FILE,
    find: 'data-[variant=destructive]:focus:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)]',
    replace: 'data-[variant=destructive]:focus:text-destructive',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'b0cc4904bd36', commit: 'a4a3000' };
