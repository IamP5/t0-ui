import type { Mutation } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/menubar/menubar.ts`;

export const mutations: readonly Mutation[] = [
  {
    name: 'the inset padding of a menu row is a token that compiles to nothing',
    file: FILE,
    find: 'data-inset:ps-7 [&_svg]:pointer-events-none',
    replace: 'data-inset:pll-7 [&_svg]:pointer-events-none',
  },
  {
    name: 'the background of the open trigger names a color the theme does not have',
    file: FILE,
    find: 'hover:bg-muted aria-expanded:bg-muted',
    replace: 'hover:bg-muted aria-expanded:bg-mutted',
  },
];
