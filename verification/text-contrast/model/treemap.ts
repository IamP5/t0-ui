import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'treemap/treemap.ts';

const text = [part(FILE, 'TreemapLabel'), part(FILE, 'TreemapValue')];

// The tile names the text color and the fill, for each color and level. Its text is in it, or in the
// button that fills it, which draws the states of the mouse over the fill.
export const roots: readonly Root[] = [
  { ...part(FILE, 'TreemapItem', { children: [...text, part(FILE, 'TreemapButton', { children: text })] }), on: ANYWHERE },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the text of a tile at 60% opacity',
    file: FILE,
    find: 'overflow-clip text-foreground',
    replace: 'overflow-clip text-foreground/60',
    expect: 'NEW',
  },
  {
    name: 'a tile with the full primary color',
    file: FILE,
    find: 'bg-[color-mix(in_oklab,var(--primary)_40%,var(--background))]',
    replace: 'bg-primary',
    expect: 'NEW',
  },
  {
    name: 'the TreemapLabel names a text color that is not a theme token',
    file: FILE,
    find: 'truncate font-medium',
    replace: 'truncate text-brand font-medium',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '6f024108af89', commit: 'a332ebd8' };
