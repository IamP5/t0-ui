import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'inline-edit/inline-edit.ts';

// The buttons hold ButtonStyle, whose classes button.ts covers. The root gives them the color of
// text outside an invalid field, which is the one button.ts measures them in.
export const roots: readonly Root[] = [
  { ...part(FILE, 'InlineEdit', { children: [part(FILE, 'InlineEditPreview'), part(FILE, 'InlineEditInput')] }), on: ANYWHERE },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the placeholder in the InlineEditPreview at 70% opacity',
    file: FILE,
    find: 'data-placeholder:text-muted-foreground',
    replace: 'data-placeholder:text-muted-foreground/70',
    expect: 'NEW',
  },
  {
    name: 'the InlineEditPreview under the pointer names a text color that is not a theme token',
    file: FILE,
    find: 'hover:text-foreground',
    replace: 'hover:text-brand',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'c522388e0efb', commit: '104b929e' };
