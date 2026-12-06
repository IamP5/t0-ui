import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

export const roots: readonly Root[] = [
  // The check mark is an icon, measured here as if it were text.
  { ...part('checkbox/checkbox.ts', 'Checkbox'), on: ANYWHERE },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the check mark takes the color of the checked box',
    file: 'checkbox/checkbox.ts',
    find: ' data-checked:text-primary-foreground',
    replace: ' data-checked:text-primary',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'f2306d2b20f5', commit: '0ad40d3' };
