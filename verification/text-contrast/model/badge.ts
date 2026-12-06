import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

export const roots: readonly Root[] = [{ ...part('badge/badge.ts', 'Badge'), on: ANYWHERE }];

export const mutations: readonly Mutation[] = [
  {
    name: 'the default Badge names a text color that is not a theme token',
    file: 'badge/badge.ts',
    find: "default: 'bg-primary text-primary-foreground ",
    replace: "default: 'bg-primary text-brand ",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'e3ac7306ad60', commit: '0ad40d3' };
