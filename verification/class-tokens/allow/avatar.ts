import type { Mutation } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/avatar/avatar.ts`;

export const mutations: readonly Mutation[] = [
  {
    name: 'the border over an Avatar is a token that compiles to nothing',
    file: FILE,
    find: 'after:border after:border-border after:mix-blend-darken',
    replace: 'after:border after:border-border after:mix-blend-darkn',
  },
  {
    name: 'the AvatarFallback names a surface the theme does not have',
    file: FILE,
    find: 'bg-muted text-muted-foreground rounded-full flex size-full',
    replace: 'bg-mutd text-muted-foreground rounded-full flex size-full',
  },
];
