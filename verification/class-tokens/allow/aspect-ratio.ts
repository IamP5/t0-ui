import type { Mutation } from '../model';

const FILE = 'projects/registry/src/ui/aspect-ratio/aspect-ratio.ts';

export const mutations: readonly Mutation[] = [
  {
    name: 'the ratio of the AspectRatio is a token that compiles to nothing',
    file: FILE,
    find: "'relative aspect-(--ratio)'",
    replace: "'relative aspect-ratio-(--ratio)'",
  },
];
