import { type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'skeleton/skeleton.ts';

export const roots: readonly Root[] = [];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'Skeleton', member: 'classes', why: 'an empty placeholder block' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the block loses its color, so the noText entry excuses nothing',
    file: FILE,
    // The shimmer goes too: its `text-transparent` is a color.
    find: "'bg-muted rounded-md', this.variant() === 'shimmer' ? SHIMMER : 'motion-pulse'",
    replace: "'rounded-md', 'motion-pulse'",
    expect: 'OUT OF STEP',
  },
  {
    name: 'the block names a background that is not a theme token',
    file: FILE,
    find: 'bg-muted',
    replace: 'bg-surface',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '0662f4eb9eb1', commit: '78aae6a' };
