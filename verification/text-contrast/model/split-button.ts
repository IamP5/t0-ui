import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'split-button/split-button.ts';

// The pill draws no surface and no text. Each half is a button with the look of Button.
export const roots: readonly Root[] = [
  { ...part(FILE, 'SplitButton', { children: [part(FILE, 'SplitButtonAction'), part(FILE, 'SplitButtonTrigger')] }), on: ANYWHERE },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the pill draws a surface in the color of the labels on it',
    file: FILE,
    find: "'motion-press not-has",
    replace: "'bg-foreground motion-press not-has",
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '4fa049223479', commit: 'f125cb44' };
