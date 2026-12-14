import { type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'scroll-area/scroll-area.ts';

export const roots: readonly Root[] = [];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'ScrollAreaScrollbar', member: 'thumbClasses', why: 'a scrollbar thumb' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the thumb loses its color, so the noText entry excuses nothing',
    file: FILE,
    find: 'rounded-full relative flex-1 bg-border',
    replace: 'rounded-full relative flex-1',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'e7fc15d2b225', commit: '78aae6a' };
