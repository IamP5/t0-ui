import type { Mutation, Unfollowed } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/spinner/spinner.ts`;

export const unfollowed: readonly Unfollowed[] = [
  {
    file: FILE,
    text: 'template',
    why: "the template is lucide's own `lucideIconTemplate`, which draws svg shapes and writes no class token",
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the animation of the Spinner is a token that compiles to nothing',
    file: FILE,
    find: "'size-4 animate-spin'",
    replace: "'size-4 animate-spinn'",
  },
];
