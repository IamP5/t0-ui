import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'marker/marker.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Marker', {
      children: [part(FILE, 'MarkerIcon'), part(FILE, 'MarkerContent')],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'Marker text at 50% opacity',
    file: FILE,
    find: 'text-left text-sm text-muted-foreground [a]:underline',
    replace: 'text-left text-sm text-muted-foreground/50 [a]:underline',
    expect: 'NEW',
  },
  {
    name: 'Marker names a text color that is not a theme token',
    file: FILE,
    find: 'text-left text-sm text-muted-foreground [a]:underline',
    replace: 'text-left text-sm text-brand [a]:underline',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '76519a980005', commit: 'c69aa1a' };
