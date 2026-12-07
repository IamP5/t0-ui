import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

export const roots: readonly Root[] = [{ ...part('toggle/toggle.ts', 'Toggle'), on: ANYWHERE }];

export const mutations: readonly Mutation[] = [
  {
    name: 'the hovered Toggle names a text color that is not a theme token',
    file: 'toggle/toggle.ts',
    find: 'hover:bg-muted hover:text-foreground ',
    replace: 'hover:bg-muted hover:text-brand ',
    expect: 'OUT OF STEP',
  },
  {
    name: 'the hovered Toggle draws its label in the muted text color on the muted fill',
    file: 'toggle/toggle.ts',
    find: 'hover:bg-muted hover:text-foreground ',
    replace: 'hover:bg-muted hover:text-muted-foreground/60 ',
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: 'ff5368ce6f4a', commit: '0a86556' };
