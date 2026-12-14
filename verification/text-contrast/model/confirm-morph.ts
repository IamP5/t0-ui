import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'confirm-morph/confirm-morph.ts';

// The group draws no surface. The question draws the one of a button group text under the text it
// inherits, and the three buttons are Buttons, which model/button.ts covers.
export const roots: readonly Root[] = [
  { ...part(FILE, 'ConfirmMorphActions', { children: [part(FILE, 'ConfirmMorphQuestion')] }), on: ANYWHERE },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the question draws its inherited text in a faded muted color on the muted fill',
    file: FILE,
    find: 'font-medium',
    replace: 'font-medium text-muted-foreground/60',
    expect: 'NEW',
  },
  {
    name: 'the question names a surface that is not a theme token',
    file: FILE,
    find: 'bg-muted',
    replace: 'bg-brand',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '4364c58cfb33', commit: '826afece' };
