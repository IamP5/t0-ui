import { PAGE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'floating-button-group/floating-button-group.ts';

// The bar draws the surface of a popover, so what is under it does not matter.
export const roots: readonly Root[] = [
  { ...part(FILE, 'FloatingButtonGroup', { children: [part(FILE, 'FloatingButtonGroupItem')] }), on: [PAGE] },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'FloatingButtonGroupSeparator', member: 'classes', why: 'a 1px line' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the default FloatingButtonGroupItem takes the hover tint of Button under its label',
    file: FILE,
    find: "const HOVER = 'data-[variant=default]:hover:bg-primary'",
    replace: "const HOVER = ''",
    expect: 'NEW',
  },
  {
    name: 'the bar draws its text in the color of its surface',
    file: FILE,
    find: 'text-popover-foreground',
    replace: 'text-popover',
    expect: 'NEW',
  },
  {
    name: 'FloatingButtonGroupSeparator names a line color that is not a theme token',
    file: FILE,
    find: 'self-stretch bg-border',
    replace: 'self-stretch bg-brand',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '2370a52f8945', commit: 'e8ada096' };
