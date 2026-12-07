import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'spinner/spinner.ts';

// The Spinner sets no color: its stroke is `currentColor`, so it draws in the text color of the
// container. It cannot be a `noText` entry, which the check accepts only for a member that sets a
// color. As a root, a color class added later is measured like text.
export const roots: readonly Root[] = [{ ...part(FILE, 'Spinner'), on: ANYWHERE }];

export const mutations: readonly Mutation[] = [
  {
    name: 'Spinner stroke in the muted text color at 50% opacity',
    file: FILE,
    find: "'size-4 animate-spin'",
    replace: "'size-4 animate-spin text-muted-foreground/50'",
    expect: 'NEW',
  },
  {
    name: 'Spinner names a text color that is not a theme token',
    file: FILE,
    find: "'size-4 animate-spin'",
    replace: "'size-4 animate-spin text-brand'",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '8df4dffd1d6f', commit: '537c222' };
