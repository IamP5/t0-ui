import { type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'resizable/resizable.ts';

export const roots: readonly Root[] = [];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'ResizableHandle', member: 'classes', why: 'a 1px line and its focus ring' },
  { file: FILE, cls: 'ResizableHandle', member: 'gripClasses', why: 'the grip, a 4px bar on the line' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the grip loses its color, so the noText entry excuses nothing',
    file: FILE,
    find: 'shrink-0 rounded-lg bg-border',
    replace: 'shrink-0 rounded-lg',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '527fd4df5b00', commit: '0f02ee1' };
