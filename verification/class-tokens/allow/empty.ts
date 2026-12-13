import type { Mutation } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/empty/empty.ts`;

export const mutations: readonly Mutation[] = [
  {
    name: 'the dashed border of the Empty is a token that compiles to nothing',
    file: FILE,
    find: 'rounded-xl border-dashed p-6',
    replace: 'rounded-xl border-dashd p-6',
  },
];
