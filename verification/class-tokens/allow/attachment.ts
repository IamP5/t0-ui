import type { Allow, Mutation } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/attachment/attachment.ts`;

export const allow: readonly Allow[] = [];

export const mutations: readonly Mutation[] = [
  {
    name: 'the class that stacks a vertical Attachment is a token that compiles to nothing',
    file: FILE,
    find: "vertical: 'w-24 flex-col has-",
    replace: "vertical: 'w-24 flex-column has-",
  },
  {
    name: 'the AttachmentDescription text names a color the theme does not have',
    file: FILE,
    find: 'truncate text-xs text-muted-foreground group-data-',
    replace: 'truncate text-xs text-muted-foregound group-data-',
  },
];
