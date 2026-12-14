import type { Mutation } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/dropdown-menu/dropdown-menu.ts`;

export const mutations: readonly Mutation[] = [
  {
    name: 'the inset padding of a menu row is a token that compiles to nothing',
    file: FILE,
    find: "data-inset:ps-7 [&_svg:not([class*='size-'])]:size-4 group/dropdown-menu-item",
    replace: "data-inset:plx-7 [&_svg:not([class*='size-'])]:size-4 group/dropdown-menu-item",
  },
  {
    name: 'the highlight of a menu row names a color the theme does not have',
    file: FILE,
    find: 'focus:bg-accent focus:text-accent-foreground data-[variant=destructive]:text-destructive',
    replace: 'focus:bg-accent focus:text-accent-foregound data-[variant=destructive]:text-destructive',
  },
];
