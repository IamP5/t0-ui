import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

export const roots: readonly Root[] = [{ ...part('toggle/toggle.ts', 'Toggle'), on: ANYWHERE }];

export const mutations: readonly Mutation[] = [
  {
    name: 'the hovered Toggle names a text color that is not a theme token',
    file: 'toggle/toggle.ts',
    find: 'hover:text-foreground',
    replace: 'hover:text-brand',
    expect: 'OUT OF STEP',
  },
  {
    name: 'the hovered Toggle draws its label in the muted text color on the muted fill',
    file: 'toggle/toggle.ts',
    find: 'hover:text-foreground',
    replace: 'hover:text-muted-foreground/60',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'abe9bd1492a1', commit: '55511186' };
