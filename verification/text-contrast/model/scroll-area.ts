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
    find: "'relative flex-1 rounded-full bg-border'",
    replace: "'relative flex-1 rounded-full'",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'd3bfad1b6f80', commit: '001889b' };
