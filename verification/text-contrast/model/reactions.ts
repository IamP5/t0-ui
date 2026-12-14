import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'reactions/reactions.ts';

// The group draws no surface and sets no text color, so its reactions sit on whatever the group sits
// on. A count takes the color of its reaction.
export const roots: readonly Root[] = [
  { ...part(FILE, 'Reactions', { children: [part(FILE, 'Reaction')] }), on: ANYWHERE },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'a pressed reaction draws its count in a faded color on the secondary fill',
    file: FILE,
    find: 'data-pressed:text-secondary-foreground',
    replace: 'data-pressed:text-muted-foreground/60',
    expect: 'NEW',
  },
  {
    name: 'a reaction that is not pressed draws its count in the color of the border',
    file: FILE,
    find: 'text-foreground hover:bg-muted/50',
    replace: 'text-border hover:bg-muted/50',
    expect: 'NEW',
  },
  {
    name: 'a pressed reaction names a fill that is not a theme token',
    file: FILE,
    find: 'data-pressed:bg-secondary ',
    replace: 'data-pressed:bg-brand ',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'fc5a465b94f1', commit: 'f9e24875' };
