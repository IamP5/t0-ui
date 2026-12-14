import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'expandable-text/expandable-text.ts';

// The content sets no color. Its fade is a mask over the last line, which opening the text takes away. A trigger with
// a `variant` draws the classes of ButtonStyle, which button.ts covers.
export const roots: readonly Root[] = [{ ...part(FILE, 'ExpandableTextTrigger'), on: ANYWHERE }];

export const mutations: readonly Mutation[] = [
  {
    name: 'the ExpandableTextTrigger names a text color that is not a theme token',
    file: FILE,
    find: "'gap-1')",
    replace: "'gap-1 text-brand')",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '1e0a395ade74', commit: '78aae6a' };
