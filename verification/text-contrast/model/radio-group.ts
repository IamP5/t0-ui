import { ANYWHERE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'radio-group/radio-group.ts';

export const roots: readonly Root[] = [
  // A radio holds no text. Its checked text color is the token its dot is filled with, so the
  // pair measured here is the dot on the checked radio, as if the dot were text.
  { ...part(FILE, 'Radio'), on: ANYWHERE },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'Radio', member: 'dotClasses', why: 'the dot holds nothing' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the checked radio takes the color of its own fill',
    file: FILE,
    find: ' data-checked:text-primary-foreground',
    replace: ' data-checked:text-primary',
    expect: 'NEW',
  },
  {
    name: 'the dot names a background that is not a theme token',
    file: FILE,
    find: 'bg-primary-foreground',
    replace: 'bg-surface',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '9d8a2a28ea0c', commit: '78aae6a' };
