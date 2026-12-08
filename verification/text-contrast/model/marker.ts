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
    find: 'before:me-1 before:h-px ',
    replace: 'before:absolute before:inset-0 ',
    expect: 'OUT OF STEP',
  },
  {
    name: 'Marker text at 50% opacity',
    file: FILE,
    find: 'text-start text-sm text-muted-foreground [a]:underline',
    replace: 'text-start text-sm text-muted-foreground/50 [a]:underline',
    expect: 'NEW',
  },
  {
    name: 'Marker names a text color that is not a theme token',
    file: FILE,
    find: 'text-start text-sm text-muted-foreground [a]:underline',
    replace: 'text-start text-sm text-brand [a]:underline',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'c36fd19460da', commit: 'e6d3488' };
