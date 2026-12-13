import type { Mutation } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/command/command.ts`;

export const mutations: readonly Mutation[] = [
  {
    name: 'the highlight of a CommandItem names a surface the theme does not have',
    file: FILE,
    find: 'data-highlighted:bg-muted data-highlighted:text-foreground data-selected:bg-muted',
    replace: 'data-highlighted:bg-mutd data-highlighted:text-foreground data-selected:bg-muted',
  },
  {
    name: 'the height limit of the CommandList is a token that compiles to nothing',
    file: FILE,
    find: "'max-h-72 scroll-py-1 overflow-x-hidden",
    replace: "'max-height-72 scroll-py-1 overflow-x-hidden",
  },
];
