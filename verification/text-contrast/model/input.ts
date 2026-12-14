import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

export const roots: readonly Root[] = [{ ...part('input/input.ts', 'Input'), on: ANYWHERE }];

export const mutations: readonly Mutation[] = [
  {
    name: 'the Input placeholder at 70% opacity',
    file: 'input/input.ts',
    find: 'placeholder:text-muted-foreground',
    replace: 'placeholder:text-muted-foreground/70',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '2a7adc9999ee', commit: '55511186' };
