import { type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'switch/switch.ts';

export const roots: readonly Root[] = [];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'Switch', member: 'classes', why: 'the track holds only the thumb' },
  { file: FILE, cls: 'Switch', member: 'thumbClasses', why: 'the thumb holds nothing' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the thumb names a background that is not a theme token',
    file: FILE,
    find: 'block rounded-full bg-background ',
    replace: 'block rounded-full bg-surface ',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'd2e939745484', commit: '1db013d' };
