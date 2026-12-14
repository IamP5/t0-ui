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

// With a MenubarContentHighlight the focused row drops its own background and sits on the highlight.
const under = [{ when: 'data-highlight-target', cls: 'MenubarContentHighlight', member: 'classes' }];
const items: readonly Part[] = [
  part(FILE, 'MenubarItem', { children: [part(FILE, 'MenubarShortcut')], under }),
  part(FILE, 'MenubarCheckboxItem', { under }),
  part(FILE, 'MenubarRadioItem', { under }),
  part(FILE, 'MenubarSubTrigger', { under }),
  part(FILE, 'MenubarLabel'),
];

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Menubar', {
      // With a MenubarHighlight a trigger draws no background of its own and sits on the highlight.
      children: [part(FILE, 'MenubarTrigger', { under: [{ when: 'group-data-highlight/menubar', cls: 'MenubarHighlight', member: 'classes' }] })],
    }),
    on: ANYWHERE,
  },
  { ...part(FILE, 'MenubarContent', { children: items }), on: [PAGE] },
  { ...part(FILE, 'MenubarSubContent', { children: items }), on: [PAGE] },
];

// A destructive row on the highlight does exist. `!` then clears its own tint, and the highlight draws
// that same tint under the same text, which is the pair the check measures without a highlight. The
// check does not read `!`, so it would also measure the two tints on top of each other, and the text
// the row has without focus, which a row on the highlight always has.
// `verification/motion/menubar.test.ts` holds the tint of the highlight equal to that of the row
// in every style.
export const impossible: readonly (readonly string[])[] = [['data-highlight-target', 'data-[variant=destructive]']];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'MenubarSeparator', member: 'classes', why: 'a 1px line' },
  {
    file: FILE,
    cls: 'MenubarRow',
    member: 'classes',
    why: 'a directive on the rows: it takes their background off and lets what they hold inherit their text color, and `under` says what is behind them then',
  },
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
  {
    name: 'the MenubarHighlight is drawn in the color of the text on it',
    file: FILE,
    find: "override('bg-muted -z-10'",
    replace: "override('bg-foreground -z-10'",
    expect: 'NEW',
  },
  {
    name: 'the MenubarContentHighlight is drawn in the color of the text on it',
    file: FILE,
    find: "'bg-accent data-[variant",
    replace: "'bg-accent-foreground data-[variant",
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '7dd80a112fb2', commit: '55511186' };
