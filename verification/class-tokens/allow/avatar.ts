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
    find: 'rounded-full bg-muted text-sm text-muted-foreground group-data-[size=sm]/avatar:text-xs',
    replace: 'rounded-full bg-mutd text-sm text-muted-foreground group-data-[size=sm]/avatar:text-xs',
  },
];
