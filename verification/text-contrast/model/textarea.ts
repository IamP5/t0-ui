import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

export const roots: readonly Root[] = [
  { ...part('textarea/textarea.ts', 'Textarea'), on: ANYWHERE },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the Textarea placeholder at 70% opacity',
    file: 'textarea/textarea.ts',
    find: 'placeholder:text-muted-foreground',
    replace: 'placeholder:text-muted-foreground/70',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'f09e53286796', commit: '8b2c507' };
