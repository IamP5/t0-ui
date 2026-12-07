import type { Mutation } from '../model';

const FILE = 'projects/registry/src/ui/marker/marker.ts';

export const mutations: readonly Mutation[] = [
  {
    name: 'the rule before a separator Marker is a token that compiles to nothing',
    file: FILE,
    find: 'before:flex-1 before:border-t before:border-border',
    replace: 'before:flex-1 before:border-tt before:border-border',
  },
  {
    name: 'the Marker text names a color the theme does not have',
    file: FILE,
    find: 'text-left text-sm text-muted-foreground [a]:underline',
    replace: 'text-left text-sm text-muted-foregound [a]:underline',
  },
];
