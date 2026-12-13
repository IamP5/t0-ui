import type { Mutation } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/drawer/drawer.ts`;

export const mutations: readonly Mutation[] = [
  {
    name: 'the surface of the DrawerContent is a token the theme does not have',
    file: FILE,
    find: 'flex-col bg-popover text-sm',
    replace: 'flex-col bg-popver text-sm',
  },
];
