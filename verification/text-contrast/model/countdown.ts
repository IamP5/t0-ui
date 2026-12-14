import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'countdown/countdown.ts';

// The number takes the text color around the countdown. The label is muted, in both variants.
export const roots: readonly Root[] = [
  { ...part(FILE, 'Countdown', { children: [part(FILE, 'CountdownSegment', { member: 'labelClasses' })] }), on: ANYWHERE },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the label of a segment on one line at 60% opacity',
    file: FILE,
    find: "'font-normal text-muted-foreground' :",
    replace: "'font-normal text-muted-foreground/60' :",
    expect: 'NEW',
  },
  {
    name: 'the countdown names a text color that is not a theme token',
    file: FILE,
    find: 'gap-4 text-3xl',
    replace: 'gap-4 text-brand',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'a10553b72cca', commit: 'e8ada096' };
