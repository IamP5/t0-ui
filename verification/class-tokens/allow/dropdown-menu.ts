import type { Mutation } from '../model';

const FILE = 'projects/registry/src/ui/dropdown-menu/dropdown-menu.ts';

export const mutations: readonly Mutation[] = [
  {
    name: 'the inset padding of a menu row is a token that compiles to nothing',
    file: FILE,
    find: 'data-inset:pl-7 [&_svg]:pointer-events-none',
    replace: 'data-inset:plx-7 [&_svg]:pointer-events-none',
  },
  {
    name: 'the highlight of a menu row names a color the theme does not have',
    file: FILE,
    find: 'focus:bg-accent focus:text-accent-foreground data-inset:pl-7',
    replace: 'focus:bg-accent focus:text-accent-foregound data-inset:pl-7',
  },
];
