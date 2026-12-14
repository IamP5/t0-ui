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

// The separator draws its two rules as `before:bg-border` and `after:bg-border`. Each is a
// one-pixel flex item beside the content, which the check accepts as no surface under the text.
export const mutations: readonly Mutation[] = [
  {
    name: 'the rule before a separator Marker is stretched over the whole Marker',
    file: FILE,
    find: 'before:h-px before:min-w-0 before:flex-1 before:bg-border after:h-px after:min-w-0 after:flex-1 after:bg-border before:me-1',
    replace: 'before:absolute before:inset-0 before:min-w-0 before:flex-1 before:bg-border after:h-px after:min-w-0 after:flex-1 after:bg-border',
    expect: 'OUT OF STEP',
  },
  {
    name: 'Marker text at 50% opacity',
    file: FILE,
    find: 'text-muted-foreground',
    replace: 'text-muted-foreground/50',
    expect: 'NEW',
  },
  {
    name: 'Marker names a text color that is not a theme token',
    file: FILE,
    find: 'text-muted-foreground',
    replace: 'text-brand',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '11be08bffa1b', commit: '55511186' };
