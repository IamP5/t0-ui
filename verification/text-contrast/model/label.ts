import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'label/label.ts';

// Label sets no color of its own: its text is the container's, on the container's surface.
export const roots: readonly Root[] = [{ ...part(FILE, 'Label'), on: ANYWHERE }];

export const mutations: readonly Mutation[] = [
  {
    name: 'the Label draws its text in the muted color at 60% opacity',
    file: FILE,
    find: 'select-none',
    replace: 'text-muted-foreground/60 select-none',
    expect: 'NEW',
  },
  {
    name: 'the Label names a text color that is not a theme token',
    file: FILE,
    find: 'select-none',
    replace: 'text-brand select-none',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '26f17e7bfe81', commit: '55511186' };
