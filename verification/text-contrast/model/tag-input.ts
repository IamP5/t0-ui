import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'tag-input/tag-input.ts';

// The field draws the surface. The editor holds text, the placeholder and the tags. The remove
// button of a tag holds an icon, measured here as if it were text.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'TokenInput', {
      children: [
        part(FILE, 'TokenInputEditor', {
          slot: 'token-input-editor',
          children: [part(FILE, 'TokenInputToken', { slot: 'token-input-token', children: [part(FILE, 'TokenInputTokenRemove')] })],
        }),
      ],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the placeholder at 60% opacity',
    file: FILE,
    find: 'data-empty:before:text-muted-foreground',
    replace: 'data-empty:before:text-muted-foreground/60',
    expect: 'NEW',
  },
  {
    name: 'a tag takes the color of its own background',
    file: FILE,
    find: 'text-foreground h-',
    replace: 'text-muted h-',
    expect: 'NEW',
  },
  {
    name: 'a tag names a text color that is not a theme token',
    file: FILE,
    find: 'text-foreground h-',
    replace: 'text-brand h-',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '0e077a6653ee', commit: '104b929e' };
