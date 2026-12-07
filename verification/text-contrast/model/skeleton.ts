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
    find: "'animate-pulse rounded-md bg-muted'",
    replace: "'animate-pulse rounded-md'",
    expect: 'OUT OF STEP',
  },
  {
    name: 'the block names a background that is not a theme token',
    file: FILE,
    find: "'animate-pulse rounded-md bg-muted'",
    replace: "'animate-pulse rounded-md bg-surface'",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '30dc3b932a34', commit: '7b89aa3' };
