import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

export const roots: readonly Root[] = [
  // The check mark and the mixed dash are icons, measured here as if they were text.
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
  {
    name: 'the mixed dash takes the color of the mixed box',
    file: 'checkbox/checkbox.ts',
    find: ' data-indeterminate:text-primary-foreground',
    replace: ' data-indeterminate:text-primary',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'f4bd4c091586', commit: '5d07276' };
