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

// With a MenuHighlight the focused row drops its own background and sits on the highlight.
const under = [{ when: 'data-highlight-target', cls: 'MenuHighlight', member: 'classes' }];
const items: readonly Part[] = [
  part(FILE, 'MenuItem', { children: [part(FILE, 'MenuShortcut')], under }),
  part(FILE, 'MenuCheckboxItem', { under }),
  part(FILE, 'MenuRadioItem', { under }),
  part(FILE, 'MenuSubTrigger', { under }),
  part(FILE, 'MenuGroupLabel'),
];

export const roots: readonly Root[] = [
  { ...part(FILE, 'MenuContent', { children: items }), on: [PAGE] },
  { ...part(FILE, 'MenuSubContent', { children: items }), on: [PAGE] },
];

// A destructive row on the highlight does exist. `!` then clears its own tint, and the highlight draws
// that same tint under the same text, which is the pair the check measures without a highlight. The
// check does not read `!`, so it would also measure the two tints on top of each other, and the text
// the row has without focus, which a row on the highlight always has.
// `verification/motion/dropdown-menu.test.ts` holds the tint of the highlight equal to that of the row
// in every style.
export const impossible: readonly (readonly string[])[] = [['data-highlight-target', 'data-[variant=destructive]']];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'MenuSeparator', member: 'classes', why: 'a 1px line' },
];

export const mutations: readonly Mutation[] = [
  {
    // On any other row the class of MenuItem for everything inside it colors the shortcut as well.
    name: 'MenuShortcut keeps its muted text on a highlighted destructive item',
    file: FILE,
    find: ' group-focus/dropdown-menu-item:text-accent-foreground ms-auto text-xs tracking-widest group-data-[variant=destructive]/dropdown-menu-item:group-focus/dropdown-menu-item:text-popover-foreground',
    replace: ' ms-auto text-xs tracking-widest',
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
  {
    name: 'the MenuHighlight is drawn in the color of the text on it',
    file: FILE,
    find: "'bg-accent ",
    replace: "'bg-accent-foreground ",
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '3a17fa1900e3', commit: '55511186' };
