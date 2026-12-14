import { type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'separator/separator.ts';

export const roots: readonly Root[] = [];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'Separator', member: 'classes', why: 'a 1px line' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the line loses its color, so the noText entry excuses nothing',
    file: FILE,
    find: "'shrink-0 bg-border ",
    replace: "'shrink-0 ",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '412e4c43d699', commit: '55511186' };
