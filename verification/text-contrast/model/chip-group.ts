import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'chip-group/chip-group.ts';

// The group draws no surface and sets no text color, so its chips sit on whatever the group sits on.
export const roots: readonly Root[] = [
  { ...part(FILE, 'ChipGroup', { children: [part(FILE, 'Chip')] }), on: ANYWHERE },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'a selected chip draws its text in a faded color on the secondary fill',
    file: FILE,
    find: 'data-pressed:text-secondary-foreground',
    replace: 'data-pressed:text-muted-foreground/60',
    expect: 'NEW',
  },
  {
    name: 'a chip that is not selected draws its text in the color of the border',
    file: FILE,
    find: 'text-foreground hover:bg-muted/50',
    replace: 'text-border hover:bg-muted/50',
    expect: 'NEW',
  },
  {
    name: 'a selected chip names a fill that is not a theme token',
    file: FILE,
    find: 'data-pressed:bg-secondary ',
    replace: 'data-pressed:bg-brand ',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'a525928440d6', commit: '104b929e' };
