import { ANYWHERE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'toolbar/toolbar.ts';

// The bar draws no surface and sets no text color, so its items sit on whatever the bar sits on.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Toolbar', {
      children: [
        part(FILE, 'ToolbarGroup', { children: [part(FILE, 'ToolbarButton')] }),
        part(FILE, 'ToolbarButton'),
        part(FILE, 'ToolbarLink'),
        part(FILE, 'ToolbarInput'),
      ],
    }),
    on: ANYWHERE,
  },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'ToolbarSeparator', member: 'classes', why: 'a 1px line' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the default ToolbarButton takes the hover tint of Button under its label',
    file: FILE,
    find: "const HOVER = 'data-[variant=default]:hover:bg-primary'",
    replace: "const HOVER = ''",
    expect: 'NEW',
  },
  {
    name: 'ToolbarInput draws its text in a faded muted color',
    file: FILE,
    find: 'w-40 data-disabled:cursor-not-allowed',
    replace: 'w-40 text-muted-foreground/50 data-disabled:cursor-not-allowed',
    expect: 'NEW',
  },
  {
    name: 'ToolbarSeparator names a line color that is not a theme token',
    file: FILE,
    find: 'self-stretch bg-border',
    replace: 'self-stretch bg-brand',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'b85404472c56', commit: '55511186' };
