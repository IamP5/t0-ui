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
    // On any other row the class of MenubarItem for everything inside it colors the shortcut as well.
    name: 'MenubarShortcut keeps its muted text on a highlighted destructive item',
    file: FILE,
    // MenubarShortcut writes the rule of shadcn's DropdownMenuShortcut and its own. Both go.
    find: "cn('text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground ms-auto text-xs tracking-widest group-data-[variant=destructive]/dropdown-menu-item:group-focus/dropdown-menu-item:text-popover-foreground', 'text-muted-foreground group-focus/menubar-item:text-accent-foreground text-xs tracking-widest group-data-[variant=destructive]/menubar-item:group-focus/menubar-item:text-popover-foreground ms-auto')",
    replace:
      "cn('text-muted-foreground ms-auto text-xs tracking-widest', 'text-muted-foreground text-xs tracking-widest ms-auto')",
    expect: 'NEW',
  },
  {
    // shadcn's class. It is why the highlighted destructive text differs from shadcn here.
    name: 'a highlighted destructive MenubarItem keeps plain text-destructive, as shadcn writes it',
    file: FILE,
    // MenubarItem writes the rule of shadcn's DropdownMenuItem and then its own, which is the
    // one the `!` of the icon color ends. cn() keeps the later of two colors, so the break is there.
    find: 'data-[variant=destructive]:focus:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] data-[variant=destructive]:*:[svg]:text-destructive!',
    replace:
      'data-[variant=destructive]:focus:text-destructive data-[variant=destructive]:*:[svg]:text-destructive!',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '4f7621f8e3cf', commit: '55511186' };
