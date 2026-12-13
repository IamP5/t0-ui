import type { Mutation } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/marker/marker.ts`;

export const mutations: readonly Mutation[] = [
  {
    name: 'the rule before a separator Marker is a token that compiles to nothing',
    file: FILE,
    find: 'before:flex-1 before:bg-border',
    replace: 'before:flex-1 before:bg-bordr',
  },
  {
    name: 'the Marker text names a color the theme does not have',
    file: FILE,
    find: 'text-start text-sm text-muted-foreground [a]:underline',
    replace: 'text-start text-sm text-muted-foregound [a]:underline',
  },
];
