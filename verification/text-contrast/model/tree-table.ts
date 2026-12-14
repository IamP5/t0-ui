import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'tree-table/tree-table.ts';

// A cell sets no color, so its text is the inherited color on whatever its row draws. The toggle is
// an icon, measured here as if it were text.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'TreeTable', {
      children: [part(FILE, 'TreeTableRow', { children: [part(FILE, 'TreeTableCell', { children: [part(FILE, 'TreeTableToggle')] })] })],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'a selected TreeTableRow is filled with the primary color under text that stays the foreground',
    file: FILE,
    find: 'data-selected:bg-muted',
    replace: 'data-selected:bg-primary',
    expect: 'NEW',
  },
  {
    name: 'TreeTableToggle at 60% opacity',
    file: FILE,
    find: 'text-muted-foreground',
    replace: 'text-muted-foreground/60',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'c2014c23f2ea', commit: '7c45a467' };
