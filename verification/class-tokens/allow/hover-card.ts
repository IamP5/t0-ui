import type { Mutation } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/hover-card/hover-card.ts`;

export const mutations: readonly Mutation[] = [
  {
    name: 'the surface of the HoverCardContent is a token the theme does not have',
    file: FILE,
    find: 'w-64 rounded-lg bg-popover p-2.5',
    replace: 'w-64 rounded-lg bg-popver p-2.5',
  },
];
